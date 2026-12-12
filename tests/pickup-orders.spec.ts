import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { saleUnitPrice } from "../src/lib/money";
import type { PosCatalog } from "../src/lib/catalog";
import type { KitchenOrder } from "../src/lib/kitchen";

test("recogida valida ingredientes, cobra una vez y llega a cocina con sus sabores", async ({ request: guest, playwright, baseURL }) => {
  const admin = await playwright.request.newContext({ baseURL });
  try {
    await expect(await admin.post("/api/auth/login", { data: { email: "admin@rosinelda.ec", password: "Admin123!" } })).toBeOK();
    const name = "Recogida " + randomUUID().slice(0, 8);
    const supply = await admin.post("/api/inventory", { data: { action: "create", name, unit: "u", qty: 2 } });
    await expect(supply).toBeOK();
    const { id: supplyId } = await supply.json();
    const toppingResponse = await admin.post("/api/products", {
      data: { name, category: "toppings", priceCents: 50, recipes: [{ supplyId, qtyRequired: 1 }] },
    });
    await expect(toppingResponse).toBeOK();
    const { product: topping } = await toppingResponse.json();
    const snapshot: PosCatalog = await (await admin.get("/api/products?activeOnly=1")).json();
    const base = snapshot.products.find(p => p.slug === "armado-cono")!;
    const flavor = snapshot.products.find(p => p.slug === "bola-vainilla")!;
    const cone = snapshot.products.find(p => p.slug === "cono-artesanal-doble")!;
    const comboPrice = saleUnitPrice(base) + saleUnitPrice(flavor) + saleUnitPrice(topping);
    const items = [
      { productId: base.id, quantity: 2, expectedUnitPriceCents: comboPrice, sundae: {
        flavorId: flavor.id, extraFlavorIds: [flavor.id], toppingIds: [topping.id],
      } },
      { productId: cone.id, quantity: 1, expectedUnitPriceCents: saleUnitPrice(cone), sundae: {
        flavorId: flavor.id, secondFlavorId: flavor.id, extraFlavorIds: [], toppingIds: [],
      } },
    ];
    const subtotal = comboPrice * 2 + saleUnitPrice(cone);
    const withTax = (amount: number) => amount + Math.round(amount * snapshot.taxRateBps / 10_000);
    const body = { customerName: "Chispa17", items, payment: { method: "transfer", reference: "DEMO-AB10CD23" }, expectedTaxRateBps: snapshot.taxRateBps, expectedTotalCents: withTax(subtotal) };
    const send = (data: unknown, key = randomUUID()) => guest.post("/api/pickup", { data, headers: { "Idempotency-Key": key } });
    const invoicesForCustomer = async () => (await (await admin.get("/api/invoices", { params: { q: body.customerName } })).json()).invoices;
    const invoiceCount = (await invoicesForCustomer()).length;
    for (const customerName of [name, "", "Ana Pérez", "sorbete@example.com", "https://example.com", "0990000000", "Mora123", "x".repeat(25)]) {
      expect((await send({ ...body, customerName })).status()).toBe(400);
    }
    expect((await send({ ...body, payment: { method: "transfer", reference: "AB10CD23" } })).status()).toBe(400);
    const invalidBase = await send({ ...body, items: [{ productId: base.id, quantity: 1, expectedUnitPriceCents: saleUnitPrice(base) }] });
    expect(invalidBase.status()).toBe(400);
    for (const invalid of [
      { productId: cone.id },
      { productId: topping.id },
      { productId: flavor.id },
      { productId: cone.id, sundae: { flavorId: flavor.id, extraFlavorIds: [], toppingIds: [] } },
      { productId: cone.id, sundae: { flavorId: flavor.id, secondFlavorId: topping.id, extraFlavorIds: [], toppingIds: [] } },
    ]) {
      expect((await send({ ...body, items: [{ ...invalid, quantity: 1, expectedUnitPriceCents: 0 }] })).status()).toBe(400);
    }
    const stale = await send({ ...body, items: items.map((line, i) => ({ ...line, expectedUnitPriceCents: line.expectedUnitPriceCents + (i ? 2 : -1) })) });
    expect(stale.status()).toBe(409);
    expect(await stale.json()).toMatchObject({ code: "price_changed" });
    const scarce = await send({
      ...body, items: [{ ...items[0], quantity: 3 }, items[1]],
      expectedTotalCents: withTax(subtotal + comboPrice),
    });
    expect(scarce.status()).toBe(409);
    expect(Object.keys(await scarce.json()).sort()).toEqual(["code", "error"]);
    const declinedKey = randomUUID();
    const declinedBody = { ...body, payment: { method: "card", testCard: "0002" } };
    const rejectedPickups = async () => {
      const { payments } = await (await admin.get("/api/sales")).json();
      return payments.filter((p: { cashierName: string; status: string }) => p.cashierName === "Pedidos para recoger" && p.status === "rejected").length;
    };
    const rejectionsBefore = await rejectedPickups();
    for (let retry = 0; retry < 2; retry++) {
      const declined = await send(declinedBody, declinedKey);
      expect(declined.status()).toBe(402);
      expect(await declined.json()).toMatchObject({ code: "payment_rejected" });
    }
    expect(await rejectedPickups()).toBe(rejectionsBefore + 1);
    expect(await invoicesForCustomer()).toHaveLength(invoiceCount);
    const before = await (await admin.get("/api/inventory")).json();
    const key = randomUUID();
    const pair = await Promise.all([send(body, key), send(body, key)]);
    for (const r of pair) expect(r.status()).toBe(201);
    const receipt = await pair[0].json();
    expect(await pair[1].json()).toEqual(receipt);
    expect(Object.keys(receipt).sort()).toEqual(["invoiceNumber", "ok", "pickupCode", "subtotalCents", "taxCents", "totalCents", "trackingToken"]);
    expect(receipt.trackingToken).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(receipt).toMatchObject({ ok: true, totalCents: withTax(subtotal), subtotalCents: subtotal, pickupCode: expect.stringMatching(/^R-[\dA-F]+$/) });
    expect((await send({ ...body, customerName: "Fresa" }, key)).status()).toBe(409);
    const invoices = await invoicesForCustomer();
    expect(invoices).toHaveLength(invoiceCount + 1);
    const invoice = invoices[0];
    expect(invoice).toMatchObject({ invoiceNumber: receipt.invoiceNumber, cashierName: "Pedidos para recoger", totalCents: withTax(subtotal) });
    const { orders } = await (await admin.get("/api/kitchen")).json();
    expect(orders.find((o: KitchenOrder) => o.pickupCode === receipt.pickupCode)).toMatchObject({
      customerName: body.customerName, kitchenStatus: "preparing", items: [
        { name: base.name, quantity: 2, notes: `Incluida: ${flavor.name} · Extras: ${flavor.name} · Toppings: ${topping.name}` },
        { name: cone.name, quantity: 1, notes: `Bola 1: ${flavor.name} · Bola 2: ${flavor.name}` },
      ],
    });
    const required = new Map<number, number>();
    expect(cone.recipes.map(r => r.supplyName)).toEqual(["Cono barquillo crocante"]);
    for (const [p, units] of [[base, 2], [flavor, 6], [topping, 2], [cone, 1]] as const) {
      for (const ingredient of p.recipes) {
        required.set(ingredient.supplyId, (required.get(ingredient.supplyId) ?? 0) + ingredient.qtyRequired * units);
      }
    }
    const stock = (inventory: { supplies: { id: number; currentStock: number }[] }, id: number) => inventory.supplies.find(s => s.id === id)!.currentStock;
    const after = await (await admin.get("/api/inventory")).json();
    for (const [id, used] of required) expect(stock(after, id)).toBeCloseTo(stock(before, id) - used, 3);
    await expect(await admin.post(`/api/invoices/${invoice.id}/void`, { data: { reason: "Fin de la prueba de recogida" } })).toBeOK();
    const restored = await (await admin.get("/api/inventory")).json();
    for (const id of required.keys()) expect(stock(restored, id)).toBeCloseTo(stock(before, id), 3);
    await expect(await admin.patch(`/api/products/${topping.id}`, { data: { active: false } })).toBeOK();
  } finally {
    await admin.dispose();
  }
});

