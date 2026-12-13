import { expect, test, type Page } from "@playwright/test";

async function expectCenteredNavigation(page: Page) {
  const offset = await page.locator("#parlor-main-nav").evaluate(nav => {
    const { left, width } = nav.getBoundingClientRect();
    return left + width / 2 - document.documentElement.clientWidth / 2;
  });
  expect(Math.abs(offset)).toBeLessThan(1);
}

test("la navegación permanece centrada con un pedido de dos dígitos en ambas orientaciones", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("rosinelda.pickup.v1", JSON.stringify({
    lines: [{ productId: 1, quantity: 10 }],
  })));
  for (const home of ["/", "/en"]) {
    await page.goto(home);
    const tools = page.locator(".nav-tools[data-has-order]");
    await expect(tools.getByRole("link", { name: /, 10 / })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    for (const [width, height] of [
      [761, 620], [1005, 620], [1025, 620], [1101, 620], [1280, 720], [1366, 768], [1440, 810], [1920, 1080],
      [1025, 1400], [1100, 1400], [1101, 1400],
    ]) {
      await page.setViewportSize({ width, height });
      await expectCenteredNavigation(page);
      const main = await page.locator("#parlor-main-nav").boundingBox();
      const order = await tools.locator("[data-order-link]").boundingBox();
      const badge = await tools.locator("[data-order-link] span[aria-hidden]").boundingBox();
      const language = await tools.locator(".nav-language").boundingBox();
      expect(order!.x - (main!.x + main!.width)).toBeGreaterThanOrEqual(8);
      expect(language!.x - (badge!.x + badge!.width)).toBeGreaterThanOrEqual(2);
      const controls = page.locator(".parlor-brand, .nav-staff:visible, #parlor-main-nav a:visible, .nav-tools > :visible");
      const positions = await controls.evaluateAll(elements => elements.map(element => {
        const { left, right } = element.getBoundingClientRect();
        return [left, right];
      }));
      let last = 0;
      for (const [left, right] of positions) {
        expect(left).toBeGreaterThanOrEqual(last - 1);
        expect(right).toBeGreaterThan(left);
        expect(right).toBeLessThanOrEqual(width);
        last = right;
      }
    }
  }
});

for (const [width, height] of [[1280, 720], [1440, 900]]) {
  test(`la carta muestra ocho especialidades y un filtro horizontal a ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/#catalogo");
    const menu = page.locator("#catalogo");
    const cards = menu.locator(".product-tile");
    await expect(cards).toHaveCount(8);
    // Streamed markup may be present before React reveals the grid.
    await expect(cards.last()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const positions = await cards.evaluateAll(buttons => buttons.map(b => {
      const rect = b.getBoundingClientRect();
      return [Math.round(rect.left), Math.round(rect.top)];
    }));
    expect(new Set(positions.map(([x]) => x)).size).toBe(4);
    expect(new Set(positions.map(([,y]) => y)).size).toBe(2);
    const rows = await menu.locator(".menu-filters button").evaluateAll(buttons => new Set(buttons.map(b => b.getBoundingClientRect().top)).size);
    expect(rows).toBe(1);
    await expectCenteredNavigation(page);
    const album = page.locator("#parlor-main-nav").getByRole("link", { name: "Álbum" });
    await expect(album).toBeInViewport({ ratio: 1 });
    await album.click();
    await expect(page).toHaveURL(/#galeria$/);
    const chat = page.getByRole("button", { name: "Chat con Rosi" });
    await expect(chat).toHaveText("Chat");
    const portrait = await chat.locator("img").boundingBox();
    const caption = await chat.getByText("Chat", { exact: true }).boundingBox();
    expect(caption!.y).toBeGreaterThanOrEqual(portrait!.y + portrait!.height - 1);
  });
}

test("las porciones se eligen en el helado y cada categoría abre su recipiente", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/carta");
  const dishList = page.locator('[itemtype="https://schema.org/MenuItem"]');
  await expect(dishList.filter({ hasText: /Porción Mora Andina|Topping Chantilly/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Heladito de Palo Tradicional", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Arma tu propia copa" }).click();
  const studio = page.locator("#arma-tu-helado");
  await expect(studio.locator(".studio-model")).toHaveAttribute("data-vessel", "cup");
  await expect(studio.getByRole("radiogroup")).toBeVisible();
  await page.locator("#catalogo .menu-filters").getByRole("button", { name: "Conos", exact: true }).click();
  await page.locator("#catalogo").getByRole("link", { name: "Arma tu propio cono" }).click();
  await expect(studio.locator(".studio-model")).toHaveAttribute("data-vessel", "cone");
  await expect(studio.getByRole("radiogroup")).toBeVisible();
});
