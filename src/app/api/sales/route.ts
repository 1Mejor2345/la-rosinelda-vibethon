import { NextResponse } from "next/server";
import { ensureDb, getTaxRateBps } from "@/db/client";
import { requireAuth } from "@/lib/auth";
import { computeOrderTotals, type DiscountType } from "@/lib/money";
import { nowIso } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAuth();
  if ("response" in auth) return auth.response;

  try {
    const db = await ensureDb();
    const res = await db.execute(
      `SELECT p.*, i.invoice_number, u.name AS cashier_name
       FROM payments p
       LEFT JOIN invoices i ON i.sale_id = p.sale_id
       LEFT JOIN users u ON u.id = p.cashier_id
       ORDER BY p.created_at DESC, p.id DESC
       LIMIT 60`
    );

    return NextResponse.json({
      payments: res.rows.map((r) => ({
        id: Number(r.id),
        saleId: r.sale_id ? Number(r.sale_id) : null,
        invoiceNumber: r.invoice_number ? String(r.invoice_number) : null,
        cashierName: r.cashier_name ? String(r.cashier_name) : "Cajero",
        method: String(r.method),
        amountCents: Number(r.amount_cents),
        receivedCents: r.received_cents !== null ? Number(r.received_cents) : null,
        changeCents: r.change_cents !== null ? Number(r.change_cents) : null,
        reference: String(r.reference || ""),
        cardLast4: String(r.card_last4 || ""),
        status: String(r.status),
        rejectionReason: String(r.rejection_reason || ""),
        createdAt: String(r.created_at),
      })),
    });
  } catch (err) {
    console.error("GET /api/sales error:", err);
    return NextResponse.json({ error: "Error cargando historial de pagos." }, { status: 500 });
  }
}

interface CheckoutItemInput {
  productId: number;
  quantity: number;
  notes?: string;
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if ("response" in auth) return auth.response;

