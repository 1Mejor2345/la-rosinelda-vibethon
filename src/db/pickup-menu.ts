import type { Client, InStatement } from "@libsql/client";
import { editorialFilms } from "../lib/editorial-films";
import photos from "./blob-urls.json";
import type { ProductCategory } from "./schema";

function catalogPhoto(file: string) {
  return (photos as Record<string, string>)[file] ?? "/images/products/" + file;
}

type MenuAddition = {
  slug: string;
  category: ProductCategory;
  name: [string, string];
  description: [string, string];
  price: number;
  photo: string;
  recipe: [string, number][];
};

// The album documents the dishes. Prices and ingredient quantities are the
// editable demonstration menu, as with the other dishes in seed-core.
const additions: MenuAddition[] = [
  {
    slug: "desayunos", category: "postres", name: ["Desayuno de la casa", "House Breakfast"],
    description: ["Huevos, pan y queso con café y un vaso de jugo.", "Eggs, bread and cheese with coffee and a glass of juice."],
    price: 425, photo: photos["desayuno.webp"],
    recipe: [["HUEVO", 2], ["PAN", 2], ["QUESO", 30], ["CAFE-ESPR", 9], ["FRUTA-MIX", 90]],
  },
  {
    slug: "sanduches", category: "postres", name: ["Sánduche tostado", "Toasted Sandwich"],
    description: ["Sánduche tostado servido en dos mitades, con aceitunas y chips.", "A toasted sandwich served in halves with olives and chips."],
    price: 350, photo: photos["sanduches.webp"],
    recipe: [["PAN", 2], ["QUESO", 35], ["GUARNICION", 1]],
  },
  {
    slug: "mocaccino", category: "bebidas", name: ["Mocaccino", "Mochaccino"],
    description: ["Café con chocolate y una capa de espuma de leche.", "Coffee with chocolate and a layer of milk foam."],
    price: 275, photo: catalogPhoto("mocaccino-carta.webp"),
    recipe: [["CAFE-ESPR", 9], ["CHOCO-ECU", 12], ["LECHE-FRESCA", 120], ["VASO-COPA", 1]],
  },
  {
    slug: "granizado-natural", category: "bebidas", name: ["Granizado natural", "Fresh Fruit Slush"],
    description: ["Granizado de fruta con fresas y crema.", "Crushed ice and fruit topped with strawberries and cream."],
    price: 325, photo: photos["granizado_natural.webp"],
    recipe: [["FRUTA-MIX", 90], ["FRESA-FRESCA", 15], ["CHANTILLY", 20], ["VASO-COPA", 1]],
  },
  {
    slug: "armado-cono", category: "conos", name: ["Cono a tu gusto", "Build Your Own Cone"],
    description: ["Barquillo crocante con una bola a elección incluida.", "A crunchy cone with your choice of one scoop included."],
    price: 175, photo: photos["cono_artesanal.webp"], recipe: [["CONO-ART", 1]],
  },
  {
    slug: "armado-copa", category: "copas", name: ["Copa a tu gusto", "Build Your Own Cup"],
    description: ["Copa con una bola a elección incluida.", "An ice cream cup with your choice of one scoop included."],
    price: 200, photo: photos["sabor_mora_mango.webp"], recipe: [["VASO-COPA", 1]],
  },
  {
    slug: "bola-vainilla", category: "sabores", name: ["Porción Vainilla", "Vanilla"],
    description: ["Una bola de helado cremoso de vainilla.", "One scoop of creamy vanilla ice cream."],
    price: 150, photo: catalogPhoto("porcion-vainilla.webp"), recipe: [["BASE-CREMA", 80], ["VAINILLA", 1]],
  },
  {
    slug: "bola-chocolate", category: "sabores", name: ["Porción Chocolate", "Chocolate"],
    description: ["Una bola de helado con cacao ecuatoriano.", "One scoop of ice cream made with Ecuadorian cocoa."],
    price: 150, photo: catalogPhoto("porcion-chocolate.webp"), recipe: [["BASE-CREMA", 80], ["CHOCO-ECU", 15]],
  },
  {
    slug: "topping-fresa", category: "toppings", name: ["Topping Fresas", "Fresh Strawberries"],
    description: ["Fresas frescas en trozos para acompañar tu helado.", "Fresh strawberry pieces for your ice cream."],
    price: 65, photo: catalogPhoto("porcion-fresas.webp"), recipe: [["FRESA-FRESCA", 30]],
  },
  {
    slug: "topping-banano", category: "toppings", name: ["Topping Banano", "Banana Slices"],
    description: ["Rodajas de banano para acompañar tu helado.", "Sliced banana for your ice cream."],
    price: 50, photo: catalogPhoto("porcion-banano.webp"), recipe: [["BANANO", 40]],
  },
];

