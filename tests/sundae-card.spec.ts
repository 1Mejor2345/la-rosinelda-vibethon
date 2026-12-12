import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const { path, width, height, colorScheme } of [
  { path: "/", width: 320, height: 568, colorScheme: "light" },
  { path: "/en", width: 1440, height: 900, colorScheme: "dark" },
] as const) {
  test(`mostrar y editar la combinación en caja desde ${path}`, async ({ page }) => {
    const english = path === "/en";
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ colorScheme });
    await page.goto(path + "#arma-tu-helado");
    const studio = page.locator("#arma-tu-helado");
    const flavor = english ? "Andean Blackberry" : "Mora Andina";
    const topping = english ? "Whipped Cream & Blackberry" : "Chantilly y Mora";
    await studio.getByRole("button", { name: english ? "Choose flavors" : "Elegir sabores" }).click();
    await studio.getByRole("checkbox", { name: new RegExp(flavor) }).check();
    await studio.getByRole("button", { name: english ? "Choose toppings" : "Elegir toppings" }).click();
    await studio.getByRole("checkbox", { name: new RegExp(topping) }).check();
    await studio.getByRole("button", { name: english ? "View summary" : "Ver mi ficha" }).click();

    const showCard = studio.getByRole("button", { name: english ? "Show at counter" : "Mostrar en caja" });
    await showCard.click();
    const card = page.getByRole("dialog", { name: english ? "Double Scoop Cone" : "Cono Artesanal Doble" });
    await expect(card).toContainText(flavor);
    await expect(card).toContainText(topping);
    await expect(card).toContainText("$5.23");
    const bounds = await card.boundingBox();
    expect(bounds).toBeTruthy();
    expect(bounds!.x).toBeGreaterThanOrEqual(0);
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width);
    expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(height);
    const audit = await new AxeBuilder({ page }).include(".studio-counter-card").analyze();
    expect(audit.violations.map(issue => issue.id)).toEqual([]);

    await page.keyboard.press("Escape");
    await expect(showCard).toBeFocused();
    await showCard.click();
    await card.getByRole("button", { name: english ? "Edit sundae" : "Editar combinación" }).click();
    await expect(studio.getByRole("heading", { name: english ? "Choose a base" : "Elige la base" })).toBeFocused();
    await studio.getByRole("button", { name: english ? "Choose flavors" : "Elegir sabores" }).click();
    await expect(studio.getByRole("checkbox", { name: new RegExp(flavor) })).toBeChecked();
  });
}
