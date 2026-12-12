import { expect, test } from "@playwright/test";
import { albumItems } from "../src/lib/album";

test("cada pieza individual del álbum corresponde a un producto de la carta", async ({ page }) => {
  await page.goto("/carta");
  const slugs = await page.locator('li[id^="producto-"]').evaluateAll(elements => elements.map(el => el.id.slice("producto-".length)));
  const items = albumItems(false);
  expect(items.filter(item => !item.productSlug).map(item => item.id)).toEqual(["film-coleccion-horizontal", "film-coleccion-vertical"]);
  const linked = items.filter(item => item.productSlug);
  expect(linked).toHaveLength(65);
  expect(linked.filter(item => !slugs.includes(item.productSlug!)).map(item => item.id)).toEqual([]);
});

test("la oferta y la portada del álbum llegan al mismo pedido, también al cambiar de idioma", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/#promociones");
  await page.locator(".offer-slide:not([inert]) .promo-product").click();
  const detail = page.getByRole("dialog");
  await detail.getByRole("button", { name: "Añadir al pedido" }).click();
  await expect(detail.getByRole("status")).toContainText("Añadido");
  await page.keyboard.press("Escape");
  await expect(page.locator("#parlor-main-nav").getByRole("link", { name: "Carrito, 1 artículo" })).toHaveAttribute("href", "/carta#pedido");
  await page.getByRole("button", { name: "Menú", exact: true }).click();
  await expect(page.locator(".nav-tools").getByRole("link", { name: "Tu pedido, 1 artículo" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.goto("/en/gallery?pieza=cover-portada-1-03");
  const album = page.getByRole("dialog");
  await album.getByRole("button", { name: /Add to order/ }).click();
  await album.getByRole("link", { name: "View order" }).click();
  await expect(page).toHaveURL(/\/en\/menu#pedido$/);
  const order = page.locator("#pedido");
  await expect(order.locator("li")).toHaveCount(2);
  await expect(order).toContainText(/sandwich/i);
  await expect(order).toContainText(/waffle/i);
  await page.reload();
  await expect(order.locator("li")).toHaveCount(2);
});
