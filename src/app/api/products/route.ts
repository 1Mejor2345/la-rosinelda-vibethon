import { NextResponse } from "next/server";
import { ensureDb } from "@/db/client";
import { requireAdmin, requireAuth } from "@/lib/auth";
import { getPosCatalog, loadProductsWithRecipes } from "@/lib/catalog";
import { nowIso } from "@/lib/time";

export const dynamic = "force-dynamic";

function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") +
    "-" +
    Math.floor(100 + Math.random() * 900)
  );
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const activeOnly = searchParams.get("activeOnly") === "1";
    const auth = activeOnly ? await requireAuth() : await requireAdmin();
    if ("response" in auth) return auth.response;
    if (activeOnly) {
      const previous = req.headers.get("if-none-match")?.match(/^"pos-(\d+)"$/)?.[1];
      const snapshot = await getPosCatalog(previous);
      const headers = { "Cache-Control": "private, no-store", ETag: `"pos-${snapshot?.revision ?? previous}"` };
      return snapshot ? NextResponse.json(snapshot, { headers }) : new Response(null, { status: 304, headers });
    }
    const products = await loadProductsWithRecipes(activeOnly);
    return NextResponse.json({ products });
  } catch (err) {
    console.error("GET /api/products error:", err);
    return NextResponse.json({ error: "Error cargando productos." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;

  try {
    const body = (await req.json()) as {
      name?: string;
      category?: string;
      servedByScoop?: boolean;
      description?: string;
      priceCents?: number;
      imageUrl?: string;
      active?: boolean;
      featured?: boolean;
      recipes?: Array<{ supplyId: number; qtyRequired: number }>;
    };

    const name = (body.name || "").trim();
    const category = (body.category || "").trim();
    const priceCents = Math.round(Number(body.priceCents));
    const imageUrl = (body.imageUrl || "/images/products/copa_rosinelda.webp").trim();
    const validCategories = ["sabores", "conos", "copas", "toppings", "bebidas", "postres"];

    if (!name || !validCategories.includes(category)) {
      return NextResponse.json({ error: "Nombre y categoría válidos son obligatorios." }, { status: 400 });
    }
    if (!Number.isFinite(priceCents) || priceCents < 0) {
      return NextResponse.json({ error: "El precio debe ser un monto válido." }, { status: 400 });
    }

    const db = await ensureDb();
    const now = nowIso();
    let slug = slugify(name);
    if (category === "sabores" && typeof body.servedByScoop === "boolean") {
      const prefix = body.servedByScoop ? "bola" : "unidad";
      slug = `${prefix}-${slug.replace(/^bola-/, "")}`;
    }

    const tx = await db.transaction("write");
    let createdId = 0;
    try {
      const ins = await tx.execute({
        sql: `INSERT INTO products (slug, name, category, description, price_cents, image_url, active, featured, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          slug,
          name,
          category,
          (body.description || "").trim(),
          priceCents,
          imageUrl,
          body.active === false ? 0 : 1,
          body.featured ? 1 : 0,
          now,
          now,
        ],
      });
      createdId = Number(ins.lastInsertRowid);

      for (const r of body.recipes || []) {
        const sId = Number(r.supplyId);
        const qty = Number(r.qtyRequired);
        if (sId > 0 && qty > 0) {
          await tx.execute({
            sql: "INSERT INTO product_recipes (product_id, supply_id, qty_required) VALUES (?, ?, ?)",
            args: [createdId, sId, qty],
          });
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
    const created = all.find((p) => p.id === createdId);
    return NextResponse.json({ product: created }, { status: 201 });
  } catch (err) {
    console.error("POST /api/products error:", err);
    return NextResponse.json({ error: "No se pudo crear el producto." }, { status: 500 });
  }
}
