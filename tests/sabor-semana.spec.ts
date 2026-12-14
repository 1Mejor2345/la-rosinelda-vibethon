import { createClient } from "@libsql/client";
import { expect, test } from "@playwright/test";
import { quoteSundae } from "../src/lib/sundae-order";
import { sundaeSuggestions, weeklyScoopsQuery } from "../src/lib/sundae-suggestions";

const product = (id: number, slug: string, name: string, category: string) => ({
  id, slug, name, category, active: true, featured: false, priceCents: 100,
  offerPercent: 0, maxProducible: 5, recipes: [],
});
const cup = product(1, "armado-copa", "Copa", "copas");
const vanilla = product(2, "bola-vainilla", "Porción Vainilla", "sabores");
const berry = { ...product(3, "bola-mora-andina", "Porción Mora Andina", "sabores"), featured: true };
const cone = product(4, "cono-artesanal-doble", "Cono doble", "conos");
const wafer = product(5, "topping-barquillo", "Barquillo", "toppings");
const strawberry = product(6, "topping-fresa", "Fresa", "toppings");
const simple = product(7, "cono-sencillo", "Cono sencillo", "conos");
const products = [cup, vanilla, berry, cone, wafer, strawberry, simple];

test("cuenta bolas por unidad y solo en ventas aprobadas de los siete días de Ibarra", async () => {
  const db = createClient({ url: "file::memory:" });
  const query = weeklyScoopsQuery("2027-01-03T05:00:00.000Z");
  const start = "2026-12-27T05:00:00.000Z";
  const last = "2027-01-03T04:59:59.999Z";
  const map = new Map(products.map(p => [p.id, p]));
  const customNote = quoteSundae(cup, {
    flavorId: berry.id, extraFlavorIds: [vanilla.id, berry.id], toppingIds: [wafer.id],
  }, map)!.notes;
  const coneNote = quoteSundae(cone, {
    flavorId: vanilla.id, secondFlavorId: vanilla.id, extraFlavorIds: [], toppingIds: [],
  }, map)!.notes;
  try {
    await db.executeMultiple(`
      CREATE TABLE sales(id INTEGER PRIMARY KEY, status TEXT, created_at TEXT);
      CREATE TABLE payments(sale_id INTEGER, status TEXT, created_at TEXT);
      CREATE TABLE products(id INTEGER PRIMARY KEY, slug TEXT);
      CREATE TABLE sale_items(sale_id INTEGER, product_id INTEGER, quantity INTEGER, notes TEXT);
      INSERT INTO products VALUES (1,'armado-copa'),(2,'bola-vainilla'),(3,'bola-mora-andina'),
        (4,'cono-artesanal-doble'),(7,'cono-sencillo'),(8,'cono-otro');
      INSERT INTO sales VALUES (1,'completed','${start}'), (2,'completed','${last}'),
        (3,'voided','${last}'), (4,'completed','${last}'), (5,'completed','2026-12-27T04:59:59.999Z'),
        (6,'completed','2027-01-03T05:00:00.000Z');
      INSERT INTO payments SELECT id, CASE WHEN id=4 THEN 'rejected' ELSE 'approved' END, created_at FROM sales;
      INSERT INTO sale_items VALUES (1,1,3,'${customNote}'),(2,4,2,'${coneNote}'),
        (2,2,3,'Bola: Porción Mora Andina'),(2,7,1,'Bola: Porción Mora Andina'),
        (2,8,40,'Incluida: Porción Mora Andina'),(3,3,40,''),(4,3,40,''),(5,3,40,''),(6,3,40,'');
    `);
    const { rows } = await db.execute(query);
    expect(sundaeSuggestions(products, rows).flavorOfTheWeek).toEqual({ id: 2, baseId: 1, unitsSold: 10 });
    const depleted = products.map(p => p.id === vanilla.id ? { ...p, maxProducible: 0 } : p);
    expect(sundaeSuggestions(depleted, rows).flavorOfTheWeek).toEqual({ id: 3, baseId: 1, unitsSold: 7 });
  } finally { db.close(); }
});

test("la sugerencia sin ventas respeta existencias compartidas y bases disponibles", () => {
  const stock = (currentStock: number) => [{
    supplyId: 10, supplyName: "Crema", supplyUnit: "g", qtyRequired: 80, currentStock,
  }];
  const scarce = products.map(p => p.category === "sabores" ? { ...p, recipes: stock(120) } : p);
  expect(sundaeSuggestions(scarce, [])).toEqual({
    flavorOfTheWeek: { id: berry.id, baseId: cup.id, unitsSold: 0 }, availablePresetIds: [],
  });
  const enough = products.map(p => p.category === "sabores" ? { ...p, recipes: stock(160) } : p);
  expect(sundaeSuggestions(enough, []).availablePresetIds).toEqual(["mora"]);
  const blocked = scarce.map(p => p === cup ? { ...p, recipes: stock(120) } : p);
  expect(sundaeSuggestions(blocked, []).flavorOfTheWeek).toBeNull();
  const tub = product(9, "armado-vaso", "Vaso", "copas");
  expect(sundaeSuggestions([...blocked, tub], []).flavorOfTheWeek?.baseId).toBe(tub.id);
  expect(sundaeSuggestions([...blocked, { ...tub, active: false }], []).flavorOfTheWeek).toBeNull();
});