export async function seedPickupMenu(db: Client) {
  const now = new Date().toISOString();
  const batch: InStatement[] = [];
  const supplies = [
    ["HUEVO", "Huevos", "u", 80, 15, 15], ["PAN", "Pan para desayuno y sánduches", "u", 120, 20, 10],
    ["QUESO", "Queso fresco", "g", 2500, 350, 1], ["GUARNICION", "Porción de lechuga, aceitunas y chips", "u", 40, 8, 30],
    ["VAINILLA", "Extracto de vainilla", "ml", 250, 30, 2], ["BANANO", "Banano maduro", "g", 1800, 300, 1],
  ];
  for (const supply of supplies) {
    batch.push({ sql: `INSERT INTO supplies (code, name, unit, current_stock, min_stock, cost_cents, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(code) DO NOTHING`, args: [...supply, now] });
  }
  for (const p of additions) {
    // Only attach recipes and media to a SKU created in this run. Re-running
    // the migration must preserve stock levels and staff edits, even removals.
    batch.push({ sql: `INSERT INTO products (slug, name, category, description, price_cents, image_url, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(slug) DO NOTHING`,
      args: [p.slug, p.name[0], p.category, p.description[0], p.price, p.photo, now, now] });
    for (const [code, quantity] of p.recipe) {
      batch.push({ sql: `INSERT INTO product_recipes (product_id, supply_id, qty_required)
        SELECT id, (SELECT id FROM supplies WHERE code = ?), ? FROM products WHERE slug = ? AND created_at = ?
        ON CONFLICT(product_id,supply_id) DO NOTHING`, args: [code, quantity, p.slug, now] });
    }
    const film = editorialFilms.find(f => f.id === p.slug);
    if (film) batch.push({ sql: `INSERT INTO product_videos (product_id, url)
      SELECT id, ? FROM products WHERE slug = ? AND created_at = ? ON CONFLICT(product_id) DO NOTHING`, args: [film.src, p.slug, now] });
    if (p.slug === "sanduches") batch.push({ sql: `INSERT INTO product_gallery_media (product_id, position, kind, url)
      SELECT id, 1, 'photo', ? FROM products WHERE slug = ? AND created_at = ? ON CONFLICT DO NOTHING`, args: [catalogPhoto("sanduches-detalle.webp"), p.slug, now] });
    for (const pair of [p.name, p.description]) {
      batch.push({ sql: "INSERT OR IGNORE INTO menu_english (source_text, english_text) VALUES (?, ?)", args: pair });
    }
  }
  // These four demo SKUs used to share wide photos of several ingredients.
  // Keep any photography the team has already replaced in the admin panel.
  for (const [slug, oldFile, file] of [
    ["bola-mora-andina", "sabor_mora_mango.webp", "porcion-mora.webp"],
    ["bola-mango-maracuya", "sabor_mora_mango.webp", "porcion-mango.webp"],
    ["topping-chispas-cacao", "toppings_bar.webp", "porcion-cacao.webp"],
    ["topping-chantilly-coulis", "toppings_bar.webp", "porcion-chantilly.webp"],
  ]) {
    batch.push({ sql: "UPDATE products SET image_url = ?, updated_at = ? WHERE slug = ? AND image_url IN (?, ?)",
      args: [catalogPhoto(file), now, slug, catalogPhoto(oldFile), "/images/products/" + oldFile] });
  }
  await db.batch(batch, "write");
}
