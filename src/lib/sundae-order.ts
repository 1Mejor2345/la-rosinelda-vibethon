import { saleUnitPrice } from "./money";

export interface SundaeSelection {
  flavorId: number;
  extraFlavorIds: number[];
  toppingIds: number[];
}

export interface SundaeProduct {
  id: number;
  name: string;
  slug: string;
  category: string;
  priceCents: number;
  offerPercent: number;
}

export const isSundaeBase = (p: { slug: string }) => ["armado-cono", "armado-copa"].includes(p.slug);
export const isSundaeFlavor = (p: { slug: string; category: string }) => p.category === "sabores" && p.slug.startsWith("bola-");
export const positiveId = (id: unknown): id is number => typeof id === "number" && Number.isSafeInteger(id) && id > 0;

export function validSundae(value: unknown): value is SundaeSelection {
  if (!value || typeof value !== "object") return false;
  const s = value as Partial<SundaeSelection>;
  return positiveId(s.flavorId) &&
    Array.isArray(s.extraFlavorIds) && s.extraFlavorIds.length <= 2 && s.extraFlavorIds.every(positiveId) &&
    Array.isArray(s.toppingIds) && s.toppingIds.length <= 8 && s.toppingIds.every(positiveId) &&
    new Set(s.toppingIds).size === s.toppingIds.length;
}

export function ingredientsFor(baseId: number, choice?: SundaeSelection) {
  return choice ? [baseId, choice.flavorId, ...choice.extraFlavorIds, ...choice.toppingIds] : [baseId];
}

export function quoteSundae<T extends SundaeProduct>(base: T, choice: SundaeSelection, products: Map<number, T>) {
  const flavor = products.get(choice.flavorId);
  if (!isSundaeBase(base) || !flavor || !isSundaeFlavor(flavor)) return null;
  const extras: T[] = [];
  const toppings: T[] = [];
  for (const id of choice.extraFlavorIds) {
    const p = products.get(id);
    if (!p || !isSundaeFlavor(p)) return null;
    extras.push(p);
  }
  for (const id of choice.toppingIds) {
    const p = products.get(id);
    if (!p || p.category !== "toppings") return null;
    toppings.push(p);
  }
  const notes = [`Incluida: ${flavor.name}`];
  if (extras.length) notes.push(`Extras: ${extras.map(p => p.name).join(", ")}`);
  if (toppings.length) notes.push(`Toppings: ${toppings.map(p => p.name).join(", ")}`);
  return {
    unitPriceCents: [base, ...extras, ...toppings].reduce((sum, p) => sum + saleUnitPrice(p), 0),
    notes: notes.join(" · "),
  };
}
