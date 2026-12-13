import { expect, test } from "@playwright/test";
import { replyToQuestion } from "../src/lib/rosi-replies";

type Catalog = Parameters<typeof replyToQuestion>[1];
const coffee = {
  id: 1, slug: "affogato", name: "Affogato", category: "bebidas", description: "Café con helado",
  priceCents: 325, offerPercent: 0, maxProducible: 4, featured: false, imageUrl: "", videoUrl: null, galleryMedia: [],
};
const catalog: Catalog = {
  store: {
    name: "Rosinelda", tagline: "", address: "", phone: "", facebookUrl: "", instagramUrl: "",
    contactEmail: "", hours: "Lunes a Domingo · 09:30 – 19:30", ivaRateBps: 1500,
  },
  products: [
    coffee,
    { ...coffee, id: 2, slug: "latte", name: "Latte", priceCents: 250, offerPercent: 20 },
    { ...coffee, id: 3, slug: "cono-sencillo", name: "Cono sencillo", category: "conos", priceCents: 175 },
    { ...coffee, id: 4, slug: "bola-chocolate", name: "Chocolate", category: "sabores", maxProducible: 1 },
  ],
  promotions: [], iceCreamOfTheDay: null,
};

test("Rosi distingue límites estrictos, promociones e IVA en español e inglés", () => {
  const ask = (q: string, en = false) => replyToQuestion(q, catalog, en).matchedProducts;
  expect(ask("¿Affogato por menos de $3,74?")).toHaveLength(0);
  expect(ask("Tengo $3,74 para un affogato")).toMatchObject([{ priceFormatted: "$3.74", href: "/carta#producto-affogato" }]);
  expect(ask("A latte under $2.30", true)).toHaveLength(0);
  expect(ask("A latte up to $2.30", true)).toMatchObject([{ offerPercent: 20, priceFormatted: "$2.30", href: "/en/menu#producto-latte" }]);
  expect(ask("Tres affogatos por $11,21")).toMatchObject([{ quantity: 3, priceFormatted: "$11.21" }]);
  expect(ask("Tres affogatos por $11,20")).toHaveLength(0);
});

test("Rosi respeta los sabores agotados, las cantidades y el inventario compartido", () => {
  const ask = (q: string) => replyToQuestion(q, catalog, false);
  expect(ask("Quiero un cono de chocolate").matchedProducts).toMatchObject([{ flavor: "Chocolate" }]);
  expect(ask("Dos conos de chocolate por $6").matchedProducts).toHaveLength(0);
  expect(ask("Cinco affogatos").matchedProducts).toHaveLength(0);
  const pair = "Un affogato y un latte por $7";
  expect(ask(pair).reply).toContain("$6.04");
  const beans = [{ supplyId: 1, supplyName: "Café", supplyUnit: "g", currentStock: 20, qtyRequired: 18 }];
  const result = replyToQuestion(pair, catalog, false, new Map([[1, beans], [2, beans]]));
  expect(result.matchedProducts).toHaveLength(0);
  expect(ask("Quiero un helado sin lactosa por $4").needsEmailEscalation).toBe(true);
  expect(ask("¿Qué me recomiendas sin chocolate?").matchedProducts).toHaveLength(0);
  expect(ask("Soy vegano y tengo $3").needsEmailEscalation).toBe(true);
  expect(replyToQuestion("A cone without chocolate under $4", catalog, true).needsEmailEscalation).toBe(true);
  expect(ask("¿A qué hora abren?").reply).toContain("09:30");
});

test("En móvil la sugerencia de Rosi abre el producto en la carta", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  await page.getByRole("button", { name: "Chat con Rosi" }).click();
  const chat = page.getByRole("dialog", { name: "Rosi", exact: true });
  await chat.getByRole("button", { name: "¿Qué hay por menos de $4?" }).click();
  const suggestion = chat.getByRole("log").getByRole("link").first();
  await expect(suggestion).toBeVisible();
  const href = await suggestion.getAttribute("href");
  expect(href).toMatch(/^\/carta#producto-/);
  await suggestion.click();
  await expect(page).toHaveURL(href!);
  await expect(page.locator(href!.slice(href!.indexOf("#")))).toBeInViewport();
});
