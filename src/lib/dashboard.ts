import { getCatalogImageUrl } from "@/lib/catalog-image";
import { ensureDb, getTaxRateBps } from "@/db/client";
import type { DashboardData } from "@/components/DashboardClient";
import { buildHourlySeries, getEcuadorHourFromIso, getEcuadorTodayBoundsIso } from "./time";

export async function getDashboardData(): Promise<DashboardData> {
  const db = await ensureDb();
  const { startIso, endIso, dateLabel } = getEcuadorTodayBoundsIso();
  const taxRateBps = await getTaxRateBps(db);

  const [salesRes, rejectedRes, topRes, lowStockRes, ticketsRes, ratingsRes] = await Promise.all([
    db.execute({
      sql: `SELECT id, total_cents, payment_method, status, created_at
            FROM sales
            WHERE created_at >= ? AND created_at < ?`,
      args: [startIso, endIso],
    }),
    db.execute({
      sql: `SELECT COUNT(*) AS cnt FROM payments WHERE status = 'rejected' AND created_at >= ? AND created_at < ?`,
      args: [startIso, endIso],
    }),
    db.execute({
      sql: `SELECT si.product_id, COALESCE(p.name, si.product_name) AS product_name, p.category, p.image_url,
              SUM(si.quantity) AS units_sold,
              SUM(si.line_total_cents) AS revenue_cents
       FROM sale_items si
       JOIN sales s ON s.id = si.sale_id
       LEFT JOIN products p ON p.id = si.product_id
       WHERE s.status = 'completed' AND s.created_at >= ? AND s.created_at < ?
       GROUP BY si.product_id
       ORDER BY units_sold DESC, revenue_cents DESC, si.product_id
       LIMIT 6`,
      args: [startIso, endIso],
    }),
    db.execute(
      `SELECT id, code, name, unit, current_stock, min_stock
       FROM supplies
       WHERE current_stock <= min_stock
       ORDER BY (current_stock / MAX(min_stock, 1)) ASC, name ASC`
    ),
    db.execute(
      `SELECT id, customer_name, customer_email, subject, message, status, email_sent, created_at
       FROM support_tickets
       ORDER BY CASE WHEN status = 'open' THEN 0 ELSE 1 END, id DESC
       LIMIT 8`
    ),
    db.execute({
      sql: `SELECT ROUND(AVG(t.rating), 1) AS average, COUNT(*) AS count
            FROM order_tracking t JOIN sales s ON s.id = t.sale_id
            WHERE s.status = 'completed' AND t.rating IS NOT NULL
            AND t.rated_at >= ? AND t.rated_at < ?`,
      args: [startIso, endIso],
    }),
  ]);

  let todaySalesCents = 0;
  let completedCount = 0;
  let voidedCount = 0;
  const paymentBreakdown: DashboardData["paymentBreakdown"] = {
    cash: { totalCents: 0, count: 0 },
    card: { totalCents: 0, count: 0 },
    transfer: { totalCents: 0, count: 0 },
  };
  const hourlyMap = new Map<number, number>();

  for (const s of salesRes.rows) {
    const status = String(s.status);
    const totalCents = Number(s.total_cents);
    const method = String(s.payment_method) as "cash" | "card" | "transfer";
    if (status === "voided") {
      voidedCount += 1;
      continue;
    }
    completedCount += 1;
    todaySalesCents += totalCents;
    if (paymentBreakdown[method]) {
      paymentBreakdown[method].totalCents += totalCents;
      paymentBreakdown[method].count += 1;
    }
    const hr = getEcuadorHourFromIso(String(s.created_at));
    hourlyMap.set(hr, (hourlyMap.get(hr) || 0) + totalCents);
  }

  const topProducts = topRes.rows.map((r) => ({
    productId: Number(r.product_id),
    name: String(r.product_name),
    category: String(r.category || "copas"),
    imageUrl: getCatalogImageUrl(r.image_url),
    unitsSold: Number(r.units_sold),
    revenueCents: Number(r.revenue_cents),
  }));

  return {
    dateLabel,
    taxRateBps,
    kpis: {
      todaySalesCents,
      completedCount,
      voidedCount,
      averageTicketCents: completedCount > 0 ? Math.round(todaySalesCents / completedCount) : 0,
      rejectedPaymentsToday: Number(rejectedRes.rows[0]?.cnt || 0),
      ratingCount: Number(ratingsRes.rows[0].count),
      ratingAverage: ratingsRes.rows[0].average === null ? null : Number(ratingsRes.rows[0].average),
    },
    paymentBreakdown,
    topProducts,
    iceCreamOfTheDay: topProducts[0] || null,
    hourlySales: buildHourlySeries(hourlyMap),
    lowStockSupplies: lowStockRes.rows.map((s) => {
      const currentStock = Number(s.current_stock);
      const minStock = Number(s.min_stock);
      return {
        id: Number(s.id),
        code: String(s.code),
        name: String(s.name),
        unit: String(s.unit),
        currentStock,
        minStock,
        suggestedRestockQty: Math.max(1, Math.ceil(minStock * 2 - currentStock)),
      };
    }),
    supportTickets: ticketsRes.rows.map((t) => ({
      id: Number(t.id),
      ticketCode: `TKT-${String(t.id).padStart(4, "0")}`,
      customerName: String(t.customer_name),
      customerEmail: String(t.customer_email),
      subject: String(t.subject),
      message: String(t.message),
      status: String(t.status) as "open" | "resolved",
      emailSent: Number(t.email_sent) === 1,
      createdAt: String(t.created_at),
    })),
  };
}
