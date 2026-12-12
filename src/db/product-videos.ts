import type { Client } from "@libsql/client";
import clips from "./product-clips.json";

export async function seedProductVideos(db: Client) {
  return db.batch(Object.entries(clips).map(([slug, url]) => ({
    sql: `INSERT INTO product_videos (product_id, url)
          SELECT id, ? FROM products WHERE slug = ?
          ON CONFLICT(product_id) DO NOTHING`,
    args: [url, slug],
  })), "write");
}
