import { createClient } from "@libsql/client";
import { expect, test } from "@playwright/test";
import { dailyUnitsSql } from "../src/lib/catalog";
import { dailyMenuPick } from "../src/lib/menu-products";
import { getEcuadorTodayBoundsIso } from "../src/lib/time";

const cup = { id: 1, slug: "copa-rosinelda", category: "copas", featured: true, maxProducible: 3 };
const coffee = { ...cup, id: 2, slug: "affogato-rosinelda", category: "bebidas", featured: false };
const base = { ...cup, id: 3, slug: "armado-vaso" };

test("la recomendación suma las unidades del día de Ibarra, omite anulaciones y salta productos no disponibles", async () => {
  const db = createClient({ url: "file::memory:" });
  const { startIso, endIso } = getEcuadorTodayBoundsIso();
  const yesterday = new Date(Date.parse(startIso) - 1).toISOString();
  try {
    await db.executeMultiple(`
      CREATE TABLE sales (id INTEGER PRIMARY KEY, status TEXT, created_at TEXT);
      CREATE TABLE sale_items (sale_id INTEGER, product_id INTEGER, quantity INTEGER);
      INSERT INTO sales VALUES (1,'completed','${startIso}'),(2,'completed','${yesterday}'),
        (3,'voided','${startIso}'),(4,'completed','${endIso}'),(5,'completed','${startIso}');
      INSERT INTO sale_items VALUES (1,1,2),(1,2,1),(1,3,8),(2,1,5),(3,1,9),(4,1,4),(5,2,2);
    `);
    const { rows } = await db.execute({ sql: dailyUnitsSql, args: [startIso, endIso] });
    const units = new Map(rows.map(row => [Number(row.product_id), Number(row.units)]));
    expect(dailyMenuPick([cup, coffee, base], units)).toEqual({ product: coffee, unitsSold: 3 });
    expect(dailyMenuPick([cup, { ...coffee, maxProducible: 0 }, base], units)).toEqual({ product: cup, unitsSold: 2 });
  } finally { db.close(); }
});

test("sin ventas aptas distingue la sugerencia de la casa y evita recomendar un cono sin sabores", () => {
  const cone = { ...cup, id: 4, category: "conos", slug: "cono-sencillo" };
  expect(dailyMenuPick([coffee, cup], new Map())).toEqual({ product: cup, unitsSold: 0 });
  expect(dailyMenuPick([base, cup, cone], new Map([[4, 10], [3, 8]]))).toEqual({ product: cup, unitsSold: 0 });
  expect(dailyMenuPick([base, cone], new Map())).toBeNull();
});

test("al volver a Todo el favorito recupera su tarjeta, abre su propia ficha y conserva el foco", async ({ page, request }) => {
  const { iceCreamOfTheDay: pick, products } = await (await request.get("/api/public")).json();
  const dish = products.find((p: { id: number }) => p.id === pick.id);
  for (const [home, width, height] of [["/", 390, 844], ["/en", 1280, 720]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto(home + "#catalogo");
    const name = home === "/" ? (pick.unitsSold ? "Favorito de hoy" : "De la casa")
      : (pick.unitsSold ? "Today’s pick" : "House pick");
    const catalog = page.locator("#catalogo");
    const filters = catalog.locator(".menu-filters");
    const button = catalog.locator(".product-tile[data-pick]");
    const next = catalog.getByRole("button", { name: home === "/" ? "Productos siguientes" : "Next products" });
    const other = dish.category === "copas" ? (home === "/" ? "Conos" : "Cones") : (home === "/" ? "Copas" : "Sundaes");
    await expect(next).toBeEnabled();
    await filters.getByRole("button", { name: other, exact: true }).click();
    await expect(button).toHaveCount(0);
    await filters.getByRole("button", { name: home === "/" ? "Todo" : "All", exact: true }).click();
    while (!(await button.count()) && await next.getAttribute("aria-disabled") === "false") {
      await next.click();
    }
    await expect(button).toHaveAttribute("data-product", dish.slug);
    await expect(button.locator(".menu-favorite")).toHaveText(name);
    await expect(button).toHaveAccessibleName(new RegExp(name));
    await expect(button).toBeInViewport({ ratio: 1 });
    const title = await button.locator("strong").innerText();
    if (home === "/") expect(title).toBe(pick.name);
    await button.locator(".menu-favorite").click();
    await expect(page.getByRole("dialog").getByRole("heading", { name: title, exact: true })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(button).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});
