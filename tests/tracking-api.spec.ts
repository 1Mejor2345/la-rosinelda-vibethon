import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import type { PosCatalog } from "../src/lib/catalog";
import { saleUnitPrice } from "../src/lib/money";

test("el enlace privado de caja sigue la entrega y permite una única calificación", async ({ request: staff, page, baseURL }) => {
  const guest = page.request;
  await expect(await staff.post("/api/auth/login", {
    data: { email: "admin@rosinelda.ec", password: "Admin123!" },
  })).toBeOK();
  const catalog: PosCatalog = await (await staff.get("/api/products?activeOnly=1")).json();
  const product = catalog.products.find(p => p.slug === "copa-rosinelda")!;
  const headers = { "Idempotency-Key": randomUUID() };
  const data = {
    customer: { name: "Cliente de prueba", idNumber: "9999999999999" },
    payment: { method: "cash", receivedCents: 1000 },
    items: [{ productId: product.id, quantity: 1, notes: "Nota privada de caja" }],
  };
  const sale = await staff.post("/api/sales", { data, headers });
  expect(sale.status()).toBe(201);
  const { invoice, saleId } = await sale.json();
  const token = invoice.trackingToken;
  expect(token).toMatch(/^[\w-]{43}$/);
  expect((await (await staff.post("/api/sales", { data, headers })).json()).invoice.trackingToken).toBe(token);
  const detail = await staff.get("/api/invoices/" + invoice.id);
  expect((await detail.json()).invoice.trackingToken).toBe(token);
  expect(detail.headers()["cache-control"]).toContain("no-store");
  for (const url of ["/api/invoices", "/api/kitchen", "/api/sales"]) {
    const list = await staff.get(url);
    await expect(list).toBeOK();
    expect(await list.text()).not.toContain(token);
  }
  const endpoint = "/api/tracking";
  const auth = { Authorization: "Bearer " + token };
  const track = async () => {
    const result = await guest.get(endpoint, { headers: auth });
    await expect(result).toBeOK();
    expect(result.headers()["cache-control"]).toContain("no-store");
    return result.json();
  };
  const rate = (rating: unknown) => guest.post(endpoint, { headers: auth, data: { rating } });
  const cook = (kitchenStatus: string) => staff.patch("/api/kitchen", { data: { saleId, kitchenStatus } });
  const kpis = async () => (await (await staff.get("/api/dashboard")).json()).kpis;
  expect((await staff.get(endpoint)).status()).toBe(404);
  expect((await guest.get(endpoint, { params: { token } })).status()).toBe(404);
  const unknown = { Authorization: "Bearer " + "x".repeat(43) };
  expect((await guest.get(endpoint, { headers: unknown })).status()).toBe(404);
  expect((await guest.post(endpoint, { headers: unknown, data: { rating: 5 } })).status()).toBe(404);
  expect((await guest.patch("/api/kitchen", { headers: auth, data: { saleId, kitchenStatus: "ready" } })).status()).toBe(401);
  expect(await track()).toEqual({
    status: "preparing", code: invoice.invoiceNumber.slice(-4), rating: null,
    items: [{ name: product.name, quantity: 1, notes: "" }],
  });
  expect((await rate(5)).status()).toBe(409);
  expect((await cook("delivered")).status()).toBe(409);
  await expect(await cook("ready")).toBeOK();
  await expect(await cook("ready")).toBeOK();
  expect((await cook("preparing")).status()).toBe(409);
  expect((await track()).status).toBe("ready");
  expect((await rate(4)).status()).toBe(409);
  await expect(await cook("delivered")).toBeOK();
  expect((await cook("ready")).status()).toBe(409);
  expect((await track()).status).toBe("delivered");
  for (const invalid of [0, 6, 3.5, "5", null]) expect((await rate(invalid)).status()).toBe(400);
  const streamed = {
    method: "POST", duplex: "half",
    headers: { ...auth, "Content-Type": "application/json" },
    body: new ReadableStream({
      start(controller) {
        controller.enqueue(Buffer.from('{"rating":5}'));
        controller.enqueue(Buffer.alloc(1024, 32));
        controller.close();
      },
    }),
  };
  expect((await fetch(new URL(endpoint, baseURL), streamed)).status).toBe(400);
  const before = await kpis();
  const attempts = await Promise.all([rate(4), rate(5)]);
  expect(attempts.map(r => r.status()).sort()).toEqual([200, 409]);
  const winner = attempts[0].ok() ? 4 : 5;
  expect((await track()).rating).toBe(winner);
  expect((await kpis()).ratingCount).toBe(before.ratingCount + 1);
  await expect(await staff.post("/api/invoices/" + invoice.id + "/void", {
    data: { reason: "Fin de prueba de seguimiento" },
  })).toBeOK();
  expect((await track()).status).toBe("voided");
  expect((await kpis()).ratingCount).toBe(before.ratingCount);
});

test("el código de recogida web identifica el pedido sin dar acceso al seguimiento", async ({ request: staff, page }) => {
  const guest = page.request;
  await expect(await staff.post("/api/auth/login", {
    data: { email: "admin@rosinelda.ec", password: "Admin123!" },
  })).toBeOK();
  const catalog: PosCatalog = await (await staff.get("/api/products?activeOnly=1")).json();
  const product = catalog.products.find(p => p.slug === "armado-cono")!;
  const flavor = catalog.products.find(p => p.slug === "bola-vainilla")!;
  const price = saleUnitPrice(product);
  const order = await guest.post("/api/pickup", {
    headers: { "Idempotency-Key": randomUUID() },
    data: {
      customerName: "Mora", payment: { method: "card", testCard: "4242" },
      items: [{ productId: product.id, quantity: 1, expectedUnitPriceCents: price,
        sundae: { flavorId: flavor.id, extraFlavorIds: [], toppingIds: [] } }],
      expectedTotalCents: price + Math.round(price * catalog.taxRateBps / 10_000), expectedTaxRateBps: catalog.taxRateBps,
    },
  });
  expect(order.status()).toBe(201);
  const { pickupCode, trackingToken, invoiceNumber } = await order.json();
  const headers = { Authorization: "Bearer " + trackingToken };
  expect((await guest.get("/api/tracking", { headers: { Authorization: "Bearer " + pickupCode } })).status()).toBe(404);
  expect(await (await guest.get("/api/tracking", { headers })).json()).toEqual({
    status: "preparing", code: pickupCode, rating: null,
    items: [{ name: product.name, quantity: 1, notes: "Incluida: " + flavor.name }],
  });
  const { invoices } = await (await staff.get("/api/invoices", { params: { q: invoiceNumber } })).json();
  const invoicePath = "/api/invoices/" + invoices[0].id;
  expect((await (await staff.get(invoicePath)).json()).invoice).toMatchObject({ pickupCode, trackingToken });
  await expect(await staff.post(invoicePath + "/void", { data: { reason: "Anulación antes de entregar" } })).toBeOK();
  expect((await (await guest.get("/api/tracking", { headers })).json()).status).toBe("voided");
  expect((await guest.post("/api/tracking", { headers, data: { rating: 5 } })).status()).toBe(409);
});
