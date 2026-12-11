import { NextResponse } from "next/server";
import { ensureDb } from "@/db/client";
import { requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireAuth();
  if ("response" in auth) return auth.response;

  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") || "";
    const method = searchParams.get("method") || "";
    const q = (searchParams.get("q") || "").trim().toLowerCase();

    const db = await ensureDb();
    const invRes = await db.execute(
      `SELECT i.*, p.received_cents, p.change_cents, p.reference, p.card_last4,
              u.name AS cashier_name, vu.name AS voided_by_name
       FROM invoices i
       JOIN sales s ON s.id = i.sale_id
       LEFT JOIN payments p ON p.sale_id = s.id AND p.status = 'approved'
       LEFT JOIN users u ON u.id = s.cashier_id
       LEFT JOIN users vu ON vu.id = i.voided_by
       ORDER BY i.id DESC
       LIMIT 150`
    );

    const itemsRes = await db.execute(
      `SELECT sale_id, product_id, product_name, quantity, unit_price_cents, line_total_cents, notes
       FROM sale_items
       ORDER BY id ASC`
    );

    const itemsBySale = new Map<
      number,
      Array<{
        productId: number;
        name: string;
        quantity: number;
        unitPriceCents: number;
        lineTotalCents: number;
        notes: string;
      }>
    >();

    for (const row of itemsRes.rows) {
      const sid = Number(row.sale_id);
      const list = itemsBySale.get(sid) || [];
      list.push({
        productId: Number(row.product_id),
        name: String(row.product_name),
        quantity: Number(row.quantity),
        unitPriceCents: Number(row.unit_price_cents),
        lineTotalCents: Number(row.line_total_cents),
        notes: String(row.notes || ""),
      });
      itemsBySale.set(sid, list);
    }

    const filtered = invRes.rows
      .map((r) => ({
        id: Number(r.id),
        invoiceNumber: String(r.invoice_number),
        saleId: Number(r.sale_id),
        customerName: String(r.customer_name),
        customerIdNumber: String(r.customer_id_number),
        customerEmail: String(r.customer_email || ""),
        subtotalCents: Number(r.subtotal_cents),
        discountCents: Number(r.discount_cents),
        taxRateBps: Number(r.tax_rate_bps),
        taxCents: Number(r.tax_cents),
        totalCents: Number(r.total_cents),
        paymentMethod: String(r.payment_method),
        receivedCents: r.received_cents !== null ? Number(r.received_cents) : null,
        changeCents: r.change_cents !== null ? Number(r.change_cents) : null,
        reference: String(r.reference || ""),
        cardLast4: String(r.card_last4 || ""),
        status: String(r.status),
        voidReason: String(r.void_reason || ""),
        voidedByName: r.voided_by_name ? String(r.voided_by_name) : null,
        voidedAt: r.voided_at ? String(r.voided_at) : null,
        issuedAt: String(r.issued_at),
        cashierName: r.cashier_name ? String(r.cashier_name) : "Cajero",
        items: itemsBySale.get(Number(r.sale_id)) || [],
      }))
      .filter((inv) => {
        if (status && inv.status !== status) return false;
        if (method && inv.paymentMethod !== method) return false;
        if (q) {
          const hay = `${inv.invoiceNumber} ${inv.customerName} ${inv.customerIdNumber}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

    return NextResponse.json({ invoices: filtered });
  } catch (err) {
    console.error("GET /api/invoices error:", err);
    return NextResponse.json({ error: "Error cargando facturas." }, { status: 500 });
  }
}
