import type { getPublicCatalogData, RecipeItemDto } from "./catalog";
import { isMenuProduct } from "./menu-products";
import { dollarsToCents, formatUsd, saleUnitPrice, withTax } from "./money";
import { coneScoops, isSundaeFlavor } from "./sundae-order";

type Catalog = Awaited<ReturnType<typeof getPublicCatalogData>>;
type Product = Catalog["products"][number];
type Line = { product: Product; quantity: number; flavor?: Product };
export type RecipeMap = ReadonlyMap<number, RecipeItemDto[]>;

const numbers = new Map(
  ["uno one", "dos two", "tres three", "cuatro four", "cinco five", "seis six", "siete seven", "ocho eight", "nueve nine", "diez ten", "once eleven", "doce twelve"]
    .flatMap((pair, i) => pair.split(" ").map(word => [word, String(i + 1)] as const)),
);

function plain(text: string) {
  return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

// Read amounts before removing punctuation so 'dos conos por $4,50' retains
// both the quantity and the cents. The limit is for the entire proposed order.
function shoppingQuery(message: string) {
  const text = plain(message).replace(/\b[a-z]+\b/g, word => numbers.get(word) ?? word);
  const price = /\b(menos de|menos que|por debajo de|under|below|less than|no mas de|hasta|maximo(?: de)?|presupuesto(?: de)?|up to|at most|no more than|budget(?: of)?)\s*(?:usd\s*|\$\s*)?(\d+(?:[.,]\d{1,2})?)\b/;
  const currency = /(?:\$\s*|\busd\s*)\d+(?:[.,]\d{1,2})?|\b\d+(?:[.,]\d{1,2})?\s*(?:\$|dolar(?:es)?\b|dollars?\b|usd\b)/;
  const implicit = /\b(tengo|tenemos|con|por|i have|we have|for)\s+(\d+(?:[.,]\d{1,2})?)\b(?!\s*(?:personas?|people|bolas?|scoops?|unidades?|conos?|cones?|copas?|sundaes?|helados?|ice creams?))/;
  const match = price.exec(text) ?? currency.exec(text) ?? implicit.exec(text);
  const limit = match ? dollarsToCents(match[2] ?? match[0]) : undefined;
  const strict = !!match && /^(menos de|menos que|por debajo de|under|below|less than)$/.test(match[1]);
  const rest = (match ? text.replace(match[0], " ") : text).replace(/[^a-z0-9+]+/g, " ").trim();
  return { rest, limit, strict };
}

const filters: [RegExp, (p: Product, words: string) => boolean][] = [
  [/\b(copas?|sundaes?)\b/, p => p.category === "copas"],
  [/\b(conos?|cones?)\b/, p => p.category === "conos"],
  [/\b(paletas?|heladitos? de palo|ice pops?|popsicles?)\b/, p => p.category === "sabores"],
  [/\b(bebidas?|drinks?)\b/, p => p.category === "bebidas"],
  [/\b(postres?|desserts?)\b/, p => p.category === "postres" || p.category === "copas"],
  [/\b(cafes?|coffees?)\b/, (p, words) => p.category === "bebidas" && /\b(cafe|espresso|coffee|latte|affogato)\b/.test(words)],
  [/\b(fruta\w*|fruits?|fruity)\b/, (_, words) => /\b(frut\w*|fruit\w*|fresas?|strawberr\w*|mora|blackberr\w*|peaches|duraznos?|banana)\b/.test(words)],
  [/\b(promocion(?:es)?|ofertas?|descuentos?|offers?|discounts?|specials?)\b/, p => p.offerPercent > 0],
];

function keywords(text: string) {
  return plain(text).split(/[^a-z]+/).filter(word => word.length >= 4)
    .map(word => word.replace(/ies$/, "y").replace(/s$/, ""));
}

function choicesFor(part: string, menu: Product[], flavors: Product[]) {
  const quantity = Number(part.match(/\b(\d+)\b(?! (?:bolas?|scoops?))/)?.[1] ?? 1);
  const groups = filters.filter(([pattern]) => pattern.test(part));
  const iceCream = /\b(helados?|ice creams?)\b/.test(part);
  const cone = /\b(conos?|cones?)\b/.test(part);
  const tokens = keywords(part);
  const flavor = flavors.find(item => tokens.includes(keywords(item.name.replace(/^porción\s+/i, ""))[0]));
  const terms = tokens.filter(word => !["casa", "house", "con", "helado", "cream", "copa", "cono", "cone", "sundae", "scoop", "fruta", "fruit", "cafe", "coffee", "natural"].includes(word));
  // Names come from the live catalog. A request for a named product must
  // never silently switch to another item just because it is cheaper.
  const names = menu.map(p => keywords(p.name));
  const named = terms.filter(word => names.some(name => name.includes(word)) &&
    !(flavor && (cone || iceCream) && keywords(flavor.name).includes(word)));
  const matches = menu.flatMap((product, i) => {
    if (!named.every(word => names[i].includes(word))) return [];
    const words = plain(product.name + " " + product.description);
    if (!groups.every(([, accepts]) => accepts(product, words))) return [];
    const scoops = coneScoops(product);
    if (iceCream && !named.length && !["copas", "conos", "sabores"].includes(product.category)) return [];
    if (flavor && !scoops && !keywords(flavor.name).some(word => keywords(words).includes(word))) return [];
    if (scoops === 1 && /\b(doble|double|2 bolas|2 scoops)\b/.test(part)) return [];
    if (scoops === 2 && /\b(simple|sencillo|single|1 bola|1 scoop)\b/.test(part)) return [];
    return [{ product, quantity, flavor: scoops ? flavor : undefined }];
  });
  return { matches, quantity, specific: !!(groups.length || named.length || iceCream || flavor) };
}

// Check servings AND shared ingredients (e.g. an affogato and a latte draw
// from the same coffee supply) against the snapshot used to quote prices.
function canPrepare(lines: Line[], flavors: Product[], recipes: RecipeMap) {
  const remaining = new Map<number, number>();
  const counts = new Map<number, number>();
  function reserve(p: Product, amount: number) {
    const units = (counts.get(p.id) ?? 0) + amount;
    if (units > p.maxProducible) return false;
    const parts = recipes.get(p.id) ?? [];
    const left = (r: RecipeItemDto) => (remaining.get(r.supplyId) ?? r.currentStock) - r.qtyRequired * amount;
    if (parts.some(r => left(r) < 0)) return false;
    for (const r of parts) remaining.set(r.supplyId, left(r));
    counts.set(p.id, units);
    return true;
  }
  let scoops = 0;
  for (const { product, quantity, flavor } of lines) {
    if (!reserve(product, quantity)) return false;
    const needed = quantity * coneScoops(product);
    if (flavor && !reserve(flavor, needed)) return false;
    if (!flavor) scoops += needed;
  }
  // When a flavor wasn't specified, at least one selection must be possible.
  for (let i = 0; i < scoops; i++) if (!flavors.some(f => reserve(f, 1))) return false;
  return true;
}

export function suggestFromMenu(question: string, data: Catalog, english: boolean, recipes: RecipeMap) {
  const { rest, limit, strict } = shoppingQuery(question);
  const t = (es: string, en: string) => english ? en : es;
  const menu = data.products.filter(isMenuProduct);
  const flavors = data.products.filter(isSundaeFlavor);
  const split = rest.split(/\b(?:y|and|plus)\b|\+/).map(part => choicesFor(part, menu, flavors)).filter(part => part.specific);
  const parts = split.length >= 2 ? split : [choicesFor(rest, menu, flavors)];
  const [first, second] = parts;
  const count = first.quantity;
  const intent = /\b(algo con|algo de|something with|recom\w*|prefiero|antojo|me gusta|me encanta|i like|i love|quiero|i want|[12] (?:bolas?|scoops?))\b/.test(rest);
  if (limit === undefined && !second && (!first.specific || !(count > 1 || intent))) return;
  if (parts.length > 2 || parts.some(p => p.quantity < 1 || p.quantity > 12)) {
    return { reply: t("Puedo calcular hasta dos productos distintos, de 1 a 12 unidades de cada uno.", "I can price up to two different items, with 1 to 12 of each."), lines: [] };
  }
  const offers = [];
  for (const a of first.matches) {
    for (const b of second?.matches ?? [undefined]) {
      const lines = b ? [a, b] : [a];
      if (!canPrepare(lines, flavors, recipes)) continue;
      const net = lines.reduce((sum, line) => sum + saleUnitPrice(line.product) * line.quantity, 0);
      const total = withTax(net, data.store.ivaRateBps);
      if (limit !== undefined && (strict ? total >= limit : total > limit)) continue;
      offers.push({ lines, total });
    }
  }
  if (!offers.length) return {
    reply: limit === undefined
      ? t("No hay suficientes existencias para esa selección. Prueba con otro producto o cantidad.", "There isn’t enough stock for that selection. Try a different item or quantity.")
      : t("No encuentro opciones disponibles dentro de ese presupuesto. Prueba con otro importe o una cantidad menor.", "Nothing available fits that budget. Try another amount or a smaller quantity."),
    lines: [],
  };
  const best = offers.sort((a, b) => a.total - b.total);
  if (second) return {
    combined: true,
    reply: t("Esta combinación cuesta ", "This combination costs ") + formatUsd(best[0].total) + t(" en total, con IVA.", " in total, including VAT."),
    lines: best[0].lines,
  };
  const budget = limit === undefined ? ""
    : (strict ? t(" por menos de ", " for under ") : t(" por un máximo de ", " for up to ")) + formatUsd(limit);
  const detail = count > 1
    ? t(" El precio es el total por " + count + " unidades.", " Each price is the total for " + count + " items.")
    : "";
  // Offer different types of treats across the budget, keeping the cheapest one.
  const lines = best.map(option => option.lines[0]);
  if (limit !== undefined && lines.length > 3) {
    const categories = new Set([lines[0].product.category]);
    const options = lines.slice(1).reverse().filter(({ product }) => {
      if (categories.has(product.category)) return false;
      categories.add(product.category);
      return true;
    });
    lines.splice(1, 0, ...options.slice(0, 2));
  }
  return { reply: t("Opciones disponibles", "Available options") + budget + "." + detail, lines: [...new Set(lines)].slice(0, 3) };
}
