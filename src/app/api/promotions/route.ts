import { getCatalogImageUrl } from "@/lib/catalog-image";
import { NextResponse } from "next/server";
import { ensureDb } from "@/db/client";
import { requireAdmin } from "@/lib/auth";
import { nowIso } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const activeOnly = searchParams.get("activeOnly") === "1";
    if (!activeOnly) {
      const auth = await requireAdmin();
      if ("response" in auth) return auth.response;
    }
    const db = await ensureDb();
    const res = await db.execute({
      sql: `SELECT pr.*, p.name AS product_name, p.price_cents AS product_price_cents
            FROM promotions pr
            LEFT JOIN products p ON p.id = pr.product_id
            ${activeOnly ? "WHERE pr.active = 1 AND (pr.product_id IS NULL OR p.active = 1)" : ""}
            ORDER BY pr.id DESC`,
      args: [],
    });
    return NextResponse.json({
      promotions: res.rows.map((r) => ({
        id: Number(r.id),
        title: String(r.title),
        subtitle: String(r.subtitle),
        badge: String(r.badge),
        discountPercent: Number(r.discount_percent),
        productId: r.product_id ? Number(r.product_id) : null,
        productName: r.product_name ? String(r.product_name) : null,
        productPriceCents: r.product_price_cents !== null ? Number(r.product_price_cents) : null,
        imageUrl: getCatalogImageUrl(r.image_url),
        active: Number(r.active) === 1,
        updatedAt: String(r.updated_at),
      })),
    });
  } catch (err) {
    console.error("GET /api/promotions error:", err);
    return NextResponse.json({ error: "Error cargando promociones." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;

  try {
    const body = (await req.json()) as {
      title?: string;
      subtitle?: string;
      badge?: string;
      discountPercent?: number;
      productId?: number | null;
      imageUrl?: string;
      active?: boolean;
    };
    const title = (body.title || "").trim();
    if (!title) {
      return NextResponse.json({ error: "El título de la promoción es obligatorio." }, { status: 400 });
    }
    const db = await ensureDb();
    const res = await db.execute({
      sql: `INSERT INTO promotions (title, subtitle, badge, discount_percent, product_id, image_url, active, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        title,
        (body.subtitle || "").trim(),
        (body.badge || "PROMO").trim(),
        Math.min(100, Math.max(0, Math.round(Number(body.discountPercent) || 0))),
        body.productId ? Number(body.productId) : null,
        (body.imageUrl || "/images/products/copa_rosinelda.webp").trim(),
        body.active === false ? 0 : 1,
        nowIso(),
      ],
    });
    return NextResponse.json({ id: Number(res.lastInsertRowid), ok: true }, { status: 201 });
  } catch (err) {
    console.error("POST /api/promotions error:", err);
    return NextResponse.json({ error: "No se pudo crear la promoción." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;

  try {
    const body = (await req.json()) as {
      id: number;
      title?: string;
      subtitle?: string;
      badge?: string;
      discountPercent?: number;
      productId?: number | null;
      imageUrl?: string;
      active?: boolean;
    };
    const db = await ensureDb();
    const cur = await db.execute({ sql: "SELECT * FROM promotions WHERE id = ?", args: [body.id] });
    const row = cur.rows[0];
    if (!row) {
      return NextResponse.json({ error: "Promoción no encontrada." }, { status: 404 });
    }
    await db.execute({
      sql: `UPDATE promotions
            SET title = ?, subtitle = ?, badge = ?, discount_percent = ?, product_id = ?, image_url = ?, active = ?, updated_at = ?
            WHERE id = ?`,
      args: [
        body.title !== undefined ? body.title.trim() : String(row.title),
        body.subtitle !== undefined ? body.subtitle.trim() : String(row.subtitle),
        body.badge !== undefined ? body.badge.trim() : String(row.badge),
        body.discountPercent !== undefined
          ? Math.min(100, Math.max(0, Math.round(Number(body.discountPercent))))
          : Number(row.discount_percent),
        body.productId !== undefined ? body.productId : row.product_id,
        body.imageUrl !== undefined ? body.imageUrl.trim() : String(row.image_url),
        body.active !== undefined ? (body.active ? 1 : 0) : Number(row.active),
        nowIso(),
        body.id,
      ],
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PATCH /api/promotions error:", err);
    return NextResponse.json({ error: "Error actualizando promoción." }, { status: 500 });
  }
}
