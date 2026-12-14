import { ensureDb } from "@/db/client";
import type { getPublicCatalogData } from "./catalog";

type Catalog = Awaited<ReturnType<typeof getPublicCatalogData>>;

export async function englishCatalog(data: Catalog): Promise<Catalog> {
  const db = await ensureDb();
  const result = await db.execute("SELECT source_text, english_text FROM menu_english");
  const translations = new Map(result.rows.map(row => [String(row.source_text), String(row.english_text)]));
  // New menu copy stays visible while its English translation is being prepared.
  const translate = (value: string) => translations.get(value) ?? value;
  return {
    flavorOfTheWeek: data.flavorOfTheWeek,
    availablePresetIds: data.availablePresetIds,
    store: { ...data.store, hours: translate(data.store.hours), tagline: translate(data.store.tagline) },
    products: data.products.map(p => ({ ...p, name: translate(p.name), description: translate(p.description) })),
    promotions: data.promotions.map(p => ({
      ...p, title: translate(p.title), subtitle: translate(p.subtitle), badge: translate(p.badge),
      productName: p.productName && translate(p.productName),
    })),
    iceCreamOfTheDay: data.iceCreamOfTheDay && { ...data.iceCreamOfTheDay, name: translate(data.iceCreamOfTheDay.name) },
  };
}
