import { isSundaeBase, isSundaeFlavor } from "./sundae-order";

type CategoryProduct = { slug: string; category: string };

export function isMenuProduct(product: CategoryProduct) {
  return !isSundaeBase(product) && !isSundaeFlavor(product) && product.category !== "toppings";
}

export function builderVessel(category: string, products: (CategoryProduct & { maxProducible: number })[]): "copa" | "cono" | null {
  const vessel = category === "copas" ? "copa" : category === "conos" ? "cono" : null;
  if (!vessel || !products.some(p => p.slug === "armado-" + vessel && p.maxProducible > 0)) return null;
  return products.some(p => isSundaeFlavor(p) && p.maxProducible > 0) ? vessel : null;
}
