import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { pickupSlots } from "../src/lib/pickup-schedule";
import { saleUnitPrice } from "../src/lib/money";
import type { PosCatalog } from "../src/lib/catalog";

test("los turnos respetan la hora de Ibarra, el horario configurable y el margen de preparación", () => {
  const hours = "Lunes a Domingo · 09:30 – 19:30";
  const slots = pickupSlots(hours, Date.parse("2026-12-13T00:00:00Z")); // 19:00 on Dec 12 in Ibarra
  expect(slots[0]).toEqual({ iso: "2026-12-13T00:15:00.000Z", tomorrow: false, clock: "19:15" });
  expect(slots[1]).toEqual({ iso: "2026-12-13T14:30:00.000Z", tomorrow: true, clock: "09:30" });
  expect(slots.at(-1)?.iso).toBe("2026-12-14T00:15:00.000Z");
  expect(pickupSlots(hours, Date.parse("2026-12-13T00:01:00Z"))[0]).toEqual(slots[1]);
  const morning = Date.parse("2026-12-13T11:00:00Z");
  expect(pickupSlots("10:00 - 10:45", morning).map(slot => slot.clock)).toEqual(["10:00", "10:15", "10:30", "10:00", "10:15", "10:30"]);
  expect(pickupSlots("Turnos por confirmar", morning)).toEqual([]);
  expect(pickupSlots("19:30 – 09:30", morning)).toEqual([]);
});

test("el cobro rechaza horas no disponibles y guarda una sola reserva para cocina y seguimiento", async ({ request: staff, page }) => {
  await expect(await staff.post("/api/auth/login", { data: { email: "cajero@rosinelda.ec", password: "Cajero123!" } })).toBeOK();
  const menu: PosCatalog = await (await staff.get("/api/products?activeOnly=1")).json();
  const product = menu.products.find(p => p.slug === "copa-rosinelda")!;
  const price = saleUnitPrice(product);
  const { store } = await (await page.request.get("/api/public")).json();
  const pickupAt = pickupSlots(store.hours, Date.now()).find(slot => slot.tomorrow)!.iso;
  const buy = (at: string, key = randomUUID()) => page.request.post("/api/pickup", {
    headers: { "Idempotency-Key": key },
    data: {
      customerName: "Miel", pickupAt: at, payment: { method: "card", testCard: "4242" },
      items: [{ productId: product.id, quantity: 1, expectedUnitPriceCents: price }],
      expectedTaxRateBps: menu.taxRateBps, expectedTotalCents: price + Math.round(price * menu.taxRateBps / 10_000),
    },
  });
  for (const invalid of ["mañana", "2020-01-01T17:00:00.000Z", new Date(Date.parse(pickupAt) - 60_000).toISOString()]) {
    const response = await buy(invalid);
    expect(response.status()).toBe(409);
    expect(await response.json()).toMatchObject({ code: "pickup_time_changed" });
  }
  const key = randomUUID();
  const first = await buy(pickupAt, key);
  expect(first.status()).toBe(201);
  const receipt = await first.json();
  expect(receipt.pickupAt).toBe(pickupAt);
  expect(await (await buy(pickupAt, key)).json()).toEqual(receipt);
  const rescheduled = await buy(new Date(Date.parse(pickupAt) + 900_000).toISOString(), key);
  expect(rescheduled.status()).toBe(409);
  const { orders } = await (await staff.get("/api/kitchen")).json();
  const found = orders.filter((o: { pickupCode: string }) => o.pickupCode === receipt.pickupCode);
  expect(found).toHaveLength(1);
  expect(found[0].pickupAt).toBe(pickupAt);
  const tracked = await page.request.get("/api/tracking", { headers: { Authorization: "Bearer " + receipt.trackingToken } });
  expect(await tracked.json()).toMatchObject({ code: receipt.pickupCode, pickupAt });
});

test("el historial conserva diez enlaces privados al cambiar de idioma y se puede borrar sin vaciar el carrito", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/carta");
  await page.evaluate(() => {
    const history = Array.from({ length: 10 }, (_, i) => ({
      invoiceNumber: "00000" + i, totalCents: 100, trackingToken: String(i).repeat(43),
    }));
    localStorage.setItem("rosinelda.pickup.v1", JSON.stringify({ lines: [], history }));
  });
  await page.reload();
  await page.getByRole("button", { name: "Añadir Copa Rosinelda", exact: true }).click();
  const schedule = page.getByLabel("Hora de retiro en Ibarra");
  const option = schedule.locator("option").filter({ hasText: "Mañana" }).first();
  const pickupAt = await option.getAttribute("value");
  expect(pickupAt).toBeTruthy();
  await schedule.selectOption(pickupAt!);
  await page.getByRole("button", { name: "Confirmar pedido de prueba" }).click();
  await expect(page.getByRole("heading", { name: "Pedido de prueba confirmado" })).toBeVisible();
  await page.getByRole("link", { name: "Hacer otro pedido" }).click();
  await page.goto("/en/menu#pedido");
  await page.getByRole("button", { name: /My orders/ }).click();
  const list = page.locator("#pickup-history");
  await expect(list.getByRole("link")).toHaveCount(10);
  // The test database may issue invoice 000009 too. The private link identifies the old order.
  await expect(list.locator('a[href$="#' + "9".repeat(43) + '"]')).toHaveCount(0);
  const latest = list.getByRole("link").first();
  await expect(latest).toHaveAttribute("href", /^\/en\/pedido#[\w-]{43}$/);
  await expect(latest.locator("time")).toHaveAttribute("datetime", pickupAt!);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await latest.click();
  await expect(page.getByRole("heading", { name: "In the kitchen" })).toBeVisible();
  await expect(page.locator("main time")).toHaveAttribute("datetime", pickupAt!);
  await page.getByRole("link", { name: "My orders" }).click();
  await page.locator('[data-tour="pickup-add"]:enabled').first().click();
  await page.getByRole("button", { name: /My orders/ }).click();
  await list.getByRole("button", { name: "Clear from this browser" }).click();
  await list.getByRole("button", { name: "Clear history" }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: /My orders/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Confirm demo order" })).toBeEnabled();
});
