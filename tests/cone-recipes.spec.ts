import { createClient } from "@libsql/client";
import { expect, test } from "@playwright/test";
import { migrateConeRecipes } from "../src/db/cone-recipes";

test("la migración de conos respeta recetas, stock y fotos editadas y se puede repetir", async () => {
  const db = createClient({ url: "file::memory:" });
  try {
    await db.executeMultiple(`
      CREATE TABLE settings(key TEXT PRIMARY KEY, value TEXT, updated_at TEXT);
      CREATE TABLE products(id INTEGER PRIMARY KEY, slug TEXT, image_url TEXT, updated_at TEXT);
      CREATE TABLE supplies(id INTEGER PRIMARY KEY, code TEXT, current_stock INTEGER);
      CREATE TABLE product_recipes(product_id INTEGER, supply_id INTEGER, qty_required INTEGER, PRIMARY KEY(product_id, supply_id));
      INSERT INTO products VALUES (1,'cono-sencillo','/imagen-del-local.webp','hoy'),
        (2,'cono-artesanal-doble','/cono.webp','hoy'), (3,'mocaccino','/escenas/editorial/posters/mocaccino.webp','hoy');
      INSERT INTO supplies VALUES (1,'CONO-ART',70), (2,'BASE-CREMA',12000), (3,'PULPA-MORA',6000);
      INSERT INTO product_recipes VALUES (1,1,1), (1,2,90), (2,1,1), (2,2,130), (2,3,40);
    `);
    const stock = await db.execute("SELECT * FROM supplies ORDER BY id");
    const [initial] = await migrateConeRecipes(db);
    expect(initial.rowsAffected).toBe(2);
    await expect(db.execute("SELECT product_id, supply_id, qty_required FROM product_recipes ORDER BY 1,2"))
      .resolves.toMatchObject({ rows: [
        { product_id: 1, supply_id: 1, qty_required: 1 }, { product_id: 1, supply_id: 2, qty_required: 90 },
        { product_id: 2, supply_id: 1, qty_required: 1 },
      ] });
    expect((await db.execute("SELECT image_url FROM products WHERE id=1")).rows[0].image_url).toBe("/imagen-del-local.webp");
    expect((await db.execute("SELECT image_url FROM products WHERE id=3")).rows[0].image_url).toMatch(/mocaccino-carta\.webp$/);
    await db.execute("UPDATE products SET image_url='/images/products/cono_artesanal.webp' WHERE id=1");
    await db.execute("UPDATE products SET image_url='/mi-foto.webp' WHERE id=3");
    const [repeated] = await migrateConeRecipes(db);
    expect(repeated.rowsAffected).toBe(0);
    expect((await db.execute("SELECT image_url FROM products WHERE id=1")).rows[0].image_url).toMatch(/cono-sencillo\.webp$/);
    expect((await db.execute("SELECT image_url FROM products WHERE id=3")).rows[0].image_url).toBe("/mi-foto.webp");
    expect((await db.execute("SELECT * FROM supplies ORDER BY id")).rows).toEqual(stock.rows);
  } finally { db.close(); }
});
