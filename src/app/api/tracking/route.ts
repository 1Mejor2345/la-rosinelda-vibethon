import { NextResponse } from "next/server";
import { ensureDb } from "@/db/client";
import { nowIso } from "@/lib/time";

function trackingToken(req: Request) {
  return /^Bearer ([\w-]{43})$/i.exec(req.headers.get("authorization") ?? "")?.[1];
}

function reply(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" },
  });
}

const notFound = () => reply({ error: "No encontramos este pedido." }, 404);

export async function GET(req: Request) {
  const token = trackingToken(req);
  if (!token) return notFound();
  try {
    const db = await ensureDb();
    // Only web orders have exclusively system-generated notes. Till notes may include private text.
    const { rows } = await db.execute({
      sql: `SELECT CASE WHEN s.status = 'voided' THEN 'voided' ELSE s.kitchen_status END AS status,
                   COALESCE(p.pickup_code, substr(i.invoice_number, -4)) AS code, t.rating,
                   si.product_name, si.quantity, ps.pickup_at,
                   CASE WHEN p.sale_id IS NULL THEN '' ELSE si.notes END AS notes
            FROM order_tracking t
            JOIN sales s ON s.id = t.sale_id
            JOIN invoices i ON i.sale_id = s.id
            LEFT JOIN pickup_orders p ON p.sale_id = s.id
            LEFT JOIN pickup_schedule ps ON ps.sale_id = s.id
            JOIN sale_items si ON si.sale_id = s.id
            WHERE t.token = ? ORDER BY si.id`,
      args: [token],
    });
    const order = rows[0];
    if (!order) return notFound();
    return reply({
      status: order.status,
      code: order.code,
      ...(order.pickup_at ? { pickupAt: order.pickup_at } : {}),
      rating: order.rating,
      items: rows.map(row => ({
        name: row.product_name, quantity: Number(row.quantity), notes: row.notes,
      })),
    });
  } catch {
    return reply({ error: "No se pudo consultar el pedido." }, 503);
  }
}

async function readRating(req: Request) {
  const limit = 1024;
  if (req.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json" ||
      Number(req.headers.get("content-length")) > limit || !req.body) return null;
  const reader = req.body.getReader();
  const buffer = Buffer.alloc(limit);
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (size + value.length > limit) {
        await reader.cancel();
        return null;
      }
      buffer.set(value, size);
      size += value.length;
    }
    const rating: unknown = JSON.parse(buffer.toString("utf8", 0, size))?.rating;
    return typeof rating === "number" && Number.isInteger(rating) && rating >= 1 && rating <= 5 ? rating : null;
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

export async function POST(req: Request) {
  const token = trackingToken(req);
  if (!token) return notFound();
  const rating = await readRating(req);
  if (rating === null) {
    return reply({ error: "Elige entre una y cinco estrellas." }, 400);
  }
  try {
    const db = await ensureDb();
    // A single conditional write also covers two people scanning the same QR.
    const result = await db.execute({
      sql: `UPDATE order_tracking SET rating = ?, rated_at = ?
            WHERE token = ? AND rating IS NULL
              AND EXISTS (SELECT 1 FROM sales s WHERE s.id = order_tracking.sale_id
                          AND s.status = 'completed' AND s.kitchen_status = 'delivered')`,
      args: [rating, nowIso(), token],
    });
    if (result.rowsAffected) return reply({ rating });
    const { rows } = await db.execute({ sql: "SELECT rating FROM order_tracking WHERE token = ?", args: [token] });
    if (!rows.length) return notFound();
    if (rows[0].rating != null) return reply({ error: "Ya calificaste este pedido.", rating: rows[0].rating }, 409);
    return reply({ error: "Solo puedes calificar un pedido entregado." }, 409);
  } catch {
    return reply({ error: "No se pudo guardar la calificación." }, 503);
  }
}
