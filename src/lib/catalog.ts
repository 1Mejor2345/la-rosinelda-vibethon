import { getCatalogImageUrl } from "@/lib/catalog-image";
import type { ResultSet } from "@libsql/client";
import { ensureDb, parseTaxRateBps } from "@/db/client";
import { getEcuadorTodayBoundsIso } from "./time";
import { dailyMenuPick } from "./menu-products";
import { sundaeSuggestions, weeklyScoopsQuery } from "./sundae-suggestions";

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
  offerPercent: number;
  imageUrl: string;
  active: boolean;
  featured: boolean;
  maxProducible: number;
  recipes: RecipeItemDto[];
  updatedAt: string;
}

// Use the best active product offer in both the catalog and the payment transaction.
export const offerPercentSql = `COALESCE((SELECT MAX(discount_percent) FROM promotions
  WHERE active = 1 AND product_id = products.id), 0)`;

function productQuery(activeOnly: boolean) {
  return `SELECT id, slug, name, category, description, price_cents, image_url, active, featured, updated_at,
                 ${offerPercentSql} AS offer_percent
          FROM products
          ${activeOnly ? "WHERE active = 1" : ""}
          ORDER BY featured DESC, category ASC, name ASC`;
}

const recipeQuery = `SELECT pr.product_id, pr.supply_id, pr.qty_required,
            s.name AS supply_name, s.unit AS supply_unit, s.current_stock
     FROM product_recipes pr
     JOIN supplies s ON s.id = pr.supply_id
     ORDER BY s.name ASC`;

function productsWithRecipes(prodRes: ResultSet, recRes: ResultSet): ProductDto[] {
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
      offerPercent: Number(p.offer_percent),
      imageUrl: getCatalogImageUrl(p.image_url),
      active: Number(p.active) === 1,
      featured: Number(p.featured) === 1,
      maxProducible,
      recipes,
      updatedAt: String(p.updated_at),
    };
  });
}

export async function loadProductsWithRecipes(activeOnly = false): Promise<ProductDto[]> {
  const db = await ensureDb();
  const [products, recipes] = await db.batch([productQuery(activeOnly), recipeQuery], "read");
  return productsWithRecipes(products, recipes);
}

const posRevisionQuery = "SELECT value FROM settings WHERE key = 'pos_catalog_revision'";

export interface PosCatalog {
  products: ProductDto[];
  taxRateBps: number;
  revision: string;
}

export function getPosCatalog(): Promise<PosCatalog>;
export function getPosCatalog(previousRevision: string | undefined): Promise<PosCatalog | null>;
export async function getPosCatalog(previousRevision?: string): Promise<PosCatalog | null> {
  const db = await ensureDb();
  if (previousRevision) {
    const revision = await db.execute(posRevisionQuery);
    if (String(revision.rows[0].value) === previousRevision) return null;
  }
  // Read prices, available stock, tax and their version from the same snapshot.
  const [products, recipes, tax, revision] = await db.batch([
    productQuery(true), recipeQuery, "SELECT value FROM settings WHERE key = 'iva_rate_bps'", posRevisionQuery,
  ], "read");
  return {
    products: productsWithRecipes(products, recipes),
    taxRateBps: parseTaxRateBps(tax.rows[0]?.value),
    revision: String(revision.rows[0].value),
  };
}

export const dailyUnitsSql = `SELECT si.product_id, SUM(si.quantity) AS units
  FROM sale_items si
  JOIN sales s ON s.id = si.sale_id
  WHERE s.status = 'completed' AND s.created_at >= ? AND s.created_at < ?
  GROUP BY si.product_id`;

export async function getPublicCatalogData(recipesForQuote?: Map<number, RecipeItemDto[]>) {
  const db = await ensureDb();
  const { startIso, endIso } = getEcuadorTodayBoundsIso();
  // One read transaction gives the storefront a fresh, consistent snapshot in one round trip.
  const [productRes, recipeRes, promoRes, settingsRes, topRes, videoRes, galleryRes, scoopsRes] = await db.batch([
    productQuery(true),
    recipeQuery,
    `SELECT pr.*, p.name AS product_name, p.price_cents AS product_price_cents
       FROM promotions pr
       LEFT JOIN products p ON p.id = pr.product_id
       WHERE pr.active = 1 AND (pr.product_id IS NULL OR p.active = 1)
       ORDER BY pr.id DESC`,
    "SELECT key, value FROM settings",
    { sql: dailyUnitsSql, args: [startIso, endIso] },
    "SELECT v.product_id, v.url FROM product_videos v JOIN products p ON p.id = v.product_id WHERE p.active = 1",
    `SELECT m.product_id, m.kind, m.url FROM product_gallery_media m JOIN products p ON p.id = m.product_id
     WHERE p.active = 1 ORDER BY m.product_id, m.position`,
    weeklyScoopsQuery(endIso),
  ], "read");
  const products = productsWithRecipes(productRes, recipeRes);
  // The assistant needs shared stock from this same snapshot. Keep recipes out
  // of the serialized public catalog, and skip the extra work on page loads.
  if (recipesForQuote) for (const p of products) recipesForQuote.set(p.id, p.recipes);
  const videoByProduct = new Map(videoRes.rows.map(row => [Number(row.product_id), String(row.url)]));
  const galleryByProduct = new Map<number, { kind: "photo" | "video"; url: string }[]>();
  for (const row of galleryRes.rows) {
    const id = Number(row.product_id);
    const media = galleryByProduct.get(id) ?? [];
    const kind = row.kind === "video" ? "video" : "photo";
    media.push({ kind, url: kind === "photo" ? getCatalogImageUrl(row.url) : String(row.url) });
    galleryByProduct.set(id, media);
  }

  const settingsMap: Record<string, string> = {};
  for (const r of settingsRes.rows) {
    settingsMap[String(r.key)] = String(r.value);
  }

  const star = dailyMenuPick(products, new Map(topRes.rows.map(row => [Number(row.product_id), Number(row.units)])));
  return {
    ...sundaeSuggestions(products, scoopsRes.rows),
    store: {
      name: settingsMap.store_name || "La Rosinelda",
      tagline: settingsMap.store_tagline || "Heladería · Frutería · Cafetería · Desde 1988",
      address: settingsMap.store_address || "Calle Bartolomé García 3-45 y Av. Teodoro Gómez de la Torre, Ibarra, Imbabura",
      phone: settingsMap.store_phone || "",
      facebookUrl: settingsMap.store_facebook || "",
      instagramUrl: settingsMap.store_instagram || "",
      contactEmail: settingsMap.store_contact_email || "",
      hours: settingsMap.store_hours || "Lunes a Domingo · 09:30 – 19:30",
      ivaRateBps: parseTaxRateBps(settingsMap.iva_rate_bps),
    },
    products: products.map(product => ({
      id: product.id,
      slug: product.slug,
      name: product.name,
      description: product.description,
      category: product.category,
      priceCents: product.priceCents,
      offerPercent: product.offerPercent,
      imageUrl: product.imageUrl,
      videoUrl: videoByProduct.get(product.id) ?? null,
      galleryMedia: galleryByProduct.get(product.id) ?? [],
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
          id: star.product.id,
          name: star.product.name,
          imageUrl: star.product.imageUrl,
          priceCents: star.product.priceCents,
          unitsSold: star.unitsSold,
        }
      : null,
  };
}
