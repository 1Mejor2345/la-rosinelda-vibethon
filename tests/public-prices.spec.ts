import { expect, test } from "@playwright/test";
import { computeOrderTotals, salePriceWithTax, saleUnitPrice, taxIncludedLines, withTax } from "../src/lib/money";

test("la oferta se redondea antes de aplicar el IVA configurado", () => {
  const waffle = { priceCents: 480, offerPercent: 15 };
  expect(salePriceWithTax(waffle, 1500)).toBe(469);
  expect(salePriceWithTax(waffle, 0)).toBe(408);
  expect(salePriceWithTax(waffle, 1200)).toBe(457);
  const fractional = { priceCents: 175, offerPercent: 10 };
  expect(saleUnitPrice(fractional)).toBe(158);
  expect(salePriceWithTax(fractional, 1500)).toBe(182);
});

test("el desglose con IVA conserva cada centavo al sumar varias unidades", () => {
  expect(taxIncludedLines([175, 0, 150, 150], 1500)).toEqual([201, 0, 173, 172]);
  for (const taxRateBps of [0, 825, 1200, 1500, 3000]) {
    const lines = [
      { unitPriceCents: 175, quantity: 1 },
      { unitPriceCents: 150, quantity: 2 },
      { unitPriceCents: 220, quantity: 3 },
      { unitPriceCents: 325, quantity: 2 },
    ];
    const receipt = computeOrderTotals({ lines, taxRateBps });
    const amounts = taxIncludedLines(lines.map(line => line.unitPriceCents * line.quantity), taxRateBps);
    expect(amounts.reduce((sum, cents) => sum + cents, 0)).toBe(receipt.totalCents);
    expect(withTax(receipt.subtotalCents, taxRateBps)).toBe(receipt.totalCents);
  }
});