test("la caja cobra un solo helado personalizado con su primera bola incluida", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 840 });
  await page.goto("/login");
  await page.getByRole("button", { name: "Caja", exact: true }).click();
  await page.waitForURL("**/pos");
  await page.getByRole("button", { name: "Arma un helado" }).click();
  await page.getByRole("button", { name: /Cono a tu gusto/ }).click();
  const add = page.getByRole("button", { name: /Agregar combinación al pedido/ });
  await expect(add).toBeDisabled();
  await page.getByLabel("Sabor incluido").selectOption({ label: "Porción Vainilla" });
  await expect(add).toContainText("$1.75");
  await page.getByLabel("Bola extra 1").selectOption({ label: "Porción Vainilla · +$1.50" });
  await expect(add).toContainText("$3.25");
  await add.click();
  await expect(page.getByText("Incluida: Porción Vainilla · Extras: Porción Vainilla")).toBeVisible();
  await page.getByRole("button", { name: "Cobrar $3.74" }).click();
  await page.getByRole("dialog", { name: "Cobrar pedido" }).getByRole("button", { name: "Cobrar $3.74" }).click();
  await expect(page.locator("#printable-invoice")).toContainText("Cono a tu gusto");
  await expect(page.locator("#printable-invoice")).toContainText("$3.74");
});
