import { NextResponse } from "next/server";
import { ensureDb } from "@/db/client";
import { requireAuth } from "@/lib/auth";
import { runCheckout } from "@/lib/checkout";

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

export async function POST(req: Request) {
  const auth = await requireAuth();
  if ("response" in auth) return auth.response;
  const key = req.headers.get("idempotency-key");
  if (key !== null && !/^[a-f0-9-]{36}$/i.test(key)) {
    return NextResponse.json({ error: "Identificador de intento inválido." }, { status: 400 });
  }
  try {
    return await runCheckout(await req.json(), key, auth.session);
  } catch {
    return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });
  }
}
