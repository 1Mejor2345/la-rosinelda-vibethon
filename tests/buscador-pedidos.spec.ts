import { expect, test } from "@playwright/test";
import { pickupSearch } from "../src/lib/pickup-search";

test("el presupuesto usa el precio de la ficha después de aplicar descuento e IVA", () => {
  const item = { name: "Affogato", description: "Espresso con helado", priceCents: 250, offerPercent: 20 };
  const accepts = (query: string) => pickupSearch(query, 1500)(item, "Bebidas");
  expect(accepts("CAFE ofertas hasta $2,30")).toBe(true);
  expect(accepts("café por menos de $2.30")).toBe(false);
  expect(accepts("2.29")).toBe(false);
  expect(accepts("coffee offers up to 2.30")).toBe(true);
  expect(accepts("coffee under $2.30")).toBe(false);
  expect(accepts("bebida, helado")).toBe(true);
  expect(accepts("helado fresa")).toBe(false);
  expect(pickupSearch("promoción", 1500)({ ...item, offerPercent: 0 }, "Bebidas")).toBe(false);
});

for (const english of [false, true]) {
  test(`buscar, añadir y restablecer la carta conserva el pedido en ${english ? "inglés" : "español"}`, async ({ page }) => {
    await page.setViewportSize(english ? { width: 1440, height: 900 } : { width: 320, height: 640 });
    await page.emulateMedia({ colorScheme: english ? "light" : "dark" });
    await page.goto(english ? "/en/menu" : "/carta");
    const search = page.getByRole("searchbox");
    const count = page.locator("#categorias [role=status]");
    const dishes = page.locator("button[data-product-id]");
    const order = page.locator("#pedido");
    await search.fill(english ? "LATTE cold" : "FRIO cafe");
    await expect(count).toHaveText(english ? "1 item" : "1 producto");
    await expect(dishes).toHaveCount(1);
    await expect(dishes.first()).toContainText("Latte");
    await page.locator('[data-tour="pickup-add"]').click();
    await expect(order).toContainText("Latte");
    await search.fill("xyzxyzxyz");
    await expect(count).toHaveText(english ? "No results" : "Sin resultados");
    await expect(dishes).toHaveCount(0);
    await page.getByRole("button", { name: english ? "Clear search" : "Borrar búsqueda" }).click();
    await expect(search).toBeFocused();
    await expect(dishes.nth(1)).toBeVisible();
    await search.fill(english ? "offers" : "ofertas");
    await expect(dishes.first()).toBeVisible();
    await expect(page.locator('li[itemprop="hasMenuItem"]:not(:has(del))')).toHaveCount(0);
    await search.press("Escape");
    await expect(search).toHaveValue("");
    await expect(order).toContainText("Latte");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  });
}
