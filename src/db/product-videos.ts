import type { Client } from "@libsql/client";
import clips from "./product-clips.json";
import photos from "./blob-urls.json";

export async function seedProductVideos(db: Client) {
  return db.batch(Object.entries(clips).map(([slug, url]) => ({
    sql: `INSERT INTO product_videos (product_id, url)
          SELECT id, ? FROM products WHERE slug = ?
          ON CONFLICT(product_id) DO NOTHING`,
    args: [url, slug],
  })), "write");
}

export async function seedGalleryPhotos(db: Client) {
  const slugs = ["copa-tropical", "banana-split", "heladito-de-palo"] as const;
  return db.batch(slugs.map(slug => ({
    sql: `INSERT INTO product_gallery_media (product_id, position, kind, url)
          SELECT id, 1, 'photo', ? FROM products WHERE slug = ?
          ON CONFLICT DO NOTHING`,
    args: [photos[`${slug}-detalle.webp`], slug],
  })), "write");
}
