export function formatUsd(cents: number): string {
  const safe = Number.isFinite(cents) ? Math.round(cents) : 0;
  const sign = safe < 0 ? "-" : "";
  const abs = Math.abs(safe);
  const dollars = Math.floor(abs / 100);
  const remainder = abs % 100;
  return `${sign}$${dollars}.${String(remainder).padStart(2, "0")}`;
}

export function dollarsToCents(input: string | number): number {
  if (typeof input === "number") {
    if (!Number.isFinite(input) || input < 0) return 0;
    return Math.round(input * 100);
  }
  const normalized = input.replace(",", ".").replace(/[^0-9.]/g, "");
  const num = Number.parseFloat(normalized);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.round(num * 100);
}

export interface OrderLineInput {
  unitPriceCents: number;
  quantity: number;
}

export function saleUnitPrice({ priceCents, offerPercent = 0 }: { priceCents: number; offerPercent?: number }): number {
  return Math.round((priceCents * (100 - offerPercent)) / 100);
}

export type DiscountType = "none" | "percent" | "fixed";

export interface OrderTotals {
  subtotalCents: number;
  discountCents: number;
  taxableCents: number;
  taxCents: number;
  totalCents: number;
}

/**
 * Calcula subtotal, descuento, IVA (en basis points, ej. 1500 = 15.00 %)
 * y total operando exclusivamente con enteros de centavos.
 */
export function computeOrderTotals({
  lines,
  discountType = "none",
  discountValue = 0,
  taxRateBps = 1500,
}: {
  lines: OrderLineInput[];
  discountType?: DiscountType;
  discountValue?: number;
  taxRateBps?: number;
}): OrderTotals {
  const subtotalCents = lines.reduce((acc, line) => {
    const qty = Math.max(0, Math.trunc(line.quantity));
    const unit = Math.max(0, Math.trunc(line.unitPriceCents));
    return acc + unit * qty;
  }, 0);

  let discountCents = 0;
  if (discountType === "percent") {
    const pct = Math.min(100, Math.max(0, Number(discountValue) || 0));
    discountCents = Math.round((subtotalCents * pct) / 100);
  } else if (discountType === "fixed") {
    discountCents = Math.min(subtotalCents, Math.max(0, Math.round(Number(discountValue) || 0)));
  }

  const taxableCents = Math.max(0, subtotalCents - discountCents);
  const safeRateBps = Math.min(3000, Math.max(0, Math.round(taxRateBps)));
  const taxCents = Math.round((taxableCents * safeRateBps) / 10000);
  const totalCents = taxableCents + taxCents;

  return {
    subtotalCents,
    discountCents,
    taxableCents,
    taxCents,
    totalCents,
  };
}
