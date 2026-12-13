import { createHash, randomBytes } from "node:crypto";
import type { InStatement, Transaction } from "@libsql/client";
import { NextResponse } from "next/server";
import { ensureDb, getTaxRateBps } from "@/db/client";
import { computeOrderTotals, saleUnitPrice, type DiscountType } from "@/lib/money";
import { offerPercentSql } from "@/lib/catalog";
import { saveSaleItems, type SaleLine } from "@/lib/invoice-items";
import { nowIso } from "@/lib/time";
import { coneScoops, ingredientsFor, isSundaeBase, quoteSundae, validSundae, type SundaeProduct, type SundaeSelection } from "@/lib/sundae-order";
import { isMenuProduct } from "@/lib/menu-products";
import { hashCard, stampBalance } from "@/db/loyalty";
import { rewardAmount, stampsPerTreat, validLoyalty, type LoyaltyChoice } from "@/lib/loyalty";
import { validPickupAt } from "@/lib/pickup-schedule";

interface CheckoutItemInput {
  productId: number;
  quantity: number;
  notes?: string;
  sundae?: SundaeSelection;
  expectedUnitPriceCents?: number;
  expectedListUnitPriceCents?: number;
  expectedOfferPercent?: number;
}

export interface CheckoutInput {
  pickupAt?: string;
  loyalty?: LoyaltyChoice;
  expectedTotalCents?: number;
  expectedTaxRateBps?: number;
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
    testCard?: "4242" | "0002";
    cardScenario?: "approved" | "rejected";
    reference?: string;
  };
}

async function pickupCashier(db: Transaction) {
  // Foreign keys identify the sales channel in the existing accounting ledger.
  const email = "pickup@rosinelda.invalid";
  let result = await db.execute({ sql: "SELECT id,name FROM users WHERE email=? AND active=0", args: [email] });
  if (!result.rows.length) {
    result = await db.execute({
      sql: "INSERT INTO users(name,email,password_hash,role,active,created_at) VALUES (?,?,'','cashier',0,?) RETURNING id,name",
      args: ["Pedidos para recoger", email, nowIso()],
    });
  }
  return { id: Number(result.rows[0].id), name: String(result.rows[0].name) };
}

function unavailable() {
  return NextResponse.json({ error: "Ya no hay suficientes existencias para este pedido.", code: "stock_changed" }, { status: 409 });
}

