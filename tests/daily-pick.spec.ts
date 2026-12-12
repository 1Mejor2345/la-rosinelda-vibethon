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

test("la sugerencia de la carta abre su propia ficha aunque cambie la categoría", async ({ page, request }) => {
  const { iceCreamOfTheDay: pick } = await (await request.get("/api/public")).json();
  for (const [home, width, height, category] of [["/", 390, 844, "Copas"], ["/en", 1280, 720, "Cones"]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto(home + "#catalogo");
    const name = home === "/" ? (pick.unitsSold ? "Recomendado del día" : "Sugerencia de la casa")
      : (pick.unitsSold ? "Today’s pick" : "House pick");
    const button = page.locator("#catalogo").getByRole("button", { name });
    await expect(button).toBeInViewport({ ratio: 1 });
    await page.locator(".menu-filters").getByRole("button", { name: category, exact: true }).click();
    const title = await button.locator("strong").innerText();
    if (home === "/") expect(title).toBe(pick.name);
    await button.click();
    await expect(page.getByRole("dialog").getByRole("heading", { name: title, exact: true })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(button).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});
