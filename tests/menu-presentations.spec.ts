import { expect, test } from "@playwright/test";

for (const [width, height] of [[1280, 720], [1440, 900]]) {
  test(`la carta muestra ocho especialidades y un filtro horizontal a ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/#catalogo");
    const menu = page.locator("#catalogo");
    const cards = menu.locator(".product-tile");
    await expect(cards).toHaveCount(8);
    const positions = await cards.evaluateAll(buttons => buttons.map(b => {
      const rect = b.getBoundingClientRect();
      return [Math.round(rect.left), Math.round(rect.top)];
    }));
    expect(new Set(positions.map(([x]) => x)).size).toBe(4);
    expect(new Set(positions.map(([,y]) => y)).size).toBe(2);
    const rows = await menu.locator(".menu-filters button").evaluateAll(buttons => new Set(buttons.map(b => b.getBoundingClientRect().top)).size);
    expect(rows).toBe(1);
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
