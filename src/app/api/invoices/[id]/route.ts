import { NextResponse } from "next/server";
import { ensureDb } from "@/db/client";
import { requireAuth } from "@/lib/auth";
import { invoiceItem, invoiceItemsSql } from "@/lib/invoice-items";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if ("response" in auth) return auth.response;

  try {
    const { id } = await context.params;
    const invoiceId = Number(id);
    if (!Number.isInteger(invoiceId) || invoiceId <= 0) {
      return NextResponse.json({ error: "ID de factura inválido." }, { status: 400 });
    }

    const db = await ensureDb();
    const res = await db.execute({
      sql: `SELECT i.*, p.received_cents, p.change_cents, p.reference, p.card_last4, u.name AS cashier_name,
                   t.token AS tracking_token, po.pickup_code
            FROM invoices i
            JOIN sales s ON s.id = i.sale_id
            LEFT JOIN order_tracking t ON t.sale_id = s.id
            LEFT JOIN pickup_orders po ON po.sale_id = s.id
            LEFT JOIN payments p ON p.sale_id = s.id AND p.status = 'approved'
            LEFT JOIN users u ON u.id = s.cashier_id
            WHERE i.id = ?`,
      args: [invoiceId],
    });
    const row = res.rows[0];
    if (!row) {
      return NextResponse.json({ error: "Factura no encontrada." }, { status: 404 });
    }

    const itemsRes = await db.execute({
      sql: invoiceItemsSql + " WHERE si.sale_id = ? ORDER BY si.id",
      args: [Number(row.sale_id)],
    });

    return NextResponse.json({
      invoice: {
        id: Number(row.id),
        invoiceNumber: String(row.invoice_number),
        trackingToken: row.tracking_token ? String(row.tracking_token) : null,
        pickupCode: row.pickup_code ? String(row.pickup_code) : null,
        saleId: Number(row.sale_id),
        customerName: String(row.customer_name),
        customerIdNumber: String(row.customer_id_number),
        customerEmail: String(row.customer_email || ""),
        subtotalCents: Number(row.subtotal_cents),
        discountCents: Number(row.discount_cents),
        taxRateBps: Number(row.tax_rate_bps),
        taxCents: Number(row.tax_cents),
        totalCents: Number(row.total_cents),
        paymentMethod: String(row.payment_method),
        receivedCents: row.received_cents !== null ? Number(row.received_cents) : null,
        changeCents: row.change_cents !== null ? Number(row.change_cents) : null,
        reference: String(row.reference || ""),
        cardLast4: String(row.card_last4 || ""),
        status: String(row.status),
        voidReason: String(row.void_reason || ""),
        voidedAt: row.voided_at ? String(row.voided_at) : null,
        issuedAt: String(row.issued_at),
        cashierName: row.cashier_name ? String(row.cashier_name) : "Cajero",
        items: itemsRes.rows.map(invoiceItem),
      },
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (err) {
    console.error("GET /api/invoices/[id] error:", err);
    return NextResponse.json({ error: "Error cargando factura." }, { status: 500 });
  }
}
