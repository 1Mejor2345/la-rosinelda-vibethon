import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const [home, menu, name, colorScheme] of [
  ["/", "/carta", "Cono Artesanal Doble", "light"],
  ["/en", "/en/menu", "Double Scoop Cone", "dark"],
] as const) {
  test(`promoción, carta y estimación coinciden en ${menu}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ colorScheme });
    await page.goto(home);
    const nextOffer = page.getByRole("button", { name: home === "/" ? "Siguiente promoción" : "Next offer" });
    await nextOffer.focus();
    await page.keyboard.press("End");
    const offer = page.locator("#promociones").getByRole("button", { name: new RegExp(name) });
    await expect(offer).toContainText("$2.53");
    await offer.click();
    const details = page.getByRole("dialog");
    await expect(details).toContainText("$2.53");
    await expect(details.locator("del")).toHaveText("$3.16");
    await expect(details).toContainText(home === "/" ? "IVA incluido" : "VAT included");
    await page.keyboard.press("Escape");
    await expect(offer).toBeFocused();
    await expect(page.locator("#arma-tu-helado output")).toHaveText("$2.01");
    await page.goto(menu);
    const entry = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name, exact: true }) });
    await expect(entry).toContainText("$2.53");
    await expect(entry.locator("del")).toHaveText("$3.16");
    await expect(entry.locator('[itemprop="price"]')).toHaveAttribute("content", "2.53");
    await expect(entry.locator('[itemprop="priceCurrency"]')).toHaveAttribute("content", "USD");
  });
}

test("cobrar un cono en oferta y un café a precio normal desde el teléfono", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/login");
  await page.getByRole("button", { name: "Caja", exact: true }).click();
  await page.waitForURL("**/pos");
  const grid = page.locator(".wr-pos-grid");
  const cone = grid.getByRole("button", { name: /Cono Artesanal Doble/ });
  const coffee = grid.getByRole("button", { name: /Affogato de la Casa/ });
  await expect(cone).toContainText("$2.53");
  await expect(coffee).toContainText("$3.74");
  await cone.click();
  const flavors = page.getByRole("dialog", { name: "Cono Artesanal Doble" });
  await flavors.getByLabel("Primera bola").selectOption({ label: "Vainilla" });
  await flavors.getByLabel("Segunda bola").selectOption({ label: "Chocolate" });
  await flavors.getByRole("button", { name: /Añadir al pedido/ }).click();
  await coffee.click();
  // (2.20 + 3.25) × 1.15, rounded once after VAT.
  await page.getByRole("button", { name: /Pedido \(2\).*\$6\.27/ }).click();
  const ticket = page.locator(".wr-mobile-ticket");
  const plus = ticket.getByRole("button", { name: "Sumar Cono Artesanal Doble" });
  const bounds = await plus.boundingBox();
  expect(bounds?.height).toBeGreaterThanOrEqual(44);
  expect(bounds?.width).toBeGreaterThanOrEqual(44);
  await ticket.getByRole("button", { name: "Cobrar $6.27" }).click();
  const checkout = page.getByRole("dialog", { name: "Cobrar pedido" });
  await expect(checkout).toBeVisible();
  const audit = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(audit.violations.map(issue => issue.id)).toEqual([]);
  await checkout.getByRole("button", { name: "Cobrar $6.27" }).click();
  const invoice = page.locator("#printable-invoice");
  await expect(invoice).toContainText("Cono Artesanal Doble");
  await expect(invoice).toContainText("Bola 1: Porción Vainilla · Bola 2: Porción Chocolate");
  await expect(invoice).toContainText("Affogato de la Casa");
  await expect(invoice).toContainText("$6.27");

  // Verify the chart against the actual ledger, even if other tests sold items earlier today.
  await page.context().clearCookies();
  await page.goto("/login");
  await page.getByRole("button", { name: "Administración" }).click();
  await page.waitForURL("**/admin/panel");
  const response = await page.request.get("/api/dashboard");
  expect(response.ok()).toBeTruthy();
  const rows: { hour: number; totalCents: number }[] = (await response.json()).hourlySales;
  const peak = rows.reduce((max, item) => item.totalCents > max.totalCents ? item : max);
  const slider = page.getByRole("slider", { name: "Consultar ventas por hora" });
  await expect(slider).toHaveValue(String(peak.hour));
  expect(await slider.getAttribute("aria-valuetext")).toMatch(new RegExp(peak.hour + ":00"));
  expect(await slider.getAttribute("aria-valuetext")).toContain("$" + (peak.totalCents / 100).toFixed(2));
  await page.setViewportSize({ width: 320, height: 640 });
  await slider.press("End");
  await expect(slider).toHaveValue(String(rows.at(-1)!.hour));
  await slider.press("Home");
  await expect(slider).toHaveValue(String(rows[0].hour));
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("cifras del panel legibles en modo oscuro", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/login");
  await page.getByRole("button", { name: "Administración" }).click();
  await page.waitForURL("**/admin/panel");
  await expect(page.locator('[data-tour="payments"]')).toBeVisible();
  const audit = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(audit.violations.map(issue => ({ id: issue.id, nodes: issue.nodes.map(node => node.target) }))).toEqual([]);
});
