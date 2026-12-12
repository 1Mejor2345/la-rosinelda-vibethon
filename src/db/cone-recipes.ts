import type { Client, InStatement } from "@libsql/client";
import photos from "./blob-urls.json";

function replaceStarterPhoto(slug: string, before: string, after: string, oldPaths: string[] = []): InStatement {
  const assets: Record<string, string> = photos;
  const local = "/images/products/";
  const photo = assets[after] ?? local + after;
  const recognized = [local + after, local + before, assets[before], ...oldPaths];
  return { sql: `UPDATE products SET image_url = ?, updated_at = CURRENT_TIMESTAMP WHERE slug = ?
      AND image_url != ? AND image_url IN (${recognized.map(() => "?").join(", ")})`,
    args: [photo, slug, photo, ...recognized] };
}

// Fixed-price cones now get their ice cream from the customer's selected scoops.
// Only upgrade an untouched starter recipe; a recipe edited by staff is their own.
export async function migrateConeRecipes(db: Client) {
  const marker = "migration_cone_flavors_v1";
  return db.batch([
    {
      sql: `WITH starter_cones AS MATERIALIZED (
        SELECT p.id FROM products p
        JOIN product_recipes r ON r.product_id = p.id JOIN supplies s ON s.id = r.supply_id
        WHERE p.slug IN ('cono-sencillo', 'cono-artesanal-doble') AND NOT EXISTS (SELECT 1 FROM settings WHERE key = ?)
        GROUP BY p.id, p.slug
        HAVING COUNT(*) = CASE p.slug WHEN 'cono-sencillo' THEN 2 ELSE 3 END
        AND SUM(CASE WHEN (s.code = 'CONO-ART' AND r.qty_required = 1)
           OR (s.code = 'BASE-CREMA' AND r.qty_required = CASE p.slug WHEN 'cono-sencillo' THEN 75 ELSE 130 END)
           OR (p.slug = 'cono-artesanal-doble' AND s.code = 'PULPA-MORA' AND r.qty_required = 40)
           THEN 1 ELSE 0 END) = COUNT(*)
      )
      DELETE FROM product_recipes WHERE product_id IN (SELECT id FROM starter_cones)
        AND supply_id IN (SELECT id FROM supplies WHERE code IN ('BASE-CREMA', 'PULPA-MORA'))`,
      args: [marker],
    },
    { sql: "INSERT OR IGNORE INTO settings (key, value, updated_at) VALUES (?, '1', CURRENT_TIMESTAMP)", args: [marker] },
    replaceStarterPhoto("cono-sencillo", "cono_artesanal.webp", "cono-sencillo.webp"),
    replaceStarterPhoto("mocaccino", "mocaccino.webp", "mocaccino-carta.webp", ["/escenas/editorial/posters/mocaccino.webp"]),
  ], "write");
}
