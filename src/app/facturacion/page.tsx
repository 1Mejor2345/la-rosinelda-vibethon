import React from "react";
import { redirect } from "next/navigation";
import { ensureDb } from "@/db/client";
import { getSession } from "@/lib/auth";
import { InvoicesClient, type InvoiceRecord, type PaymentAttemptRecord } from "@/components/InvoicesClient";

export const dynamic = "force-dynamic";

export default async function FacturacionPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const db = await ensureDb();
  const [invRes, itemsRes, payRes] = await Promise.all([
    db.execute(
      `SELECT i.*, p.received_cents, p.change_cents, p.reference, p.card_last4,
              u.name AS cashier_name, vu.name AS voided_by_name
       FROM invoices i
       JOIN sales s ON s.id = i.sale_id
       LEFT JOIN payments p ON p.sale_id = s.id AND p.status = 'approved'
       LEFT JOIN users u ON u.id = s.cashier_id
       LEFT JOIN users vu ON vu.id = i.voided_by
       ORDER BY i.id DESC
       LIMIT 150`
    ),
    db.execute(
      `SELECT sale_id, product_name, quantity, unit_price_cents, line_total_cents, notes
       FROM sale_items
       ORDER BY id ASC`
    ),
    db.execute(
      `SELECT p.*, i.invoice_number, u.name AS cashier_name
       FROM payments p
       LEFT JOIN invoices i ON i.sale_id = p.sale_id
       LEFT JOIN users u ON u.id = p.cashier_id
       ORDER BY p.created_at DESC, p.id DESC
       LIMIT 60`
    ),
  ]);

  const itemsMap = new Map<number, InvoiceRecord["items"]>();
  for (const r of itemsRes.rows) {
    const sid = Number(r.sale_id);
    const list = itemsMap.get(sid) || [];
    list.push({
      name: String(r.product_name),
      quantity: Number(r.quantity),
      unitPriceCents: Number(r.unit_price_cents),
      lineTotalCents: Number(r.line_total_cents),
      notes: String(r.notes || ""),
    });
    itemsMap.set(sid, list);
  }

  const invoices: InvoiceRecord[] = invRes.rows.map((r) => ({
    id: Number(r.id),
    invoiceNumber: String(r.invoice_number),
    saleId: Number(r.sale_id),
    customerName: String(r.customer_name),
    customerIdNumber: String(r.customer_id_number),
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
    items: itemsMap.get(Number(r.sale_id)) || [],
  }));

  const payments: PaymentAttemptRecord[] = payRes.rows.map((r) => ({
    id: Number(r.id),
    saleId: r.sale_id ? Number(r.sale_id) : null,
    invoiceNumber: r.invoice_number ? String(r.invoice_number) : null,
    cashierName: r.cashier_name ? String(r.cashier_name) : "Cajero",
    method: String(r.method),
    amountCents: Number(r.amount_cents),
    reference: String(r.reference || ""),
    cardLast4: String(r.card_last4 || ""),
    status: String(r.status),
    rejectionReason: String(r.rejection_reason || ""),
    createdAt: String(r.created_at),
  }));

  return <InvoicesClient user={session} initialInvoices={invoices} initialPayments={payments} />;
}
