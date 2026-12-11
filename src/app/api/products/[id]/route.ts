import { NextResponse } from "next/server";
import { ensureDb } from "@/db/client";
import { requireAdmin } from "@/lib/auth";
import { nowIso } from "@/lib/time";
import { loadProductsWithRecipes } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;

  try {
    const { id } = await context.params;
    const productId = Number(id);
    if (!Number.isInteger(productId) || productId <= 0) {
      return NextResponse.json({ error: "ID de producto inválido." }, { status: 400 });
    }

    const body = (await req.json()) as {
      name?: string;
      category?: string;
      description?: string;
      priceCents?: number;
      imageUrl?: string;
      active?: boolean;
      featured?: boolean;
      recipes?: Array<{ supplyId: number; qtyRequired: number }>;
    };

    const db = await ensureDb();
    const existing = await db.execute({
      sql: "SELECT * FROM products WHERE id = ?",
      args: [productId],
    });
    if (!existing.rows[0]) {
      return NextResponse.json({ error: "Producto no encontrado." }, { status: 404 });
    }
    const row = existing.rows[0];
    const now = nowIso();

    const nextName = body.name !== undefined ? body.name.trim() : String(row.name);
    const nextCategory = body.category !== undefined ? body.category.trim() : String(row.category);
    const nextDesc = body.description !== undefined ? body.description.trim() : String(row.description);
    const nextPrice =
      body.priceCents !== undefined ? Math.round(Number(body.priceCents)) : Number(row.price_cents);
    const nextImage = body.imageUrl !== undefined ? body.imageUrl.trim() : String(row.image_url);
    const nextActive = body.active !== undefined ? (body.active ? 1 : 0) : Number(row.active);
    const nextFeatured = body.featured !== undefined ? (body.featured ? 1 : 0) : Number(row.featured);

    if (!nextName || !Number.isFinite(nextPrice) || nextPrice < 0) {
      return NextResponse.json({ error: "Datos inválidos al actualizar producto." }, { status: 400 });
    }

    const tx = await db.transaction("write");
    try {
      await tx.execute({
        sql: `UPDATE products
              SET name = ?, category = ?, description = ?, price_cents = ?, image_url = ?, active = ?, featured = ?, updated_at = ?
              WHERE id = ?`,
        args: [nextName, nextCategory, nextDesc, nextPrice, nextImage, nextActive, nextFeatured, now, productId],
      });

      if (Array.isArray(body.recipes)) {
        await tx.execute({
          sql: "DELETE FROM product_recipes WHERE product_id = ?",
          args: [productId],
        });
        for (const r of body.recipes) {
          const sId = Number(r.supplyId);
          const qty = Number(r.qtyRequired);
          if (sId > 0 && qty > 0) {
            await tx.execute({
              sql: "INSERT INTO product_recipes (product_id, supply_id, qty_required) VALUES (?, ?, ?)",
              args: [productId, sId, qty],
            });
          }
        }
      }
      await tx.commit();
    } catch (err) {
      await tx.rollback();
      throw err;
    } finally {
      tx.close();
    }

    const all = await loadProductsWithRecipes(false);
    return NextResponse.json({ product: all.find((p) => p.id === productId) });
  } catch (err) {
    console.error("PATCH /api/products/[id] error:", err);
    return NextResponse.json({ error: "No se pudo actualizar el producto." }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;

  try {
    const { id } = await context.params;
    const productId = Number(id);
    if (!Number.isInteger(productId) || productId <= 0) {
      return NextResponse.json({ error: "ID inválido." }, { status: 400 });
    }

    const db = await ensureDb();
    await db.execute({
      sql: "UPDATE products SET active = 0, updated_at = ? WHERE id = ?",
      args: [nowIso(), productId],
    });
    return NextResponse.json({ ok: true, deactivated: true });
  } catch (err) {
    console.error("DELETE /api/products/[id] error:", err);
    return NextResponse.json({ error: "No se pudo desactivar el producto." }, { status: 500 });
  }
}
