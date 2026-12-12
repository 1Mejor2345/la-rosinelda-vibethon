import { randomUUID } from "node:crypto";
import { createClient } from "@libsql/client";
import { expect, test } from "@playwright/test";
import { MENU_ENGLISH_SQL } from "../src/db/menu-english";
import { seedPickupMenu } from "../src/db/pickup-menu";
import { SCHEMA_SQL } from "../src/db/schema";
import type { PosCatalog } from "../src/lib/catalog";
import type { KitchenOrder } from "../src/lib/kitchen";
import { isMenuProduct } from "../src/lib/menu-products";

test("actualizar las bases conserva las existencias, los precios y las recetas del local", async () => {
  const db = createClient({ url: "file::memory:" });
  try {
    await db.executeMultiple(SCHEMA_SQL + MENU_ENGLISH_SQL + `
      INSERT INTO supplies (code, name, unit, current_stock, updated_at) VALUES
        ('VASO-COPA', 'Servicio', 'u', 7, 'hoy'), ('BANANO', 'Guineos', 'g', 540, 'hoy');
      INSERT INTO menu_english VALUES ('Copa a tu gusto', 'Build Your Own Cup');
    `);
    await seedPickupMenu(db, "sundae-options");
    expect((await db.execute("SELECT COUNT(*) AS total FROM products")).rows[0].total).toBe(4);
    expect((await db.execute("SELECT current_stock FROM supplies WHERE code='BANANO'")).rows[0].current_stock).toBe(540);
    expect((await db.execute("SELECT english_text FROM menu_english WHERE source_text='Copa a tu gusto'")).rows[0].english_text).toBe("Build Your Own Sundae");
    await db.executeMultiple(`
      UPDATE products SET price_cents = 380, image_url = '/mi-foto.webp' WHERE slug = 'armado-split';
      UPDATE product_recipes SET qty_required = 110 WHERE supply_id = (SELECT id FROM supplies WHERE code = 'BANANO');
      UPDATE supplies SET current_stock = 3 WHERE code = 'BARQUILLO';
      UPDATE menu_english SET english_text = 'House sundae' WHERE source_text = 'Copa a tu gusto';
    `);
    const rows = ["products", "product_recipes", "supplies", "menu_english"].map(table => "SELECT * FROM " + table + " ORDER BY rowid");
    const before = await db.batch(rows, "read");
    await seedPickupMenu(db, "sundae-options");
    const after = await db.batch(rows, "read");
    expect(after.map(result => result.rows)).toEqual(before.map(result => result.rows));
  } finally { db.close(); }
});

test("el split y el vaso incluyen una bola y cobran solo los extras elegidos", async ({ request }) => {
  await expect(await request.post("/api/auth/login", { data: { email: "admin@rosinelda.ec", password: "Admin123!" } })).toBeOK();
  const catalog: PosCatalog = await (await request.get("/api/products?activeOnly=1")).json();
  const bySlug = (slug: string) => catalog.products.find(p => p.slug === slug)!;
  const split = bySlug("armado-split");
  const cup = bySlug("armado-vaso");
  const cheese = bySlug("topping-queso");
  const wafer = bySlug("topping-barquillo");
  const vanilla = bySlug("bola-vainilla");
  expect([split, cup, cheese, wafer].some(isMenuProduct)).toBe(false);
  const inventory = async () => {
    const { supplies } = await (await request.get("/api/inventory")).json();
    return Object.fromEntries(supplies.map((s: { code: string; currentStock: number }) => [s.code, s.currentStock]));
  };
  const before = await inventory();
  const response = await request.post("/api/pickup", {
    headers: { "Idempotency-Key": randomUUID() },
    data: {
      customerName: "Mango", payment: { method: "card", testCard: "4242" },
      expectedTaxRateBps: 1500, expectedTotalCents: 834,
      items: [
        { productId: split.id, quantity: 1, expectedUnitPriceCents: 550,
          sundae: { flavorId: vanilla.id, extraFlavorIds: [vanilla.id], toppingIds: [cheese.id, wafer.id] } },
        { productId: cup.id, quantity: 1, expectedUnitPriceCents: 175,
          sundae: { flavorId: vanilla.id, extraFlavorIds: [], toppingIds: [] } },
      ],
    },
  });
  await expect(response).toBeOK();
  const receipt = await response.json();
  expect(receipt).toMatchObject({ subtotalCents: 725, totalCents: 834 });
  const { orders } = await (await request.get("/api/kitchen")).json();
  expect(orders.find((o: KitchenOrder) => o.pickupCode === receipt.pickupCode).items).toMatchObject([
    { name: split.name, notes: expect.stringContaining(cheese.name + ", " + wafer.name) },
    { name: cup.name, notes: "Incluida: " + vanilla.name },
  ]);
  const after = await inventory();
  for (const [code, used] of Object.entries({ BANANO: 120, QUESO: 20, BARQUILLO: 1, "VASO-COPA": 2, VAINILLA: 3 })) {
    expect(before[code] - after[code]).toBe(used);
  }
  const { invoices } = await (await request.get("/api/invoices", { params: { q: receipt.invoiceNumber } })).json();
  const reason = "Fin de la prueba de bases";
  await expect(await request.post("/api/invoices/" + invoices[0].id + "/void", { data: { reason } })).toBeOK();
  expect(await inventory()).toEqual(before);
});
