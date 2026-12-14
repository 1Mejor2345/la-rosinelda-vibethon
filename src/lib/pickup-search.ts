import { dollarsToCents, salePriceWithTax } from "./money";

type MenuItem = {
  name: string;
  description: string;
  priceCents: number;
  offerPercent: number;
};

function plain(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
}

// Build the query once per edit. Price comparisons use the same discounted,
// tax-inclusive cents shown on each card.
export function pickupSearch(query: string, taxRateBps: number) {
  const text = plain(query).trim().replace(/\s+/g, " ");
  const price = /\b(hasta|menos de|under|less than|up to)\s*\$?\s*(\d+(?:[.,]\d{1,2})?)\b|(?:\$\s*|^)(\d+(?:[.,]\d{1,2})?)(?!\s*%)(?=\s|$)/.exec(text);
  const limit = price && dollarsToCents(price[2] ?? price[3]);
  const strict = price && /^(menos de|under|less than)$/.test(price[1]);
  const words = (price ? text.replace(price[0], "") : text).split(/[^a-z0-9]+/)
    .filter(word => word && !/^(de|la|con|y|el|en|por|and|with|the|of|for|usd|dolares|dollars)$/.test(word));
  return (product: MenuItem, category: string) => {
    if (limit !== null) {
      const amount = salePriceWithTax(product, taxRateBps);
      if (strict ? amount >= limit : amount > limit) return false;
    }
    let terms = plain(category + " " + product.name + " " + product.description);
    if (/\b(affogato|latte|espresso|cafe|coffee)\b/.test(terms)) terms += " cafe coffee";
    if (product.offerPercent > 0) terms += " ofertas promocion promociones descuentos offers specials discounts";
    return words.every(word => terms.includes(word));
  };
}