async function checkout(db: Transaction, cashier: { id: number; name: string }, body: CheckoutInput, pickup: boolean) {
  const rawItems = Array.isArray(body.items) ? body.items : [];
  if (rawItems.length === 0) {
    return NextResponse.json({ error: "Agrega al menos un producto al pedido." }, { status: 400 });
  }

  const cleanItems: Array<{ productId: number; quantity: number; notes: string; sundae?: SundaeSelection }> = [];
  for (const it of rawItems) {
    const pid = Number(it.productId);
    const qty = Number(it.quantity);
    if (!Number.isInteger(pid) || pid <= 0 || !Number.isInteger(qty) || qty <= 0) {
      return NextResponse.json({ error: "Producto o cantidad inválida en el pedido." }, { status: 400 });
    }
    if (it.sundae !== undefined && !validSundae(it.sundae)) {
      return NextResponse.json({ code: "invalid_order", error: "Selecciona un sabor incluido y hasta dos bolas extra." }, { status: 400 });
    }
    cleanItems.push({ productId: pid, quantity: qty, notes: (it.notes || "").trim().slice(0, 140), sundae: it.sundae });
  }

  const method = body.payment?.method;
  if (!method || !["cash", "card", "transfer"].includes(method)) {
    return NextResponse.json({ error: "Selecciona una forma de pago válida." }, { status: 400 });
  }

  const taxRateBps = await getTaxRateBps(db);
  const now = nowIso();
  if (body.pickupAt != null && (!pickup || !await validPickupAt(db, body.pickupAt))) {
    return NextResponse.json({ code: "pickup_time_changed", error: "Elige otra hora de retiro." }, { status: 409 });
  }
  if (body.loyalty !== undefined && !validLoyalty(body.loyalty)) {
    return NextResponse.json({ code: "invalid_card", error: "Revisa el código de Huellitas de Rosi." }, { status: 400 });
  }

  // Cargar precios reales desde Turso (nunca confiar en totales enviados desde cliente)
  const unitsByProduct = new Map<number, number>();
  for (const line of cleanItems) {
    for (const id of ingredientsFor(line.productId, line.sundae)) {
      unitsByProduct.set(id, (unitsByProduct.get(id) ?? 0) + line.quantity);
    }
  }
  const uniqueIds = Array.from(unitsByProduct.keys());
  const placeholders = uniqueIds.map(() => "?").join(",");
  const prodRes = await db.execute({
    sql: `SELECT id, name, slug, category, price_cents, active, ${offerPercentSql} AS offer_percent
          FROM products WHERE id IN (${placeholders})`,
    args: uniqueIds,
  });

  const prodMap = new Map<number, SundaeProduct & { active: boolean }>();
  for (const p of prodRes.rows) {
    prodMap.set(Number(p.id), {
      id: Number(p.id),
      name: String(p.name),
      category: String(p.category),
      slug: String(p.slug),
      priceCents: Number(p.price_cents),
      offerPercent: Number(p.offer_percent),
      active: Number(p.active) === 1,
    });
  }

  const resolvedLines: SaleLine[] = [];
  if (uniqueIds.some(id => !prodMap.get(id)?.active) && (pickup || cleanItems.some(i => i.sundae))) {
    return unavailable();
  }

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
    const combination = it.sundae ? quoteSundae(p, it.sundae, prodMap) : null;
    if ((it.sundae || isSundaeBase(p) || coneScoops(p)) && !combination) {
      return NextResponse.json({ code: "invalid_order", error: "Elige una base, un sabor incluido y extras válidos." }, { status: 400 });
    }
    if (pickup && !combination && !isMenuProduct(p)) {
      return NextResponse.json({ code: "invalid_order", error: "Elige los ingredientes dentro de tu helado." }, { status: 400 });
    }
    const unitPriceCents = combination?.unitPriceCents ?? saleUnitPrice(p);
    resolvedLines.push({
      productId: p.id,
      name: p.name,
      quantity: it.quantity,
      unitPriceCents,
      listUnitPriceCents: isSundaeBase(p) ? unitPriceCents : p.priceCents,
      offerPercent: isSundaeBase(p) ? 0 : p.offerPercent,
      lineTotalCents: unitPriceCents * it.quantity,
      notes: combination?.notes ?? it.notes,
    });
  }

  const cardHash = body.loyalty ? hashCard(body.loyalty.code) : null;
  const balance = cardHash ? await stampBalance(db, cardHash) : 0;
  const reward = body.loyalty?.redeem ? rewardAmount(cleanItems.map(item => prodMap.get(item.productId))) : 0;
  if (body.loyalty?.redeem && (!reward || balance < stampsPerTreat || (body.discountType && body.discountType !== "none"))) {
    return NextResponse.json({ code: "reward_changed", error: "Revisa las huellas y el helado elegido antes de canjear." }, { status: 409 });
  }
  const totals = computeOrderTotals({
    lines: resolvedLines,
    discountType: reward ? "fixed" : body.discountType || "none",
    discountValue: reward || body.discountValue || 0,
    taxRateBps,
  });

  const lineChanged = resolvedLines.some((line, index) => {
    const quote = rawItems[index];
    return (quote.expectedUnitPriceCents !== undefined && quote.expectedUnitPriceCents !== line.unitPriceCents)
      || (quote.expectedListUnitPriceCents !== undefined && quote.expectedListUnitPriceCents !== line.listUnitPriceCents)
      || (quote.expectedOfferPercent !== undefined && quote.expectedOfferPercent !== line.offerPercent);
  });
  if (lineChanged || (body.expectedTotalCents !== undefined && body.expectedTotalCents !== totals.totalCents)
      || (body.expectedTaxRateBps !== undefined && body.expectedTaxRateBps !== taxRateBps)) {
    return NextResponse.json({ error: "Cambió el precio, la promoción o el IVA. Revisa el pedido antes de cobrar.", code: "price_changed", taxRateBps }, { status: 409 });
  }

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

  for (const [id, quantity] of unitsByProduct) {
    const recs = recipeRows.rows.filter((r) => Number(r.product_id) === id);
    for (const rc of recs) {
      const sid = Number(rc.supply_id);
      const addQty = Number(rc.qty_required) * quantity;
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
    if (pickup) return unavailable();
    const first = preShortages[0];
    return NextResponse.json(
      {
        code: "stock_changed",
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
    const card = body.payment?.testCard;
    const scenario = card === undefined ? body.payment?.cardScenario
      : card === "4242" ? "approved" : card === "0002" ? "rejected" : undefined;
    if (scenario !== "approved" && scenario !== "rejected") {
      return NextResponse.json({ error: "Elige un escenario de tarjeta de prueba." }, { status: 400 });
    }
    cardLast4 = scenario === "approved" ? "4242" : "0002";
    if (scenario === "rejected") {
      const rejectionReason = "Saldo insuficiente en la tarjeta de prueba.";
      const attemptRef = `REJ-${Date.now().toString().slice(-6)}`;
      const payRes = await db.execute({
        sql: `INSERT INTO payments (sale_id, cashier_id, method, amount_cents, received_cents, change_cents, reference, card_last4, status, rejection_reason, created_at)
              VALUES (NULL, ?, 'card', ?, NULL, NULL, ?, ?, 'rejected', ?, ?)`,
        args: [cashier.id, totals.totalCents, attemptRef, cardLast4, rejectionReason, now],
      });

      if (pickup) return NextResponse.json({ code: "payment_rejected", error: rejectionReason }, { status: 402 });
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

  const saleRes = await db.execute({
    sql: `INSERT INTO sales (cashier_id, customer_name, customer_id_number, customer_email, subtotal_cents, discount_cents, tax_rate_bps, tax_cents, total_cents, payment_method, status, kitchen_status, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'completed', 'preparing', ?)`,
    args: [
      cashier.id,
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

  await saveSaleItems(db, saleId, resolvedLines);

  // Secuencia atómica de facturación
  const seqRes = await db.execute(`INSERT INTO sequences (name, current_value) VALUES ('invoice_seq', 1)
    ON CONFLICT(name) DO UPDATE SET current_value = current_value + 1 RETURNING current_value`);
  const nextSeq = Number(seqRes.rows[0].current_value);
  const invoiceNumber = `001-001-${String(nextSeq).padStart(9, "0")}`;

  const invRes = await db.execute({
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

  const payRes = await db.execute({
    sql: `INSERT INTO payments (sale_id, cashier_id, method, amount_cents, received_cents, change_cents, reference, card_last4, status, rejection_reason, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'approved', '', ?)`,
    args: [
      saleId,
      cashier.id,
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

  // The QR belongs to this sale, even when a lost response is retried or a receipt is reprinted.
  const trackingToken = randomBytes(32).toString("base64url");
  const statements: InStatement[] = [{
    sql: "INSERT INTO order_tracking (sale_id, token) VALUES (?, ?)",
    args: [saleId, trackingToken],
  }];
  for (const [supplyId, reqItem] of requiredBySupply.entries()) {
    const before = reqItem.available;
    const after = Number((before - reqItem.required).toFixed(3));
    statements.push({
      sql: "UPDATE supplies SET current_stock = ?, updated_at = ? WHERE id = ?",
      args: [after, now, supplyId],
    });
    statements.push({
      sql: "INSERT INTO sale_consumptions (sale_id, supply_id, qty_consumed) VALUES (?, ?, ?)",
      args: [saleId, supplyId, reqItem.required],
    });
    statements.push({
      sql: `INSERT INTO inventory_movements (supply_id, movement_type, qty_delta, stock_before, stock_after, invoice_id, user_id, note, created_at)
            VALUES (?, 'sale_out', ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        supplyId,
        -reqItem.required,
        before,
        after,
        invoiceId,
        cashier.id,
        `Venta factura ${invoiceNumber}`,
        now,
      ],
    });
  }
  const pickupCode = pickup ? `R-${randomBytes(5).toString("hex").toUpperCase()}` : null;
  if (pickupCode) {
    statements.push({
      sql: "INSERT INTO pickup_orders (sale_id, pickup_code) VALUES (?, ?)",
      args: [saleId, pickupCode],
    });
    if (body.pickupAt) statements.push({
      sql: "INSERT INTO pickup_schedule (sale_id, pickup_at) VALUES (?, ?)",
      args: [saleId, body.pickupAt],
    });
  }
  const earned = totals.totalCents > 0 ? 1 : 0;
  const spent = reward ? stampsPerTreat : 0;
  if (cardHash) statements.push({
    sql: "INSERT INTO rosi_stamps (sale_id, card_hash, earned, spent, reward_cents) VALUES (?, ?, ?, ?, ?)",
    args: [saleId, cardHash, earned, spent, reward],
  });
  await db.batch(statements);
  const membership = cardHash ? { loyalty: { earned, spent, balance: balance + earned - spent, rewardCents: reward } } : {};

  if (pickupCode) {
    return NextResponse.json({ ok: true, pickupCode, trackingToken, invoiceNumber, subtotalCents: totals.subtotalCents,
      taxCents: totals.taxCents, totalCents: totals.totalCents, ...membership, ...(body.pickupAt ? { pickupAt: body.pickupAt } : {}) }, { status: 201 });
  }
  return NextResponse.json(
    {
      ok: true,
      saleId,
      ...membership,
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
        trackingToken,
        customerName,
        customerIdNumber,
        cashierName: cashier.name,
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
}

export async function runCheckout(body: CheckoutInput, key: string | null, staff: { id: number; name: string } | null) {
  try {
    const signature = key ? createHash("sha256").update(JSON.stringify(body)).digest("hex") : "";
    const client = await ensureDb();
    const tx = await client.transaction("write");
    try {
      const cashier = staff ?? await pickupCashier(tx);
      if (key) {
        const previous = await tx.execute({
          sql: "SELECT signature, http_status, result FROM checkout_attempts WHERE cashier_id = ? AND attempt_key = ?",
          args: [cashier.id, key],
        });
        const row = previous.rows[0];
        if (row) {
          await tx.rollback();
          if (row.signature !== signature) {
            return NextResponse.json({ error: "Ese intento pertenece a otro pedido.", code: "attempt_conflict" }, { status: 409 });
          }
          return NextResponse.json(JSON.parse(String(row.result)), {
            status: Number(row.http_status), headers: { "Cache-Control": "private, no-store" },
          });
        }
      }
      const response = await checkout(tx, cashier, body, staff === null);
      response.headers.set("Cache-Control", "private, no-store");
      if (key && (response.ok || response.status === 402)) {
        await tx.execute({
          sql: "INSERT INTO checkout_attempts (cashier_id, attempt_key, signature, http_status, result) VALUES (?, ?, ?, ?, ?)",
          args: [cashier.id, key, signature, response.status, await response.clone().text()],
        });
      }
      await tx.commit();
      return response;
    } finally {
      tx.close();
    }
  } catch (err) {
    console.error("Checkout transaction failed:", err);
    return NextResponse.json({ error: "No se pudo confirmar el resultado. Vuelve a comprobar el intento." }, { status: 500 });
  }
}
