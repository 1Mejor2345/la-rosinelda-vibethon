import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { cardCode, newCardCode } from "../src/lib/loyalty";
import { saleUnitPrice, withTax } from "../src/lib/money";
import type { PosCatalog } from "../src/lib/catalog";

test("la tarjeta admite grupos de cuatro y detecta un carácter mal copiado en caja", () => {
  const code = newCardCode();
  expect(cardCode(code.match(/.{4}/g)!.join(" ").toLowerCase())).toBe(code);
  for (let i = 0; i < code.length; i++) {
    expect(cardCode(code.slice(0, i) + (code[i] === "B" ? "A" : "B") + code.slice(i + 1))).toBeNull();
  }
});

test("Huellitas vincula compras de la web y caja, no duplica reintentos ni canjes y revierte anulaciones", async ({ request }) => {
  await expect(await request.post("/api/auth/login", { data: { email: "admin@rosinelda.ec", password: "Admin123!" } })).toBeOK();
  const code = newCardCode();
  const balance = async () => {
    const result = await request.post("/api/loyalty", { data: { code } });
    await expect(result).toBeOK();
    expect(result.headers()["cache-control"]).toContain("no-store");
    return (await result.json()).balance;
  };
  const { products, taxRateBps }: PosCatalog = await (await request.get("/api/products?activeOnly=1")).json();
  const cone = products.find(p => p.slug === "cono-sencillo")!;
  const flavor = products.find(p => p.slug === "bola-vainilla")!;
  const items = [{ productId: cone.id, quantity: 1, expectedUnitPriceCents: saleUnitPrice(cone),
    sundae: { flavorId: flavor.id, extraFlavorIds: [], toppingIds: [] } }];
  const pickup = (testCard: string, key = randomUUID()) => request.post("/api/pickup", {
    headers: { "Idempotency-Key": key }, data: { items, customerName: "Nube", expectedTaxRateBps: taxRateBps,
      expectedTotalCents: withTax(saleUnitPrice(cone), taxRateBps), loyalty: { code, redeem: false }, payment: { method: "card", testCard } },
  });
  expect((await pickup("0002")).status()).toBe(402);
  expect(await balance()).toBe(0);
  const key = randomUUID();
  const receipt = await pickup("4242", key);
  await expect(receipt).toBeOK();
  expect(await receipt.text()).not.toContain(code);
  expect(await (await pickup("4242", key)).json()).toEqual(await receipt.json());
  expect(await balance()).toBe(1);

  const name = "Huellas " + randomUUID().slice(0, 8);
  const supply = await request.post("/api/inventory", { data: { action: "create", name, unit: "u", qty: 9 } });
  await expect(supply).toBeOK();
  const product = await request.post("/api/products", { data: { name, category: "toppings", priceCents: 50,
    recipes: [{ supplyId: (await supply.json()).id, qtyRequired: 1 }] } });
  await expect(product).toBeOK();
  const productId = (await product.json()).product.id;
  const sale = (redeem: boolean) => request.post("/api/sales", { headers: { "Idempotency-Key": randomUUID() },
    data: { items: redeem ? items : [{ productId, quantity: 1 }], loyalty: { code, redeem },
      expectedTotalCents: redeem ? 0 : withTax(50, taxRateBps), payment: { method: "cash", receivedCents: redeem ? 0 : 100 } } });
  expect((await sale(true)).status()).toBe(409);
  let paidInvoice = 0;
  for (let i = 2; i <= 10; i++) {
    const response = await sale(false);
    await expect(response).toBeOK();
    const result = await response.json();
    expect(result.loyalty.balance).toBe(i);
    paidInvoice = result.invoice.id;
  }
  const race = await Promise.all([sale(true), sale(true)]);
  expect(race.map(r => r.status()).sort()).toEqual([201, 409]);
  expect(await race.find(r => r.status() === 409)!.json()).toMatchObject({ code: "reward_changed" });
  const prize = await race.find(r => r.status() === 201)!.json();
  expect(prize.loyalty).toEqual({ earned: 0, spent: 10, balance: 0, rewardCents: saleUnitPrice(cone) });
  expect(prize.invoice.totalCents).toBe(0);
  expect(await balance()).toBe(0);
  const cancel = (id: number) => request.post("/api/invoices/" + id + "/void", { data: { reason: "Prueba de devolución de huellas" } });
  await expect(await cancel(prize.invoice.id)).toBeOK();
  expect(await balance()).toBe(10);
  await expect(await cancel(paidInvoice)).toBeOK();
  expect(await balance()).toBe(9);
});

test("el cliente crea su tarjeta en móvil y recupera el saldo en inglés", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/carta#pedido");
  await page.getByText("Huellitas de Rosi", { exact: true }).click();
  await page.getByRole("button", { name: "Crear mi tarjeta gratis" }).click();
  await expect(page.getByText("0 de 10 huellas")).toBeVisible();
  await page.getByRole("button", { name: "Mostrar código para caja" }).click();
  await expect(page.locator("#pedido code")).toHaveText(/^([A-Z2-9]{4} ){3}[A-Z2-9]{4}$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.getByText("Huellitas de Rosi", { exact: true }).click();
  await page.getByRole("button", { name: "Añadir Copa Rosinelda", exact: true }).click();
  await page.getByRole("button", { name: "Confirmar pedido de prueba" }).click();
  await expect(page.getByRole("heading", { name: "Pedido de prueba confirmado" })).toBeVisible();
  await expect(page.locator("#pedido summary")).toContainText("1/10");
  await page.goto("/en/menu#pedido");
  await page.getByText("Rosi’s Paw Prints", { exact: true }).click();
  await expect(page.getByText("1 of 10 paw prints")).toBeVisible();
  await expect(page.locator("#pedido code")).toHaveCount(0);
});
