import { getCatalogImageUrl } from "@/lib/catalog-image";
import { ensureDb } from "@/db/client";
import { getEcuadorTodayBoundsIso } from "./time";

export interface RecipeItemDto {
  supplyId: number;
  supplyName: string;
  supplyUnit: string;
  currentStock: number;
  qtyRequired: number;
}

export interface ProductDto {
  id: number;
  slug: string;
  name: string;
  category: string;
  description: string;
  priceCents: number;
  imageUrl: string;
  active: boolean;
  featured: boolean;
  maxProducible: number;
  recipes: RecipeItemDto[];
  updatedAt: string;
}

export async function loadProductsWithRecipes(activeOnly = false): Promise<ProductDto[]> {
  const db = await ensureDb();
  const prodRes = await db.execute({
    sql: `SELECT id, slug, name, category, description, price_cents, image_url, active, featured, updated_at
          FROM products
          ${activeOnly ? "WHERE active = 1" : ""}
          ORDER BY featured DESC, category ASC, name ASC`,
    args: [],
  });

  const recRes = await db.execute(
    `SELECT pr.product_id, pr.supply_id, pr.qty_required,
            s.name AS supply_name, s.unit AS supply_unit, s.current_stock
     FROM product_recipes pr
     JOIN supplies s ON s.id = pr.supply_id
     ORDER BY s.name ASC`
  );

  const recipesByProduct = new Map<number, RecipeItemDto[]>();
  for (const r of recRes.rows) {
    const pid = Number(r.product_id);
    const list = recipesByProduct.get(pid) || [];
    list.push({
      supplyId: Number(r.supply_id),
      supplyName: String(r.supply_name),
      supplyUnit: String(r.supply_unit),
      currentStock: Number(r.current_stock),
      qtyRequired: Number(r.qty_required),
    });
    recipesByProduct.set(pid, list);
  }

  return prodRes.rows.map((p) => {
    const id = Number(p.id);
    const recipes = recipesByProduct.get(id) || [];
    let maxProducible = 999;
    if (recipes.length > 0) {
      maxProducible = Math.min(
        ...recipes.map((rc) => Math.max(0, Math.floor(rc.currentStock / rc.qtyRequired)))
      );
    }
    return {
      id,
      slug: String(p.slug),
      name: String(p.name),
      category: String(p.category),
      description: String(p.description),
      priceCents: Number(p.price_cents),
      imageUrl: getCatalogImageUrl(p.image_url),
      active: Number(p.active) === 1,
      featured: Number(p.featured) === 1,
      maxProducible,
      recipes,
      updatedAt: String(p.updated_at),
    };
  });
}

export async function getPublicCatalogData() {
  const db = await ensureDb();
  const { startIso, endIso } = getEcuadorTodayBoundsIso();
  const [products, promoRes, settingsRes, topRes] = await Promise.all([
    loadProductsWithRecipes(true),
    db.execute(
      `SELECT pr.*, p.name AS product_name, p.price_cents AS product_price_cents
       FROM promotions pr
       LEFT JOIN products p ON p.id = pr.product_id
       WHERE pr.active = 1 AND (pr.product_id IS NULL OR p.active = 1)
       ORDER BY pr.id DESC`
    ),
    db.execute("SELECT key, value FROM settings"),
    db.execute({
      sql: `SELECT si.product_id, p.name AS product_name, p.image_url, p.price_cents, SUM(si.quantity) AS units
       FROM sale_items si
       JOIN sales s ON s.id = si.sale_id
       JOIN products p ON p.id = si.product_id
       WHERE s.status = 'completed' AND p.active = 1 AND s.created_at >= ? AND s.created_at < ?
       GROUP BY si.product_id
       ORDER BY units DESC, si.product_id
       LIMIT 1`,
      args: [startIso, endIso],
    }),
  ]);

  const settingsMap: Record<string, string> = {};
  for (const r of settingsRes.rows) {
    settingsMap[String(r.key)] = String(r.value);
  }

  const star = topRes.rows[0];
  return {
    store: {
      name: settingsMap.store_name || "La Rosinelda",
      tagline: settingsMap.store_tagline || "Heladería · Frutería · Cafetería · Desde 1988",
      address: settingsMap.store_address || "Calle Bartolomé García 3-45 y Av. Teodoro Gómez de la Torre, Ibarra, Imbabura",
      phone: settingsMap.store_phone || "",
      facebookUrl: settingsMap.store_facebook || "",
      instagramUrl: settingsMap.store_instagram || "",
      contactEmail: settingsMap.store_contact_email || "",
      hours: settingsMap.store_hours || "Lunes a Domingo · 09:30 – 19:30",
      ivaRateBps: Number(settingsMap.iva_rate_bps || 1500),
    },
    products: products.map(product => ({
      id: product.id,
      slug: product.slug,
      name: product.name,
      description: product.description,
      category: product.category,
      priceCents: product.priceCents,
      imageUrl: product.imageUrl,
      featured: product.featured,
      maxProducible: product.maxProducible,
    })),
    promotions: promoRes.rows.map((r) => ({
      id: Number(r.id),
      title: String(r.title),
      subtitle: String(r.subtitle),
      badge: String(r.badge),
      discountPercent: Number(r.discount_percent),
      productId: r.product_id ? Number(r.product_id) : null,
      productName: r.product_name ? String(r.product_name) : null,
      productPriceCents: r.product_price_cents !== null ? Number(r.product_price_cents) : null,
      imageUrl: getCatalogImageUrl(r.image_url),
    })),
    iceCreamOfTheDay: star
      ? {
          id: Number(star.product_id),
          name: String(star.product_name),
          imageUrl: getCatalogImageUrl(star.image_url),
          priceCents: Number(star.price_cents),
          unitsSold: Number(star.units),
        }
      : null,
  };
}
