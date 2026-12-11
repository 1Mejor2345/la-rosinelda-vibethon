import React from "react";
import { redirect } from "next/navigation";
import { ensureDb } from "@/db/client";
import { getSession } from "@/lib/auth";
import { getEcuadorTodayBoundsIso } from "@/lib/time";
import { KitchenClient, type KitchenOrder } from "@/components/KitchenClient";

export const dynamic = "force-dynamic";

export default async function CocinaPage() {
  const session = await getSession();
  if (!session) redirect("/login");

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

  const itemsRes = await db.execute(
    `SELECT sale_id, product_name, quantity, notes FROM sale_items ORDER BY id ASC`
  );
  const itemsMap = new Map<number, KitchenOrder["items"]>();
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

  const orders: KitchenOrder[] = salesRes.rows.map((s) => ({
    saleId: Number(s.id),
    invoiceNumber: String(s.invoice_number),
    customerName: String(s.customer_name),
    kitchenStatus: String(s.kitchen_status) as KitchenOrder["kitchenStatus"],
    createdAt: String(s.created_at),
    items: itemsMap.get(Number(s.id)) || [],
  }));

  return <KitchenClient user={session} initialOrders={orders} />;
}
