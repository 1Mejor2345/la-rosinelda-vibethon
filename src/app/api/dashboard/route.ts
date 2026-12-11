import { NextResponse } from "next/server";
import { ensureDb, getTaxRateBps } from "@/db/client";
import { requireAuth } from "@/lib/auth";
import { buildHourlySeries, getEcuadorHourFromIso, getEcuadorTodayBoundsIso } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAuth();
  if ("response" in auth) return auth.response;

  try {
    const db = await ensureDb();
    const { startIso, endIso, dateLabel } = getEcuadorTodayBoundsIso();
    const taxRateBps = await getTaxRateBps(db);

    const salesRes = await db.execute({
      sql: `SELECT id, total_cents, payment_method, status, created_at
            FROM sales
            WHERE created_at >= ? AND created_at < ?`,
      args: [startIso, endIso],
    });

    let todaySalesCents = 0;
    let completedCount = 0;
    let voidedCount = 0;
    const paymentBreakdown: Record<"cash" | "card" | "transfer", { totalCents: number; count: number }> = {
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

    const rejectedRes = await db.execute({
      sql: `SELECT COUNT(*) AS cnt FROM payments WHERE status = 'rejected' AND created_at >= ? AND created_at < ?`,
      args: [startIso, endIso],
    });
    const rejectedPaymentsToday = Number(rejectedRes.rows[0]?.cnt || 0);

    const topRes = await db.execute(
      `SELECT si.product_id, si.product_name, p.category, p.image_url,
              SUM(si.quantity) AS units_sold,
              SUM(si.line_total_cents) AS revenue_cents
       FROM sale_items si
       JOIN sales s ON s.id = si.sale_id
       LEFT JOIN products p ON p.id = si.product_id
       WHERE s.status = 'completed'
       GROUP BY si.product_id, si.product_name
       ORDER BY units_sold DESC, revenue_cents DESC
       LIMIT 6`
    );

    const lowStockRes = await db.execute(
      `SELECT id, code, name, unit, current_stock, min_stock
       FROM supplies
       WHERE current_stock <= min_stock
       ORDER BY (current_stock / MAX(min_stock, 1)) ASC, name ASC`
    );

    const ticketsRes = await db.execute(
      `SELECT id, customer_name, customer_email, subject, message, status, email_sent, created_at
       FROM support_tickets
       ORDER BY CASE WHEN status = 'open' THEN 0 ELSE 1 END, id DESC
       LIMIT 8`
    );

    const hours = buildHourlySeries(hourlyMap);

    const topProducts = topRes.rows.map((r) => ({
      productId: Number(r.product_id),
      name: String(r.product_name),
      category: String(r.category || "copas"),
      imageUrl: String(r.image_url || "/images/products/copa_rosinelda.webp"),
      unitsSold: Number(r.units_sold),
      revenueCents: Number(r.revenue_cents),
    }));

    return NextResponse.json({
      dateLabel,
      taxRateBps,
      kpis: {
        todaySalesCents,
        completedCount,
        voidedCount,
        averageTicketCents: completedCount > 0 ? Math.round(todaySalesCents / completedCount) : 0,
        rejectedPaymentsToday,
      },
      paymentBreakdown,
      topProducts,
      iceCreamOfTheDay: topProducts[0] || null,
      hourlySales: hours,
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
    });
  } catch (err) {
    console.error("GET /api/dashboard error:", err);
    return NextResponse.json({ error: "Error cargando métricas del panel." }, { status: 500 });
  }
}
