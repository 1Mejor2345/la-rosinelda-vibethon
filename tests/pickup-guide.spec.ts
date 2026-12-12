import { expect, test, type Page } from "@playwright/test";

test.use({ hasTouch: true });

const savedCart = (page: Page) => page.evaluate(() => localStorage.getItem("rosinelda.pickup.v1"));
async function rehearseAlias(page: Page) {
  const tour = page.locator('.rosi-tour-dialog[data-area="pickup"]');
  await expect(tour).toBeVisible();
  const next = tour.locator(".rosi-tour-next");
  await next.tap();
  await expect(tour).toContainText(/Añadir|Tap Add/);
  await tour.locator(".rosi-tour-spot").tap();
  await next.tap();
  await next.tap();
  const field = page.getByRole("textbox", { name: /Alias de recogida|Pickup alias/ });
  await expect(field).toBeInViewport({ ratio: 1 });
  await field.tap();
  await page.keyboard.type("Luna07");
  await expect(field).toHaveValue("Luna07");
  await field.press("ArrowLeft");
  await field.press("Enter");
  await expect(tour).toContainText(/Alias ficticio|Fictional nickname/);
  await next.tap();
  await page.getByRole("combobox", { name: /Pago simulado|Simulated payment/ }).selectOption("rejected");
  await next.tap();
  await expect(page.locator("#pedido [type=submit]")).toBeDisabled();
  await page.locator("#pedido form").evaluate((form: HTMLFormElement) => form.requestSubmit());
  return tour;
}

test("la guía usa una muestra si el carrito está vacío y no envía el pedido", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const requests: string[] = [];
  await page.route("**/api/pickup", route => { requests.push(route.request().method()); return route.abort(); });
  await page.goto("/carta#pedido");
  const start = page.locator("#pickup-guide");
  await start.tap();
  const tour = await rehearseAlias(page);
  await tour.getByRole("button", { name: "Terminar" }).tap();
  await expect(tour).toHaveCount(0);
  await expect(start).toBeFocused();
  await expect(page.locator("#pedido")).toContainText("¿Qué se te antoja?");
  expect(await savedCart(page)).toBeNull();
  expect(requests).toEqual([]);
});

test("el alias móvil es editable y la práctica desde el chat conserva el carrito y el pago", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "dark" });
  const calls: string[] = [];
  await page.route("**/api/pickup", route => {
    calls.push(route.request().postDataJSON().customerName);
    return route.fulfill({ status: 402, json: { code: "payment_rejected" } });
  });
  await page.goto("/en/menu");
  await page.locator('[data-tour="pickup-add"]:enabled').first().tap();
  const input = page.getByRole("textbox", { name: "Pickup alias" });
  const payment = page.getByLabel("Simulated payment");
  await input.fill("Rosi@example.com");
  await input.press("Enter");
  await expect(input).toHaveAttribute("aria-invalid", "true");
  await input.fill("Piña02");
  await payment.selectOption("transfer");
  const before = await savedCart(page);
  await page.getByRole("button", { name: "Chat with Rosi" }).tap();
  await page.locator("#rosi-chat").getByRole("button", { name: "Rosi’s tour" }).tap();
  const tour = await rehearseAlias(page);
  await page.keyboard.press("Escape");
  await expect(tour).toHaveCount(0);
  await expect(input).toHaveValue("Piña02");
  await expect(payment).toHaveValue("transfer");
  expect(await savedCart(page)).toEqual(before);
  expect(calls).toEqual([]);
  await payment.selectOption("rejected");
  await page.getByRole("button", { name: "Confirm demo order" }).tap();
  await expect(page.locator("#pedido [role=alert]")).toContainText("declined");
  expect(calls).toEqual(["Piña02"]);
});
