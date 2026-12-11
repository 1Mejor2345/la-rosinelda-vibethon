import blobUrls from "@/db/blob-urls.json";

const bundledPhotos = new Map(Object.entries(blobUrls).map(([file, url]) => [url, `/images/products/${file}`]));

export function getCatalogImageUrl(value: unknown): string {
  const url = String(value || "/images/products/copa_rosinelda.webp");
  const databaseUrl = process.env.TURSO_DATABASE_URL?.trim();
  if (!databaseUrl || databaseUrl.startsWith("file:")) return bundledPhotos.get(url) ?? url;
  return url;
}