  try {
    const body = (await req.json()) as {
      items?: CheckoutItemInput[];
      discountType?: DiscountType;
      discountValue?: number;
      customer?: {
        name?: string;
        idNumber?: string;
        email?: string;
      };
      payment?: {
        method?: "cash" | "card" | "transfer";
        receivedCents?: number;
        cardNumber?: string;
        cardHolder?: string;
        cardCvv?: string;
        reference?: string;
      };
    };

    const rawItems = Array.isArray(body.items) ? body.items : [];
    if (rawItems.length === 0) {
      return NextResponse.json({ error: "Agrega al menos un producto al pedido." }, { status: 400 });
    }

    const cleanItems: Array<{ productId: number; quantity: number; notes: string }> = [];
    for (const it of rawItems) {
      const pid = Number(it.productId);
      const qty = Math.trunc(Number(it.quantity));
      if (!Number.isInteger(pid) || pid <= 0 || !Number.isInteger(qty) || qty <= 0) {
        return NextResponse.json({ error: "Producto o cantidad inválida en el pedido." }, { status: 400 });
      }
      cleanItems.push({ productId: pid, quantity: qty, notes: (it.notes || "").trim().slice(0, 140) });
    }

    const method = body.payment?.method;
    if (!method || !["cash", "card", "transfer"].includes(method)) {
      return NextResponse.json({ error: "Selecciona una forma de pago válida." }, { status: 400 });
    }

    const db = await ensureDb();
    const taxRateBps = await getTaxRateBps(db);
    const now = nowIso();

    // Cargar precios reales desde Turso (nunca confiar en totales enviados desde cliente)
    const uniqueIds = Array.from(new Set(cleanItems.map((i) => i.productId)));
    const placeholders = uniqueIds.map(() => "?").join(",");
    const prodRes = await db.execute({
      sql: `SELECT id, name, price_cents, active FROM products WHERE id IN (${placeholders})`,
      args: uniqueIds,
    });

    const prodMap = new Map<number, { id: number; name: string; priceCents: number; active: boolean }>();
    for (const p of prodRes.rows) {
      prodMap.set(Number(p.id), {
        id: Number(p.id),
        name: String(p.name),
        priceCents: Number(p.price_cents),
        active: Number(p.active) === 1,
      });
    }

    const resolvedLines: Array<{
      productId: number;
      name: string;
      quantity: number;
      unitPriceCents: number;
      notes: string;
    }> = [];

    for (const it of cleanItems) {
      const p = prodMap.get(it.productId);
      if (!p) {
        return NextResponse.json({ error: "Uno de los productos ya no existe." }, { status: 404 });
      }
      if (!p.active) {
        return NextResponse.json(
          { error: `El producto "${p.name}" está inactivo en el catálogo.` },
          { status: 409 }
        );
      }
      resolvedLines.push({
        productId: p.id,
        name: p.name,
        quantity: it.quantity,
        unitPriceCents: p.priceCents,
        notes: it.notes,
      });
    }

    const totals = computeOrderTotals({
      lines: resolvedLines.map((l) => ({ unitPriceCents: l.unitPriceCents, quantity: l.quantity })),
      discountType: body.discountType || "none",
      discountValue: body.discountValue || 0,
      taxRateBps,
    });

    // Validación de recetas/stock antes de simular el cobro
    const recipeRows = await db.execute({
      sql: `SELECT pr.product_id, pr.supply_id, pr.qty_required, s.name AS supply_name, s.unit, s.current_stock
            FROM product_recipes pr
            JOIN supplies s ON s.id = pr.supply_id
            WHERE pr.product_id IN (${placeholders})`,
      args: uniqueIds,
    });

    const requiredBySupply = new Map<
      number,
      { supplyName: string; unit: string; available: number; required: number }
    >();

    for (const line of resolvedLines) {
      const recs = recipeRows.rows.filter((r) => Number(r.product_id) === line.productId);
      for (const rc of recs) {
        const sid = Number(rc.supply_id);
        const addQty = Number(rc.qty_required) * line.quantity;
        const cur = requiredBySupply.get(sid);
        if (cur) {
          cur.required += addQty;
        } else {
          requiredBySupply.set(sid, {
            supplyName: String(rc.supply_name),
            unit: String(rc.unit),
            available: Number(rc.current_stock),
            required: addQty,
          });
        }
      }
    }

    const preShortages = Array.from(requiredBySupply.values()).filter((x) => x.available < x.required);
    if (preShortages.length > 0) {
      const first = preShortages[0];
      return NextResponse.json(
        {
          error: `Stock insuficiente de "${first.supplyName}": requiere ${first.required} ${first.unit} y solo hay ${first.available} ${first.unit}.`,
          shortages: preShortages,
        },
        { status: 409 }
      );
    }

    // Validación y simulación de forma de pago
    let receivedCents: number | null = null;
    let changeCents: number | null = null;
    let reference = "";
    let cardLast4 = "";

    if (method === "cash") {
      receivedCents = Math.round(Number(body.payment?.receivedCents ?? 0));
      if (!Number.isFinite(receivedCents) || receivedCents < totals.totalCents) {
        return NextResponse.json(
          { error: "El efectivo recibido es menor al total a cobrar." },
          { status: 400 }
        );
      }
      changeCents = receivedCents - totals.totalCents;
    } else if (method === "transfer") {
      reference = (body.payment?.reference || "").trim();
      if (reference.length < 4) {
        return NextResponse.json(
          { error: "Ingresa un número de referencia válido (mínimo 4 caracteres)." },
          { status: 400 }
        );
      }
    } else if (method === "card") {
      const digits = (body.payment?.cardNumber || "").replace(/\D/g, "");
      const cvv = (body.payment?.cardCvv || "").trim();
      if (digits.length < 12) {
        return NextResponse.json(
          { error: "Ingresa los últimos 12 a 16 dígitos de la tarjeta de prueba." },
          { status: 400 }
        );
      }
      cardLast4 = digits.slice(-4);
      const isRejected = cardLast4 === "0002" || cardLast4 === "0000" || cvv === "000";

      if (isRejected) {
        const rejectionReason =
          cvv === "000"
            ? "Tarjeta rechazada por regla de prueba (CVV 000 inválido)"
            : `Tarjeta terminada en ${cardLast4} rechazada por regla de prueba (fondos insuficientes)`;
        const attemptRef = `REJ-${Date.now().toString().slice(-6)}`;
        const payRes = await db.execute({
          sql: `INSERT INTO payments (sale_id, cashier_id, method, amount_cents, received_cents, change_cents, reference, card_last4, status, rejection_reason, created_at)
                VALUES (NULL, ?, 'card', ?, NULL, NULL, ?, ?, 'rejected', ?, ?)`,
          args: [auth.session.id, totals.totalCents, attemptRef, cardLast4, rejectionReason, now],
        });

        return NextResponse.json(
          {
            ok: false,
            paymentId: Number(payRes.lastInsertRowid),
            status: "rejected",
            error: rejectionReason,
          },
          { status: 402 }
        );
      }

      reference = `AUT-${Math.floor(100000 + Math.random() * 899999)}`;
    }

    const customerName = (body.customer?.name || "").trim() || "Consumidor final";
    const customerIdNumber = (body.customer?.idNumber || "").trim() || "9999999999999";
    const customerEmail = (body.customer?.email || "").trim();

    // Transacción atómica completa: Venta + Items + Secuencial + Factura + Pago + Inventario + Movimientos
    const tx = await db.transaction("write");
    try {
      // Re-validar stock dentro de la transacción de escritura (evita condiciones de carrera)
      for (const [supplyId, reqItem] of requiredBySupply.entries()) {
        const sRow = await tx.execute({
          sql: "SELECT current_stock FROM supplies WHERE id = ?",
          args: [supplyId],
        });
        const liveStock = Number(sRow.rows[0]?.current_stock ?? 0);
        if (liveStock < reqItem.required) {
          await tx.rollback();
          return NextResponse.json(
            {
              error: `Stock insuficiente en caja para "${reqItem.supplyName}" (${liveStock} ${reqItem.unit} disponibles).`,
            },
            { status: 409 }
          );
        }
        reqItem.available = liveStock;
      }

      const saleRes = await tx.execute({
        sql: `INSERT INTO sales (cashier_id, customer_name, customer_id_number, customer_email, subtotal_cents, discount_cents, tax_rate_bps, tax_cents, total_cents, payment_method, status, kitchen_status, created_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'completed', 'preparing', ?)`,
        args: [
          auth.session.id,
          customerName,
          customerIdNumber,
          customerEmail,
          totals.subtotalCents,
          totals.discountCents,
          taxRateBps,
          totals.taxCents,
          totals.totalCents,
          method,
          now,
        ],
      });
      const saleId = Number(saleRes.lastInsertRowid);

      for (const l of resolvedLines) {
        await tx.execute({
          sql: `INSERT INTO sale_items (sale_id, product_id, product_name, quantity, unit_price_cents, line_total_cents, notes)
                VALUES (?, ?, ?, ?, ?, ?, ?)`,
          args: [
            saleId,
            l.productId,
            l.name,
            l.quantity,
            l.unitPriceCents,
            l.unitPriceCents * l.quantity,
            l.notes,
          ],
        });
      }

      // Secuencia atómica de facturación
      await tx.execute({
        sql: `INSERT OR IGNORE INTO sequences (name, current_value) VALUES ('invoice_seq', 0)`,
        args: [],
      });
      const seqRes = await tx.execute("SELECT current_value FROM sequences WHERE name = 'invoice_seq'");
      const nextSeq = Number(seqRes.rows[0]?.current_value || 0) + 1;
      await tx.execute({
        sql: "UPDATE sequences SET current_value = ? WHERE name = 'invoice_seq'",
        args: [nextSeq],
      });
      const invoiceNumber = `001-001-${String(nextSeq).padStart(9, "0")}`;

      const invRes = await tx.execute({
        sql: `INSERT INTO invoices (invoice_number, sale_id, customer_name, customer_id_number, customer_email, subtotal_cents, discount_cents, tax_rate_bps, tax_cents, total_cents, payment_method, status, issued_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'issued', ?)`,
        args: [
          invoiceNumber,
          saleId,
          customerName,
          customerIdNumber,
          customerEmail,
          totals.subtotalCents,
          totals.discountCents,
          taxRateBps,
          totals.taxCents,
          totals.totalCents,
          method,
          now,
        ],
      });
      const invoiceId = Number(invRes.lastInsertRowid);

      const payRes = await tx.execute({
        sql: `INSERT INTO payments (sale_id, cashier_id, method, amount_cents, received_cents, change_cents, reference, card_last4, status, rejection_reason, created_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'approved', '', ?)`,
        args: [
          saleId,
          auth.session.id,
          method,
          totals.totalCents,
          receivedCents,
          changeCents,
          reference,
          cardLast4,
          now,
        ],
      });
      const paymentId = Number(payRes.lastInsertRowid);

      for (const [supplyId, reqItem] of requiredBySupply.entries()) {
        const before = reqItem.available;
        const after = Number((before - reqItem.required).toFixed(3));
        await tx.execute({
          sql: "UPDATE supplies SET current_stock = ?, updated_at = ? WHERE id = ?",
          args: [after, now, supplyId],
        });
        await tx.execute({
          sql: "INSERT INTO sale_consumptions (sale_id, supply_id, qty_consumed) VALUES (?, ?, ?)",
          args: [saleId, supplyId, reqItem.required],
        });
        await tx.execute({
          sql: `INSERT INTO inventory_movements (supply_id, movement_type, qty_delta, stock_before, stock_after, invoice_id, user_id, note, created_at)
                VALUES (?, 'sale_out', ?, ?, ?, ?, ?, ?, ?)`,
          args: [
            supplyId,
            -reqItem.required,
            before,
            after,
            invoiceId,
            auth.session.id,
            `Venta factura ${invoiceNumber}`,
            now,
          ],
        });
      }

      await tx.commit();

      return NextResponse.json(
        {
          ok: true,
          saleId,
          payment: {
            id: paymentId,
            method,
            status: "approved",
            receivedCents,
            changeCents,
            reference,
            cardLast4,
          },
          invoice: {
            id: invoiceId,
            invoiceNumber,
            customerName,
            customerIdNumber,
            subtotalCents: totals.subtotalCents,
            discountCents: totals.discountCents,
            taxRateBps,
            taxCents: totals.taxCents,
            totalCents: totals.totalCents,
            paymentMethod: method,
            issuedAt: now,
            items: resolvedLines,
          },
        },
        { status: 201 }
      );
    } catch (err) {
      await tx.rollback();
      throw err;
    } finally {
      tx.close();
    }
  } catch (err) {
    console.error("POST /api/sales error:", err);
    return NextResponse.json(
      { error: "Ocurrió un error al procesar la venta. No se guardaron datos parciales." },
      { status: 500 }
    );
  }
}
