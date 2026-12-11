import { NextResponse } from "next/server";
import { ensureDb } from "@/db/client";
import { requireAuth } from "@/lib/auth";
import { getEcuadorTodayBoundsIso } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAuth();
  if ("response" in auth) return auth.response;

  try {
    const db = await ensureDb();
    const { startIso, endIso } = getEcuadorTodayBoundsIso();
    const salesRes = await db.execute({
      sql: `SELECT s.id, s.customer_name, s.kitchen_status, s.created_at, i.invoice_number
            FROM sales s
            JOIN invoices i ON i.sale_id = s.id
            WHERE s.status = 'completed' AND s.created_at >= ? AND s.created_at < ?
            ORDER BY s.created_at DESC`,
      args: [startIso, endIso],
    });

    const itemsRes = await db.execute({
      sql: `SELECT si.sale_id, si.product_name, si.quantity, si.notes FROM sale_items si
            JOIN sales s ON s.id = si.sale_id
            WHERE s.status = 'completed' AND s.created_at >= ? AND s.created_at < ?
            ORDER BY si.id`,
      args: [startIso, endIso],
    });
    const itemsMap = new Map<number, Array<{ name: string; quantity: number; notes: string }>>();
    for (const r of itemsRes.rows) {
      const sid = Number(r.sale_id);
      const list = itemsMap.get(sid) || [];
      list.push({
        name: String(r.product_name),
        quantity: Number(r.quantity),
        notes: String(r.notes || ""),
      });
      itemsMap.set(sid, list);
    }

    return NextResponse.json({
      orders: salesRes.rows.map((s) => ({
        saleId: Number(s.id),
        invoiceNumber: String(s.invoice_number),
        customerName: String(s.customer_name),
        kitchenStatus: String(s.kitchen_status),
        createdAt: String(s.created_at),
        items: itemsMap.get(Number(s.id)) || [],
      })),
    });
  } catch (err) {
    console.error("GET /api/kitchen error:", err);
    return NextResponse.json({ error: "Error cargando pantalla de cocina." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const auth = await requireAuth();
  if ("response" in auth) return auth.response;

  try {
    const body = (await req.json()) as {
      saleId?: number;
      kitchenStatus?: "preparing" | "ready" | "delivered";
    };
    const saleId = Number(body.saleId);
    const status = body.kitchenStatus;
    if (!Number.isInteger(saleId) || !status || !["preparing", "ready", "delivered"].includes(status)) {
      return NextResponse.json({ error: "Parámetros inválidos." }, { status: 400 });
    }

    const db = await ensureDb();
    const update = await db.execute({
      sql: "UPDATE sales SET kitchen_status = ? WHERE id = ? AND status = 'completed'",
      args: [status, saleId],
    });
    if (!update.rowsAffected) {
      return NextResponse.json({ error: "El pedido ya no está disponible en cocina." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PATCH /api/kitchen error:", err);
    return NextResponse.json({ error: "Error actualizando estado en cocina." }, { status: 500 });
  }
}
