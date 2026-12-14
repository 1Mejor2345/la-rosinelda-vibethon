import type { Row } from "@libsql/client";
import type { ProductDto } from "./catalog";
import { coneScoops, isSundaeBase, isSundaeFlavor } from "./sundae-order";
import { sundaePresets } from "./sundae-presets";

type Product = Pick<ProductDto, "id" | "slug" | "name" | "category" | "active" | "featured" | "maxProducible" | "recipes">;

// endIso is tomorrow at midnight in Ibarra (UTC−5 year-round).
export function weeklyScoopsQuery(endIso: string) {
  const startIso = new Date(Date.parse(endIso) - 7 * 86_400_000).toISOString();
  return {
    sql: `SELECT si.product_id, p.slug, si.notes, SUM(si.quantity) AS units
      FROM sales s JOIN sale_items si ON si.sale_id = s.id
      JOIN products p ON p.id = si.product_id
      WHERE s.status = 'completed' AND s.created_at >= ? AND s.created_at < ?
        AND s.id IN (SELECT sale_id FROM payments WHERE status = 'approved' AND created_at >= ?)
        AND (p.slug GLOB 'bola-*' OR p.slug GLOB 'armado-*' OR p.slug GLOB 'cono-*')
      GROUP BY si.product_id, si.notes`,
    args: [startIso, endIso, startIso],
  };
}

// Only custom bases and the two menu cones have notes generated exclusively
// by quoteSundae. Never interpret customer notes on ordinary products.
function soldScoops(flavors: Product[], rows: Row[]) {
  const counts = new Map<number, number>();
  const byName = new Map<string, number | null>();
  for (const flavor of flavors) {
    byName.set(flavor.name, byName.has(flavor.name) ? null : flavor.id);
  }
  for (const row of rows) {
    const product = { slug: String(row.slug) };
    const notes = String(row.notes);
    const add = (id: number | null | undefined) => {
      if (id) counts.set(id, (counts.get(id) ?? 0) + Number(row.units));
    };
    if (isSundaeBase(product)) {
      const [included, extras] = notes.split(" · ");
      if (!included.startsWith("Incluida: ")) continue;
      add(byName.get(included.slice("Incluida: ".length)));
      if (extras?.startsWith("Extras: ")) {
        for (const name of extras.slice("Extras: ".length).split(", ")) add(byName.get(name));
      }
    } else if (coneScoops(product) === 2) {
      const match = /^Bola 1: (.+) · Bola 2: (.+)$/.exec(notes);
      if (match) {
        add(byName.get(match[1]));
        add(byName.get(match[2]));
      }
    } else if (coneScoops(product) === 1 && notes.startsWith("Bola: ")) {
      add(byName.get(notes.slice("Bola: ".length)));
    } else if (product.slug.startsWith("bola-")) {
      add(Number(row.product_id));
    }
  }
  return counts;
}

// A base, scoops and toppings can each be in stock but compete for the same
// ingredient. Reserve the whole serving before recommending it.
function inStock(parts: Product[]) {
  const required = new Map<number, number>();
  for (const p of parts) {
    for (const { supplyId, qtyRequired, currentStock } of p.recipes) {
      const qty = (required.get(supplyId) ?? 0) + qtyRequired;
      if (qty > currentStock) return false;
      required.set(supplyId, qty);
    }
  }
  return true;
}

export function sundaeSuggestions(products: Product[], rows: Row[]) {
  const available = products.filter(p => p.active && p.maxProducible > 0);
  const bases = available.filter(isSundaeBase).sort((a, b) => a.id - b.id);
  const flavors = available.filter(isSundaeFlavor);
  const units = soldScoops(products.filter(isSundaeFlavor), rows);
  flavors.sort((a, b) => {
    const sold = units.get(a.id) ?? 0;
    return (units.get(b.id) ?? 0) - sold || (!sold && Number(b.featured) - Number(a.featured)) || a.id - b.id;
  });
  let flavorOfTheWeek = null;
  for (const flavor of flavors) {
    const base = bases.find(p => inStock([p, flavor]));
    if (base) {
      flavorOfTheWeek = { id: flavor.id, baseId: base.id, unitsSold: units.get(flavor.id) ?? 0 };
      break;
    }
  }
  const availablePresetIds: string[] = [];
  const bySlug = new Map(available.map(p => [p.slug, p]));
  for (const preset of sundaePresets) {
    const base = bySlug.get(preset.base);
    const scoops = preset.flavors.map(slug => bySlug.get(slug));
    const toppings = preset.toppings.map(slug => bySlug.get(slug));
    if (base && isSundaeBase(base) &&
        scoops.every((p): p is Product => !!p && isSundaeFlavor(p)) &&
        toppings.every((p): p is Product => p?.category === "toppings") &&
        inStock([base, ...scoops, ...toppings])) {
      availablePresetIds.push(preset.id);
    }
  }
  return { flavorOfTheWeek, availablePresetIds };
}
