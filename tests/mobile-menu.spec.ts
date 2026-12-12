import { expect, test } from "@playwright/test";

for (const [width, height, home, menu, helpLabel] of [
  [320, 568, "/", "/carta", "Ayuda de Rosi"],
  [390, 844, "/en", "/en/menu", "Help from Rosi"],
] as const) {
  test(`la ayuda comparte la barra y la carta completa abre desde ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto(home);

    const dock = page.locator("#parlor-main-nav");
    const help = dock.getByRole("button", { name: helpLabel });
    await expect(help).toBeVisible();
    await expect.poll(async () => {
      const bar = await dock.boundingBox();
      const button = await help.boundingBox();
      return !!bar && !!button && button.y >= bar.y && button.y + button.height <= bar.y + bar.height + 1;
    }).toBe(true);

    await dock.locator('a[href="#catalogo"]').click();
    const catalog = page.locator("#catalogo");
    const filter = catalog.getByRole("button", { name: "Toppings", exact: true });
    await filter.click();
    await expect(filter).toHaveAttribute("aria-pressed", "true");
    await help.click();
    await expect(page.getByRole("dialog", { name: "Rosi", exact: true })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(help).toBeFocused();

    await catalog.getByRole("link", { name: home === "/" ? "Carta completa" : "Full menu" }).click();
    await expect(page).toHaveURL(new RegExp(menu + "$"));
    await expect(page.getByRole("listitem").first()).toBeVisible();
  });
}
