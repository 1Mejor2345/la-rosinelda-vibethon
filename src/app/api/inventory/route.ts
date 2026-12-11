import { NextResponse } from "next/server";
import { ensureDb } from "@/db/client";
import { requireAdmin, requireAuth } from "@/lib/auth";
import { nowIso } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAuth();
  if ("response" in auth) return auth.response;

  try {
    const db = await ensureDb();
    const supRes = await db.execute(
      `SELECT id, code, name, unit, current_stock, min_stock, cost_cents, updated_at
       FROM supplies
       ORDER BY CASE WHEN current_stock <= min_stock THEN 0 ELSE 1 END, name ASC`
    );

    const movRes = await db.execute(
      `SELECT m.id, m.supply_id, s.name AS supply_name, s.unit AS supply_unit,
              m.movement_type, m.qty_delta, m.stock_before, m.stock_after,
              m.invoice_id, i.invoice_number,
              u.name AS user_name, m.note, m.created_at
       FROM inventory_movements m
       JOIN supplies s ON s.id = m.supply_id
       LEFT JOIN invoices i ON i.id = m.invoice_id
       LEFT JOIN users u ON u.id = m.user_id
       ORDER BY m.created_at DESC, m.id DESC
       LIMIT 100`
    );

    const supplies = supRes.rows.map((s) => {
      const currentStock = Number(s.current_stock);
      const minStock = Number(s.min_stock);
      const isLowStock = currentStock <= minStock;
      const target = minStock * 2;
      const suggestedRestockQty = isLowStock ? Math.max(1, Math.ceil(target - currentStock)) : 0;
      return {
        id: Number(s.id),
        code: String(s.code),
        name: String(s.name),
        unit: String(s.unit),
        currentStock,
        minStock,
        costCents: Number(s.cost_cents),
        isLowStock,
        suggestedRestockQty,
        updatedAt: String(s.updated_at),
      };
    });

    const movements = movRes.rows.map((m) => ({
      id: Number(m.id),
      supplyId: Number(m.supply_id),
      supplyName: String(m.supply_name),
      supplyUnit: String(m.supply_unit),
      movementType: String(m.movement_type),
      qtyDelta: Number(m.qty_delta),
      stockBefore: Number(m.stock_before),
      stockAfter: Number(m.stock_after),
      invoiceId: m.invoice_id ? Number(m.invoice_id) : null,
      invoiceNumber: m.invoice_number ? String(m.invoice_number) : null,
      userName: m.user_name ? String(m.user_name) : "Sistema",
      note: String(m.note || ""),
      createdAt: String(m.created_at),
    }));

    return NextResponse.json({ supplies, movements });
  } catch (err) {
    console.error("GET /api/inventory error:", err);
    return NextResponse.json({ error: "Error cargando inventario." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;

  try {
    const body = (await req.json()) as {
      action: "restock" | "adjust" | "create";
      supplyId?: number;
      qty?: number;
      note?: string;
      code?: string;
      name?: string;
      unit?: "g" | "ml" | "u";
      minStock?: number;
      costCents?: number;
    };

    const db = await ensureDb();
    const now = nowIso();

    if (body.action === "create") {
      const name = (body.name || "").trim();
      const code = (body.code || name.toUpperCase().replace(/[^A-Z0-9]+/g, "-")).trim();
      const unit = body.unit;
      const initialQty = Math.max(0, Number(body.qty) || 0);
      const minStock = Math.max(0, Number(body.minStock) || 0);
      if (!name || !code || !unit || !["g", "ml", "u"].includes(unit)) {
        return NextResponse.json({ error: "Código, nombre y unidad (g/ml/u) son obligatorios." }, { status: 400 });
      }

      const tx = await db.transaction("write");
      let createdId = 0;
      try {
        const ins = await tx.execute({
          sql: `INSERT INTO supplies (code, name, unit, current_stock, min_stock, cost_cents, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)`,
          args: [code, name, unit, initialQty, minStock, Math.max(0, Math.round(Number(body.costCents) || 0)), now],
        });
        createdId = Number(ins.lastInsertRowid);
        if (initialQty > 0) {
          await tx.execute({
            sql: `INSERT INTO inventory_movements (supply_id, movement_type, qty_delta, stock_before, stock_after, user_id, note, created_at)
                  VALUES (?, 'purchase_in', ?, 0, ?, ?, ?, ?)`,
            args: [createdId, initialQty, initialQty, auth.session.id, (body.note || "Stock inicial").trim(), now],
          });
        }
        await tx.commit();
      } catch (err) {
        await tx.rollback();
        throw err;
      } finally {
        tx.close();
      }
      return NextResponse.json({ id: createdId, ok: true }, { status: 201 });
    }

    const supplyId = Number(body.supplyId);
    const qty = Number(body.qty);
    if (!Number.isInteger(supplyId) || supplyId <= 0 || !Number.isFinite(qty) || qty === 0) {
      return NextResponse.json({ error: "Insumo y cantidad válida son obligatorios." }, { status: 400 });
    }
    if (body.action === "restock" && qty < 0) {
      return NextResponse.json({ error: "El ingreso de mercadería debe ser mayor a cero." }, { status: 400 });
    }

    const tx = await db.transaction("write");
    try {
      const cur = await tx.execute({
        sql: "SELECT id, current_stock, name FROM supplies WHERE id = ?",
        args: [supplyId],
      });
      const row = cur.rows[0];
      if (!row) {
        await tx.rollback();
        return NextResponse.json({ error: "Insumo no encontrado." }, { status: 404 });
      }

      const before = Number(row.current_stock);
      const after = before + qty;
      if (after < 0) {
        await tx.rollback();
        return NextResponse.json(
          { error: `El ajuste dejaría el stock de ${row.name} en negativo.` },
          { status: 400 }
        );
      }

      await tx.execute({
        sql: "UPDATE supplies SET current_stock = ?, updated_at = ? WHERE id = ?",
        args: [after, now, supplyId],
      });

      const movType = body.action === "restock" ? "purchase_in" : "adjustment";
      const note =
        (body.note || "").trim() ||
        (movType === "purchase_in" ? "Ingreso de mercadería" : "Ajuste manual de inventario");

      await tx.execute({
        sql: `INSERT INTO inventory_movements (supply_id, movement_type, qty_delta, stock_before, stock_after, user_id, note, created_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [supplyId, movType, qty, before, after, auth.session.id, note, now],
      });

      await tx.commit();
      return NextResponse.json({ ok: true, stockBefore: before, stockAfter: after });
    } catch (err) {
      await tx.rollback();
      throw err;
    } finally {
      tx.close();
    }
  } catch (err) {
    console.error("POST /api/inventory error:", err);
    return NextResponse.json({ error: "No se pudo actualizar el inventario." }, { status: 500 });
  }
}
