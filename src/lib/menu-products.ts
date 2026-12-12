import { coneScoops, isSundaeBase, isSundaeFlavor } from "./sundae-order";

type CategoryProduct = { slug: string; category: string };

export function isMenuProduct(product: CategoryProduct) {
  return !isSundaeBase(product) && !isSundaeFlavor(product) && product.category !== "toppings";
}

// The public menu and Rosi should only recommend a dish the customer can order.
export function dailyMenuPick<T extends CategoryProduct & { id: number; featured: boolean; maxProducible: number }>(
  products: T[], unitsByProduct: ReadonlyMap<number, number>,
) {
  const scoops = products.reduce((sum, p) => sum + (isSundaeFlavor(p) ? p.maxProducible : 0), 0);
  const available = products.filter(p => isMenuProduct(p) && p.maxProducible > 0 && coneScoops(p) <= scoops);
  let pick = available.find(p => p.featured) ?? available[0];
  let unitsSold = 0;
  for (const product of available) {
    const units = unitsByProduct.get(product.id) ?? 0;
    if (units > unitsSold || (units > 0 && units === unitsSold && product.id < pick.id)) {
      pick = product;
      unitsSold = units;
    }
  }
  return pick ? { product: pick, unitsSold } : null;
}

export function builderVessel(category: string, products: (CategoryProduct & { maxProducible: number })[]): "copa" | "cono" | null {
  const vessel = category === "copas" ? "copa" : category === "conos" ? "cono" : null;
  if (!vessel || !products.some(p => p.slug === "armado-" + vessel && p.maxProducible > 0)) return null;
  return products.some(p => isSundaeFlavor(p) && p.maxProducible > 0) ? vessel : null;
}
