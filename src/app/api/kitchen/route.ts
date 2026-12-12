import { NextResponse } from "next/server";
import { ensureDb } from "@/db/client";
import { requireAuth } from "@/lib/auth";
import { getKitchenOrders } from "@/lib/kitchen";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAuth();
  if ("response" in auth) return auth.response;

  try {
    return NextResponse.json({ orders: await getKitchenOrders() });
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
