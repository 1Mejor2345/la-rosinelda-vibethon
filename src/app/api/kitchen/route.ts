import { NextResponse } from "next/server";
import { ensureDb } from "@/db/client";
import { requireAuth } from "@/lib/auth";
import { getKitchenOrders } from "@/lib/kitchen";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAuth();
  if ("response" in auth) return auth.response;

  try {
    return NextResponse.json({ orders: await getKitchenOrders() }, {
      headers: { "Cache-Control": "private, no-store" },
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
    const saleId = Number(body?.saleId);
    const status = body?.kitchenStatus;
    if (!Number.isSafeInteger(saleId) || saleId <= 0 || !status || !["preparing", "ready", "delivered"].includes(status)) {
      return NextResponse.json({ error: "Parámetros inválidos." }, { status: 400 });
    }

    const db = await ensureDb();
    // Compare and advance in one statement. Retrying a confirmed step is safe,
    // but an older tablet cannot reopen a delivered order or skip preparation.
    const previous = status === "delivered" ? "ready" : "preparing";
    const update = await db.execute({
      sql: `UPDATE sales SET kitchen_status = ?
            WHERE id = ? AND status = 'completed' AND kitchen_status IN (?, ?)`,
      args: [status, saleId, previous, status],
    });
    if (!update.rowsAffected) {
      const sale = await db.execute({
        sql: "SELECT 1 FROM sales WHERE id = ? AND status = 'completed'",
        args: [saleId],
      });
      if (sale.rows.length) {
        return NextResponse.json({ error: "El estado del pedido no permite ese cambio." }, { status: 409 });
      }
      return NextResponse.json({ error: "El pedido ya no está disponible en cocina." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PATCH /api/kitchen error:", err);
    return NextResponse.json({ error: "Error actualizando estado en cocina." }, { status: 500 });
  }
}
