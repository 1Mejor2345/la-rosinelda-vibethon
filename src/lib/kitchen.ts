import { ensureDb } from "@/db/client";
import { getEcuadorTodayBoundsIso } from "./time";

export interface KitchenOrder {
  saleId: number;
  invoiceNumber: string;
  customerName: string;
  pickupCode: string | null;
  pickupAt: string | null;
  kitchenStatus: "preparing" | "ready" | "delivered";
  createdAt: string;
  items: { name: string; quantity: number; notes: string }[];
}

export async function getKitchenOrders() {
  const db = await ensureDb();
  const { startIso, endIso } = getEcuadorTodayBoundsIso();
  const result = await db.execute({
    sql: `SELECT s.id, s.customer_name, s.kitchen_status, s.created_at, i.invoice_number,
                 p.pickup_code, ps.pickup_at, si.product_name, si.quantity, si.notes
          FROM sales s JOIN invoices i ON i.sale_id = s.id
          JOIN sale_items si ON si.sale_id = s.id
          LEFT JOIN pickup_orders p ON p.sale_id = s.id
          LEFT JOIN pickup_schedule ps ON ps.sale_id = s.id
          WHERE s.status = 'completed' AND (
            (s.created_at >= ? AND s.created_at < ?) OR
            (ps.pickup_at >= ? AND ps.pickup_at < ?) OR
            (s.kitchen_status IN ('preparing', 'ready') AND (
              p.sale_id IS NOT NULL OR EXISTS (SELECT 1 FROM order_tracking t WHERE t.sale_id = s.id)
            ))
          )
          ORDER BY ps.pickup_at ASC, s.created_at DESC, s.id DESC, si.id`,
    args: [startIso, endIso, startIso, endIso],
  });
  const orders = new Map<number, KitchenOrder>();
  for (const row of result.rows) {
    const id = Number(row.id);
    let order = orders.get(id);
    if (!order) {
      order = {
        saleId: id,
        invoiceNumber: String(row.invoice_number),
        customerName: String(row.customer_name),
        pickupCode: row.pickup_code ? String(row.pickup_code) : null,
        pickupAt: row.pickup_at ? String(row.pickup_at) : null,
        kitchenStatus: String(row.kitchen_status) as KitchenOrder["kitchenStatus"],
        createdAt: String(row.created_at),
        items: [],
      };
      orders.set(id, order);
    }
    order.items.push({ name: String(row.product_name), quantity: Number(row.quantity), notes: String(row.notes || "") });
  }
  return [...orders.values()];
}
