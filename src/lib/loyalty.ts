import { saleUnitPrice } from "./money";

export const stampsPerTreat = 10;
export type LoyaltyChoice = { code: string; redeem: boolean };
const digits = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

// An odd weight is invertible modulo 32, so one mistyped character at
// the till can never silently credit a different card.
function checkDigit(id: string) {
  let sum = 0;
  for (let i = 0; i < id.length; i++) sum += (2 * i + 1) * digits.indexOf(id[i]);
  return digits[sum % digits.length];
}

export function newCardCode() {
  const id = Array.from(crypto.getRandomValues(new Uint8Array(15)), n => digits[n % digits.length]).join("");
  return id + checkDigit(id);
}

export function cardCode(value: unknown) {
  if (typeof value !== "string" || value.length > 32) return null;
  const key = value.toUpperCase().replace(/[\s-]/g, "");
  return /^[A-HJ-NP-Z2-9]{16}$/.test(key) && key[15] === checkDigit(key.slice(0, 15)) ? key : null;
}

export function validLoyalty(input: unknown): input is LoyaltyChoice {
  if (!input || typeof input !== "object" || !("code" in input) || !("redeem" in input)) return false;
  return typeof input.redeem === "boolean" && !!cardCode(input.code) && input.code === cardCode(input.code);
}

// One base, even if the basket contains multiple units. Extras remain billable.
export function rewardAmount(products: Array<{ slug: string; priceCents: number; offerPercent?: number } | undefined>) {
  return products.reduce((best, item) => {
    if (!item || !["cono-sencillo", "armado-cono", "armado-vaso"].includes(item.slug)) return best;
    return Math.max(best, saleUnitPrice(item));
  }, 0);
}
