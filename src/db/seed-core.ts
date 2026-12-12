import fs from "node:fs";
import path from "node:path";
import { ensureDb } from "./client";
import { seedGalleryPhotos, seedProductVideos } from "./product-videos";
import { seedPickupMenu } from "./pickup-menu";
import { migrateConeRecipes } from "./cone-recipes";
import { hashPassword } from "../lib/auth";
import { computeOrderTotals, saleUnitPrice } from "../lib/money";
import { saveSaleItem } from "../lib/invoice-items";
import { offerPercentSql } from "../lib/catalog";
import { nowIso } from "../lib/time";

function loadBlobMap(): Record<string, string> {
  try {
    const mapPath = path.join(process.cwd(), "src", "db", "blob-urls.json");
    if (fs.existsSync(mapPath)) {
      return JSON.parse(fs.readFileSync(mapPath, "utf8")) as Record<string, string>;
    }
  } catch {
    // Usar ruta local fallback si blob-urls.json aún no existe
  }
  return {};
}

function img(blobMap: Record<string, string>, file: string): string {
  return blobMap[file] || `/images/products/${file}`;
}

export async function seedDatabase(): Promise<{ seeded: boolean }> {
  const db = await ensureDb();
  const blobMap = loadBlobMap();
  const now = nowIso();

  // 1. Settings iniciales (IVA 15 % Ecuador)
  const defaultSettings: Array<[string, string]> = [
    ["iva_rate_bps", "1500"],
    ["store_name", "La Rosinelda"],
    ["store_tagline", "Heladería · Frutería · Cafetería · Desde 1988"],
    ["store_ruc", "1091748800001"],
    ["store_address", "Calle Bartolomé García 3-45 y Av. Teodoro Gómez de la Torre, Ibarra, Imbabura"],
    ["store_hours", "Lunes a Domingo · 09:30 – 19:30"],
  ];
  for (const [key, value] of defaultSettings) {
    await db.execute({
      sql: `INSERT OR IGNORE INTO settings (key, value, updated_at) VALUES (?, ?, ?)`,
      args: [key, value, now],
    });
  }

  // Actualizar dirección y horario reales de Ibarra si siguen con el placeholder anterior
  await db.execute({
    sql: `UPDATE settings SET value = ?, updated_at = ? WHERE key = 'store_address' AND value = 'Av. Mariano Acosta y Teodoro Gómez, Ibarra, Imbabura'`,
    args: ["Calle Bartolomé García 3-45 y Av. Teodoro Gómez de la Torre, Ibarra, Imbabura", now],
  });
  await db.execute({
    sql: `UPDATE settings SET value = ?, updated_at = ? WHERE key = 'store_hours' AND value = 'Lunes a Domingo · 10:00 – 21:00'`,
    args: ["Lunes a Domingo · 09:30 – 19:30", now],
  });

  // 2. Usuarios por rol
  await db.execute({
    sql: `INSERT OR IGNORE INTO users (name, email, password_hash, role, active, created_at)
          VALUES (?, ?, ?, 'admin', 1, ?)`,
    args: ["Administrador Rosinelda", "admin@rosinelda.ec", hashPassword("Admin123!"), now],
  });
  await db.execute({
    sql: `INSERT OR IGNORE INTO users (name, email, password_hash, role, active, created_at)
          VALUES (?, ?, ?, 'cashier', 1, ?)`,
    args: ["Cajero Turno Día", "cajero@rosinelda.ec", hashPassword("Cajero123!"), now],
  });

  // 3. Insumos iniciales (2 deliberadamente bajos para mostrar alertas reales)
  const suppliesSeed = [
    { code: "BASE-CREMA", name: "Base crema láctea artesanal", unit: "ml", stock: 9500, min: 2000, cost: 2 },
    { code: "PULPA-MORA", name: "Pulpa de mora andina", unit: "g", stock: 4800, min: 1000, cost: 3 },
    { code: "PULPA-MANGO", name: "Pulpa de mango tropical", unit: "g", stock: 260, min: 450, cost: 3 }, // Stock bajo intencional
    { code: "CHOCO-ECU", name: "Cacao ecuatoriano 70 %", unit: "g", stock: 3600, min: 800, cost: 4 },
    { code: "FRESA-FRESCA", name: "Fresas frescas seleccionadas", unit: "g", stock: 320, min: 600, cost: 3 }, // Stock bajo intencional
    { code: "FRUTA-MIX", name: "Fruta picada mixta del día", unit: "g", stock: 6400, min: 1200, cost: 2 },
    { code: "DURAZNO-ALM", name: "Durazno en mitades", unit: "g", stock: 2800, min: 600, cost: 3 },
    { code: "CONO-ART", name: "Cono barquillo crocante", unit: "u", stock: 120, min: 25, cost: 18 },
    { code: "VASO-COPA", name: "Vaso / copa de servicio", unit: "u", stock: 180, min: 30, cost: 12 },
    { code: "CHANTILLY", name: "Crema chantilly batida", unit: "ml", stock: 3500, min: 700, cost: 2 },
    { code: "TOPPING-MIX", name: "Chispas, coulis y crocantes", unit: "g", stock: 2600, min: 500, cost: 3 },
    { code: "CAFE-ESPR", name: "Café espresso molido", unit: "g", stock: 2200, min: 400, cost: 4 },
    { code: "MASA-WAFFLE", name: "Premezcla artesanal waffle/crepe", unit: "g", stock: 4200, min: 900, cost: 2 },
    { code: "LECHE-FRESCA", name: "Leche fresca / condensada", unit: "ml", stock: 6000, min: 1500, cost: 1 },
  ] as const;

  for (const s of suppliesSeed) {
    await db.execute({
      sql: `INSERT OR IGNORE INTO supplies (code, name, unit, current_stock, min_stock, cost_cents, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
      args: [s.code, s.name, s.unit, s.stock, s.min, s.cost, now],
    });
  }

  const supplyRows = await db.execute("SELECT id, code FROM supplies");
  const supplyIdByCode = new Map<string, number>();
  for (const r of supplyRows.rows) {
    supplyIdByCode.set(String(r.code), Number(r.id));
  }

  // 4. Catálogo completo con 20 productos en las 6 categorías
  const productsSeed: Array<{
    slug: string;
    name: string;
    category: string;
    description: string;
    priceCents: number;
    file: string;
    featured: number;
    recipe: Array<[string, number]>;
  }> = [
    {
      slug: "copa-rosinelda",
      name: "Copa Rosinelda",
      category: "copas",
      description: "Nuestra copa insignia desde 1988 con crema artesanal, mora y fruta fresca.",
      priceCents: 450,
      file: "copa_rosinelda.webp",
      featured: 1,
      recipe: [["BASE-CREMA", 150], ["PULPA-MORA", 60], ["FRUTA-MIX", 80], ["CHANTILLY", 40], ["VASO-COPA", 1]],
    },
    {
      slug: "copa-tropical",
      name: "Copa Tropical",
      category: "copas",
      description: "Helado cremoso con fruta tropical picada, durazno y toque cítrico.",
      priceCents: 425,
      file: "copa_tropical.webp",
      featured: 1,
      recipe: [["BASE-CREMA", 140], ["FRUTA-MIX", 100], ["CHANTILLY", 35], ["VASO-COPA", 1]],
    },
    {
      slug: "copa-amor",
      name: "Copa Amor",
      category: "copas",
      description: "Combinación dulce de frutos rojos, helado de crema y salsa artesanal.",
      priceCents: 475,
      file: "copa_amor.webp",
      featured: 0,
      recipe: [["BASE-CREMA", 150], ["PULPA-MORA", 50], ["TOPPING-MIX", 30], ["CHANTILLY", 45], ["VASO-COPA", 1]],
    },
    {
      slug: "copa-frisky",
      name: "Copa Frisky",
      category: "copas",
      description: "Capas de gelatina, fruta picada, queso rallado y doble porción de helado.",
      priceCents: 400,
      file: "copa_frisky.webp",
      featured: 1,
      recipe: [["BASE-CREMA", 130], ["FRUTA-MIX", 110], ["PULPA-MORA", 40], ["VASO-COPA", 1]],
    },
    {
      slug: "copa-mix",
      name: "Copa Mix",
      category: "copas",
      description: "Tres bolas a elección acompañadas de barquillo, crema y toppings.",
      priceCents: 425,
      file: "copa_mix.webp",
      featured: 0,
      recipe: [["BASE-CREMA", 160], ["CHOCO-ECU", 35], ["TOPPING-MIX", 25], ["VASO-COPA", 1]],
    },
    {
      slug: "copa-payaso",
      name: "Copa Payaso",
      category: "copas",
      description: "Clásica copa divertida con chispas dulces, crema batida y cono crocante.",
      priceCents: 375,
      file: "copa_payaso.webp",
      featured: 0,
      recipe: [["BASE-CREMA", 120], ["TOPPING-MIX", 35], ["CHANTILLY", 35], ["CONO-ART", 1]],
    },
    {
      slug: "banana-split",
      name: "Banana Split Clásico",
      category: "copas",
      description: "Tres bolas de helado tradicional sobre banano maduro, crema y chocolate.",
      priceCents: 490,
      file: "banana_split.webp",
      featured: 1,
      recipe: [["BASE-CREMA", 160], ["CHOCO-ECU", 40], ["CHANTILLY", 50], ["TOPPING-MIX", 30], ["VASO-COPA", 1]],
    },
    {
      slug: "bola-mora-andina",
      name: "Porción Mora Andina",
      category: "sabores",
      description: "Sabor artesanal 100 % natural preparado con mora fresca de Imbabura.",
      priceCents: 150,
      file: "sabor_mora_mango.webp",
      featured: 1,
      recipe: [["BASE-CREMA", 80], ["PULPA-MORA", 45]],
    },
    {
      slug: "bola-mango-maracuya",
      name: "Porción Mango Tropical",
      category: "sabores",
      description: "Sabor cremoso de mango maduro seleccionado con pulpa natural.",
      priceCents: 150,
      file: "sabor_mora_mango.webp",
      featured: 0,
      recipe: [["BASE-CREMA", 80], ["PULPA-MANGO", 45]],
    },
    {
      slug: "heladito-de-palo",
      name: "Heladito de Palo Tradicional",
      category: "sabores",
      description: "Paleta artesanal de crema o fruta natural hecha en casa.",
      priceCents: 125,
      file: "helados_palo.webp",
      featured: 1,
      recipe: [["BASE-CREMA", 70], ["LECHE-FRESCA", 40]],
    },
    {
      slug: "cono-artesanal-doble",
      name: "Cono Artesanal Doble",
      category: "conos",
      description: "Barquillo crocante recién hecho con dos bolas generosas de helado.",
      priceCents: 275,
      file: "cono_artesanal.webp",
      featured: 1,
      recipe: [["CONO-ART", 1]],
    },
    {
      slug: "cono-sencillo",
      name: "Cono Clásico Sencillo",
      category: "conos",
      description: "Un clásico de paseo con una bola cremosa a tu elección.",
      priceCents: 175,
      file: "cono-sencillo.webp",
      featured: 0,
      recipe: [["CONO-ART", 1]],
    },
    {
      slug: "topping-chantilly-coulis",
      name: "Topping Chantilly y Mora",
      category: "toppings",
      description: "Porción extra de crema batida fresca y salsa casera de frutos rojos.",
      priceCents: 85,
      file: "toppings_bar.webp",
      featured: 0,
      recipe: [["CHANTILLY", 40], ["PULPA-MORA", 25]],
    },
    {
      slug: "topping-chispas-cacao",
      name: "Topping Cacao y Crocantes",
      category: "toppings",
      description: "Ralladura de cacao ecuatoriano, galleta triturada y chispas.",
      priceCents: 95,
      file: "toppings_bar.webp",
      featured: 0,
      recipe: [["TOPPING-MIX", 30], ["CHOCO-ECU", 20]],
    },
    {
      slug: "affogato-rosinelda",
      name: "Affogato de la Casa",
      category: "bebidas",
      description: "Shot de espresso recién pasado sobre helado cremoso de vainilla.",
      priceCents: 325,
      file: "affogato.webp",
      featured: 1,
      recipe: [["CAFE-ESPR", 18], ["BASE-CREMA", 85], ["VASO-COPA", 1]],
    },
    {
      slug: "latte-frio",
      name: "Latte Frío Artesanal",
      category: "bebidas",
      description: "Café frío cremoso con leche fresca y espuma ligera.",
      priceCents: 295,
      file: "late_frio.webp",
      featured: 0,
      recipe: [["CAFE-ESPR", 16], ["LECHE-FRESCA", 180], ["VASO-COPA", 1]],
    },
    {
      slug: "granizado-sabores",
      name: "Granizado de Sabores",
      category: "bebidas",
      description: "Refrescante granizado tradicional con jarabes frutales de la casa.",
      priceCents: 250,
      file: "granizados_sabores.webp",
      featured: 0,
      recipe: [["PULPA-MORA", 40], ["VASO-COPA", 1]],
    },
    {
      slug: "frozen-frutal",
      name: "Frozen Frutal 100 % Natural",
      category: "bebidas",
      description: "Batido frutal helado con mora natural sin preservantes.",
      priceCents: 300,
      file: "frozen_sabores.webp",
      featured: 0,
      recipe: [["PULPA-MORA", 85], ["LECHE-FRESCA", 90], ["VASO-COPA", 1]],
    },
    {
      slug: "ensalada-frutas",
      name: "Ensalada de Frutas",
      category: "postres",
      description: "Fruta fresca picada del día, queso, crema y bola de helado natural.",
      priceCents: 395,
      file: "ensalada_frutas.webp",
      featured: 1,
      recipe: [["FRUTA-MIX", 180], ["BASE-CREMA", 75], ["CHANTILLY", 30], ["VASO-COPA", 1]],
    },
    {
      slug: "waffle-fresas-helado",
      name: "Waffle con Helado",
      category: "postres",
      description: "Waffle tibio dorado servido con fruta fresca, chantilly y bola de helado.",
      priceCents: 480,
      file: "waffles.webp",
      featured: 1,
      recipe: [["MASA-WAFFLE", 140], ["BASE-CREMA", 85], ["CHANTILLY", 35], ["TOPPING-MIX", 20]],
    },
    {
      slug: "crepe-frutas",
      name: "Crepe Dulce de Frutas",
      category: "postres",
      description: "Crepe suave relleno con crema pastelera, frutas frescas y helado.",
      priceCents: 450,
      file: "crepes.webp",
      featured: 0,
      recipe: [["MASA-WAFFLE", 110], ["FRUTA-MIX", 90], ["BASE-CREMA", 70]],
    },
    {
      slug: "duraznos-con-crema",
      name: "Duraznos con Crema",
      category: "postres",
      description: "Duraznos seleccionados bañados en crema batida fresca de la casa.",
      priceCents: 350,
      file: "duraznos_con_crema.webp",
      featured: 0,
      recipe: [["DURAZNO-ALM", 140], ["CHANTILLY", 70], ["VASO-COPA", 1]],
    },
    {
      slug: "fresas-con-crema",
      name: "Fresas con Crema",
      category: "postres",
      description: "Fresas frescas de temporada con nuestra clásica crema dulce.",
      priceCents: 350,
      file: "fresas_con_crema.webp",
      featured: 0,
      recipe: [["FRESA-FRESCA", 130], ["CHANTILLY", 75], ["VASO-COPA", 1]],
    },
  ];

  for (const p of productsSeed) {
    const url = img(blobMap, p.file);
    await db.execute({
      sql: `INSERT INTO products (slug, name, category, description, price_cents, image_url, active, featured, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
            ON CONFLICT(slug) DO UPDATE SET
              image_url = excluded.image_url
              WHERE products.image_url = '' OR products.image_url = ?`,
      args: [p.slug, p.name, p.category, p.description, p.priceCents, url, p.featured, now, now, `/images/products/${p.file}`],
    });
  }

  await seedProductVideos(db);
  await seedGalleryPhotos(db);
  await seedPickupMenu(db);
  const prodRows = await db.execute("SELECT id, slug, price_cents, name FROM products");
  const productBySlug = new Map<string, { id: number; priceCents: number; name: string }>();
  for (const r of prodRows.rows) {
    productBySlug.set(String(r.slug), {
      id: Number(r.id),
      priceCents: Number(r.price_cents),
      name: String(r.name),
    });
  }

  for (const p of productsSeed) {
    const prod = productBySlug.get(p.slug);
    if (!prod) continue;
    const existingRecipes = await db.execute({
      sql: "SELECT COUNT(*) as cnt FROM product_recipes WHERE product_id = ?",
      args: [prod.id],
    });
    if (Number(existingRecipes.rows[0]?.cnt || 0) === 0) {
      for (const [code, qty] of p.recipe) {
        const sId = supplyIdByCode.get(code);
        if (!sId) continue;
        await db.execute({
          sql: `INSERT OR IGNORE INTO product_recipes (product_id, supply_id, qty_required) VALUES (?, ?, ?)`,
          args: [prod.id, sId, qty],
        });
      }
    }
  }

  await migrateConeRecipes(db);

  // 5. Promociones públicas
  const promoCheck = await db.execute("SELECT COUNT(*) as cnt FROM promotions");
  if (Number(promoCheck.rows[0]?.cnt || 0) === 0) {
    const copaRosineldId = productBySlug.get("copa-rosinelda")?.id ?? null;
    const conoId = productBySlug.get("cono-artesanal-doble")?.id ?? null;
    const waffleId = productBySlug.get("waffle-fresas-helado")?.id ?? null;
    const promos = [
      {
        title: "Cono Artesanal Doble",
        subtitle: "El descuento se aplica automáticamente al cono doble en caja.",
        badge: "CONO DE LA CASA",
        discount: 20,
        productId: conoId,
        file: "cono_artesanal.webp",
      },
      {
        title: "Tradición Copa Rosinelda",
        subtitle: "Nuestra receta insignia desde 1988 con fruta fresca del día y chantilly.",
        badge: "DESDE 1988",
        discount: 10,
        productId: copaRosineldId,
        file: "copa_rosinelda.webp",
      },
      {
        title: "Tarde de Waffle y Café",
        subtitle: "El descuento se aplica al waffle. Puedes añadir un affogato a precio de carta.",
        badge: "COMBO TARDE",
        discount: 15,
        productId: waffleId,
        file: "waffles.webp",
      },
    ];
    for (const pr of promos) {
      await db.execute({
        sql: `INSERT INTO promotions (title, subtitle, badge, discount_percent, product_id, image_url, active, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, 1, ?)`,
        args: [pr.title, pr.subtitle, pr.badge, pr.discount, pr.productId, img(blobMap, pr.file), now],
      });
    }
  }

  // Corregir únicamente la oferta de ejemplo de la primera versión.
  await db.execute({
    sql: `UPDATE promotions SET title = ?, subtitle = ?, badge = ?, updated_at = ?
          WHERE title = ? AND subtitle = ? AND badge = ? AND discount_percent = 20
            AND product_id = (SELECT id FROM products WHERE slug = 'cono-artesanal-doble')`,
    args: [
      "Cono Artesanal Doble", "El descuento se aplica automáticamente al cono doble en caja.", "CONO DE LA CASA", now,
      "2x1 en Cono Artesanal Doble", "Todos los jueves en nuestro local de Ibarra con sabores 100 % naturales.", "JUEVES DE CONOS",
    ],
  });

  // 6. Secuencia inicial de facturación
  await db.execute({
    sql: `INSERT OR IGNORE INTO sequences (name, current_value) VALUES ('invoice_seq', 0)`,
    args: [],
  });

  // 7. Ventas iniciales reales del día si la base está nueva
  const salesCheck = await db.execute("SELECT COUNT(*) as cnt FROM sales");
  let seededSales = false;
  if (Number(salesCheck.rows[0]?.cnt || 0) === 0) {
    seededSales = true;
    const usersRes = await db.execute("SELECT id, email FROM users");
    const cashierId =
      Number(usersRes.rows.find((u) => u.email === "cajero@rosinelda.ec")?.id) ||
      Number(usersRes.rows[0]?.id);

    const demoOrders: Array<{
      method: "cash" | "card" | "transfer";
      customerName: string;
      customerId: string;
      reference: string;
      last4: string;
      slugs: Array<[string, number]>;
      minutesAgo: number;
    }> = [
      {
        method: "cash",
        customerName: "Consumidor final",
        customerId: "9999999999999",
        reference: "",
        last4: "",
        slugs: [["copa-rosinelda", 2], ["affogato-rosinelda", 1]],
        minutesAgo: 95,
      },
      {
        method: "card",
        customerName: "María Fernanda León",
        customerId: "1003489210",
        reference: "AUT-842109",
        last4: "4242",
        slugs: [["waffle-fresas-helado", 1], ["copa-frisky", 1]],
        minutesAgo: 45,
      },
      {
        method: "transfer",
        customerName: "Carlos Andrés Viteri",
        customerId: "1002918345001",
        reference: "TRF-902418",
        last4: "",
        slugs: [["ensalada-frutas", 2], ["banana-split", 1]],
        minutesAgo: 18,
      },
    ];

    const priced = await db.execute(`SELECT id, ${offerPercentSql} AS percent FROM products`);
    const offers = new Map(priced.rows.map(row => [Number(row.id), Number(row.percent)]));
    for (const order of demoOrders) {
      const lines = order.slugs.flatMap(([slug, quantity]) => {
        const p = productBySlug.get(slug);
        if (!p) return [];
        const offerPercent = offers.get(p.id) ?? 0;
        const unitPriceCents = saleUnitPrice({ priceCents: p.priceCents, offerPercent });
        return [{ productId: p.id, name: p.name, quantity, listUnitPriceCents: p.priceCents,
          offerPercent, unitPriceCents, lineTotalCents: unitPriceCents * quantity, notes: "" }];
      });

      const totals = computeOrderTotals({
        lines,
        discountType: "none",
        discountValue: 0,
        taxRateBps: 1500,
      });
      const ts = new Date(Date.now() - order.minutesAgo * 60 * 1000).toISOString();

      const tx = await db.transaction("write");
      try {
        const saleRes = await tx.execute({
          sql: `INSERT INTO sales (cashier_id, customer_name, customer_id_number, customer_email, subtotal_cents, discount_cents, tax_rate_bps, tax_cents, total_cents, payment_method, status, kitchen_status, created_at)
                VALUES (?, ?, ?, '', ?, ?, 1500, ?, ?, ?, 'completed', 'delivered', ?)`,
          args: [
            cashierId,
            order.customerName,
            order.customerId,
            totals.subtotalCents,
            totals.discountCents,
            totals.taxCents,
            totals.totalCents,
            order.method,
            ts,
          ],
        });
        const saleId = Number(saleRes.lastInsertRowid);

        const seqRow = await tx.execute("SELECT current_value FROM sequences WHERE name = 'invoice_seq'");
        const nextSeq = Number(seqRow.rows[0]?.current_value || 0) + 1;
        await tx.execute({
          sql: "UPDATE sequences SET current_value = ? WHERE name = 'invoice_seq'",
          args: [nextSeq],
        });
        const invoiceNumber = `001-001-${String(nextSeq).padStart(9, "0")}`;

        const invRes = await tx.execute({
          sql: `INSERT INTO invoices (invoice_number, sale_id, customer_name, customer_id_number, customer_email, subtotal_cents, discount_cents, tax_rate_bps, tax_cents, total_cents, payment_method, status, issued_at)
                VALUES (?, ?, ?, ?, '', ?, ?, 1500, ?, ?, ?, 'issued', ?)`,
          args: [
            invoiceNumber,
            saleId,
            order.customerName,
            order.customerId,
            totals.subtotalCents,
            totals.discountCents,
            totals.taxCents,
            totals.totalCents,
            order.method,
            ts,
          ],
        });
        const invoiceId = Number(invRes.lastInsertRowid);

        const received = order.method === "cash" ? totals.totalCents + 500 : null;
        const change = order.method === "cash" ? 500 : null;
        await tx.execute({
          sql: `INSERT INTO payments (sale_id, cashier_id, method, amount_cents, received_cents, change_cents, reference, card_last4, status, rejection_reason, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'approved', '', ?)`,
          args: [saleId, cashierId, order.method, totals.totalCents, received, change, order.reference, order.last4, ts],
        });

        const consumeMap = new Map<number, number>();
        for (const line of lines) {
          await saveSaleItem(tx, saleId, line);
          const recRows = await tx.execute({
            sql: "SELECT supply_id, qty_required FROM product_recipes WHERE product_id = ?",
            args: [line.productId],
          });
          for (const rr of recRows.rows) {
            const sId = Number(rr.supply_id);
            const qtyConsumed = Number(rr.qty_required) * line.quantity;
            consumeMap.set(sId, (consumeMap.get(sId) || 0) + qtyConsumed);
          }
        }

        for (const [supplyId, qty] of consumeMap.entries()) {
          const sRow = await tx.execute({
            sql: "SELECT current_stock FROM supplies WHERE id = ?",
            args: [supplyId],
          });
          const before = Number(sRow.rows[0]?.current_stock || 0);
          const after = Math.max(0, before - qty);
          await tx.execute({
            sql: "UPDATE supplies SET current_stock = ?, updated_at = ? WHERE id = ?",
            args: [after, ts, supplyId],
          });
          await tx.execute({
            sql: "INSERT INTO sale_consumptions (sale_id, supply_id, qty_consumed) VALUES (?, ?, ?)",
            args: [saleId, supplyId, qty],
          });
          await tx.execute({
            sql: `INSERT INTO inventory_movements (supply_id, movement_type, qty_delta, stock_before, stock_after, invoice_id, user_id, note, created_at)
                  VALUES (?, 'sale_out', ?, ?, ?, ?, ?, ?, ?)`,
            args: [supplyId, -qty, before, after, invoiceId, cashierId, `Salida por factura ${invoiceNumber}`, ts],
          });
        }

        await tx.commit();
      } catch (err) {
        await tx.rollback();
        throw err;
      } finally {
        tx.close();
      }
    }

    // 1 intento de pago con tarjeta rechazado de ejemplo (sin venta ni factura)
    await db.execute({
      sql: `INSERT INTO payments (sale_id, cashier_id, method, amount_cents, received_cents, change_cents, reference, card_last4, status, rejection_reason, created_at)
            VALUES (NULL, ?, 'card', 950, NULL, NULL, 'REJ-TEST-0002', '0002', 'rejected', 'Tarjeta rechazada por regla de prueba (fondos insuficientes)', ?)`,
      args: [cashierId, new Date(Date.now() - 32 * 60 * 1000).toISOString()],
    });
  }

  // 6. Consulta inicial de cliente para demostrar atención y seguimiento en Panel
  const ticketCheck = await db.execute("SELECT COUNT(*) AS cnt FROM support_tickets");
  if (Number(ticketCheck.rows[0]?.cnt || 0) === 0) {
    await db.execute({
      sql: `INSERT INTO support_tickets (customer_name, customer_email, subject, message, ai_context, status, email_sent, created_at)
            VALUES (?, ?, ?, ?, ?, 'open', 0, ?)`,
      args: [
        "María Fernanda Andrade",
        "mafe.andrade@ejemplo.ec",
        "Reserva familiar para 25 copas en Ibarra",
        "Hola, quisiéramos cotizar 25 Copas Rosinelda y 10 Waffles para el sábado a las 16:00.",
        "Derivado desde Rosi Asistente por solicitud de evento grupal.",
        now,
      ],
    });
  }

  return { seeded: seededSales };
}
