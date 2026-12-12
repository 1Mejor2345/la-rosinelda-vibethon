import { saleUnitPrice } from "./money";

export interface SundaeSelection {
  flavorId: number;
  secondFlavorId?: number;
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

export const isSundaeBase = (p: { slug: string }) => ["armado-cono", "armado-copa", "armado-vaso", "armado-split"].includes(p.slug);
export const isSundaeFlavor = (p: { slug: string; category: string }) => p.category === "sabores" && p.slug.startsWith("bola-");
export function coneScoops(product: { slug: string }): 0 | 1 | 2 {
  if (product.slug === "cono-sencillo") return 1;
  if (product.slug === "cono-artesanal-doble") return 2;
  return 0;
}
export const positiveId = (id: unknown): id is number => typeof id === "number" && Number.isSafeInteger(id) && id > 0;

export function validSundae(value: unknown): value is SundaeSelection {
  if (!value || typeof value !== "object") return false;
  const s = value as Partial<SundaeSelection>;
  return positiveId(s.flavorId) &&
    (s.secondFlavorId === undefined || positiveId(s.secondFlavorId)) &&
    Array.isArray(s.extraFlavorIds) && s.extraFlavorIds.length <= 2 && s.extraFlavorIds.every(positiveId) &&
    Array.isArray(s.toppingIds) && s.toppingIds.length <= 8 && s.toppingIds.every(positiveId) &&
    new Set(s.toppingIds).size === s.toppingIds.length;
}

export function ingredientsFor(baseId: number, choice?: SundaeSelection) {
  if (!choice) return [baseId];
  const included = choice.secondFlavorId ? [choice.flavorId, choice.secondFlavorId] : [choice.flavorId];
  return [baseId, ...included, ...choice.extraFlavorIds, ...choice.toppingIds];
}

export function quoteSundae<T extends SundaeProduct>(base: T, choice: SundaeSelection, products: Map<number, T>) {
  const flavor = products.get(choice.flavorId);
  if (!flavor || !isSundaeFlavor(flavor)) return null;
  const scoops = coneScoops(base);
  if (scoops) {
    if (choice.extraFlavorIds.length || choice.toppingIds.length || (scoops === 2) !== !!choice.secondFlavorId) return null;
    const second = choice.secondFlavorId ? products.get(choice.secondFlavorId) : undefined;
    if (scoops === 2 && (!second || !isSundaeFlavor(second))) return null;
    const notes = second ? `Bola 1: ${flavor.name} · Bola 2: ${second.name}` : `Bola: ${flavor.name}`;
    return { unitPriceCents: saleUnitPrice(base), notes };
  }
  if (!isSundaeBase(base) || choice.secondFlavorId !== undefined) return null;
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
