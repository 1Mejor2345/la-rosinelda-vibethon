export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- Public channels verified by the municipal tourism directory and the shop's Facebook page.
INSERT OR IGNORE INTO settings (key, value, updated_at) VALUES
  ('store_facebook', 'https://www.facebook.com/rosineldaec', CURRENT_TIMESTAMP),
  ('store_instagram', 'https://www.instagram.com/rosinelda_ec/', CURRENT_TIMESTAMP),
  ('store_contact_email', 'artisanrosinelda@gmail.com', CURRENT_TIMESTAMP),
  ('store_phone', '+593 6 264 0108', CURRENT_TIMESTAMP);
UPDATE settings SET value = '+593 6 264 0108', updated_at = CURRENT_TIMESTAMP
WHERE key = 'store_phone' AND value = '(06) 295-1988 · +593 99 000 1988 (demo)';

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'cashier')),
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('sabores', 'conos', 'copas', 'toppings', 'bebidas', 'postres')),
  description TEXT NOT NULL DEFAULT '',
  price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
  image_url TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  featured INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS product_videos (
  product_id INTEGER PRIMARY KEY REFERENCES products(id) ON DELETE CASCADE,
  url TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS product_gallery_media (
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  position INTEGER NOT NULL CHECK (position > 0),
  kind TEXT NOT NULL CHECK (kind IN ('photo', 'video')),
  url TEXT NOT NULL,
  PRIMARY KEY (product_id, position),
  UNIQUE (product_id, url)
);

CREATE TABLE IF NOT EXISTS supplies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  unit TEXT NOT NULL CHECK (unit IN ('g', 'ml', 'u')),
  current_stock REAL NOT NULL DEFAULT 0 CHECK (current_stock >= 0),
  min_stock REAL NOT NULL DEFAULT 0 CHECK (min_stock >= 0),
  cost_cents INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS product_recipes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  supply_id INTEGER NOT NULL REFERENCES supplies(id) ON DELETE RESTRICT,
  qty_required REAL NOT NULL CHECK (qty_required > 0),
  UNIQUE(product_id, supply_id)
);

CREATE TABLE IF NOT EXISTS promotions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  badge TEXT NOT NULL,
  discount_percent INTEGER NOT NULL DEFAULT 0 CHECK (discount_percent >= 0 AND discount_percent <= 100),
  product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
  image_url TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL
);

-- Only update the original demo descriptions. Preserve promotions edited by the shop.
UPDATE promotions SET subtitle = 'El descuento se aplica automáticamente al cono doble en caja.',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE product_id = (SELECT id FROM products WHERE slug = 'cono-artesanal-doble')
  AND title = 'Cono Artesanal Doble' AND badge = 'CONO DE LA CASA' AND discount_percent = 20
  AND subtitle = 'Pide el descuento en caja al elegir tu cono doble.';

UPDATE promotions SET subtitle = 'El descuento se aplica al waffle. Puedes añadir un affogato a precio de carta.',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE product_id = (SELECT id FROM products WHERE slug = 'waffle-fresas-helado')
  AND title = 'Tarde de Waffle y Café' AND badge = 'COMBO TARDE' AND discount_percent = 15
  AND subtitle = 'Acompaña tu Waffle con Helado junto a un Affogato recién preparado.';

CREATE TABLE IF NOT EXISTS sequences (
  name TEXT PRIMARY KEY,
  current_value INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS sales (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  cashier_id INTEGER NOT NULL REFERENCES users(id),
  customer_name TEXT NOT NULL,
  customer_id_number TEXT NOT NULL,
  customer_email TEXT NOT NULL DEFAULT '',
  subtotal_cents INTEGER NOT NULL,
  discount_cents INTEGER NOT NULL DEFAULT 0,
  tax_rate_bps INTEGER NOT NULL,
  tax_cents INTEGER NOT NULL,
  total_cents INTEGER NOT NULL,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('cash', 'card', 'transfer')),
  status TEXT NOT NULL CHECK (status IN ('completed', 'voided')) DEFAULT 'completed',
  kitchen_status TEXT NOT NULL CHECK (kitchen_status IN ('preparing', 'ready', 'delivered')) DEFAULT 'preparing',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS pickup_orders (
  sale_id INTEGER PRIMARY KEY REFERENCES sales(id) ON DELETE CASCADE,
  pickup_code TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS pickup_schedule (
  sale_id INTEGER PRIMARY KEY REFERENCES sales(id) ON DELETE CASCADE,
  pickup_at TEXT NOT NULL
);

-- One movement per approved sale. Joining the sale status also reverses voids.
CREATE TABLE IF NOT EXISTS rosi_stamps (
  sale_id INTEGER PRIMARY KEY REFERENCES sales(id) ON DELETE CASCADE,
  card_hash TEXT NOT NULL CHECK (length(card_hash) = 64),
  earned INTEGER NOT NULL CHECK (earned IN (0,1)),
  spent INTEGER NOT NULL CHECK (spent IN (0,10)),
  reward_cents INTEGER NOT NULL CHECK (reward_cents >= 0),
  CHECK ((spent = 0) = (reward_cents = 0))
);
CREATE INDEX IF NOT EXISTS idx_rosistamps_card ON rosi_stamps(card_hash);

CREATE TABLE IF NOT EXISTS order_tracking (
  sale_id INTEGER PRIMARY KEY REFERENCES sales(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE CHECK (length(token) = 43),
  rating INTEGER CHECK (rating IN (1, 2, 3, 4, 5)),
  rated_at TEXT,
  CHECK ((rating IS NULL) = (rated_at IS NULL))
);

CREATE TABLE IF NOT EXISTS sale_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sale_id INTEGER NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id),
  product_name TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price_cents INTEGER NOT NULL,
  line_total_cents INTEGER NOT NULL,
  notes TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS sale_item_offers (
  sale_item_id INTEGER PRIMARY KEY REFERENCES sale_items(id) ON DELETE CASCADE,
  list_unit_price_cents INTEGER NOT NULL CHECK (list_unit_price_cents >= 0),
  discount_percent INTEGER NOT NULL CHECK (discount_percent BETWEEN 1 AND 100)
);

CREATE INDEX IF NOT EXISTS idx_promotions_active_product
ON promotions(product_id, discount_percent) WHERE active = 1;

CREATE TABLE IF NOT EXISTS sale_consumptions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sale_id INTEGER NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  supply_id INTEGER NOT NULL REFERENCES supplies(id),
  qty_consumed REAL NOT NULL CHECK (qty_consumed > 0)
);

CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sale_id INTEGER REFERENCES sales(id) ON DELETE SET NULL,
  cashier_id INTEGER NOT NULL REFERENCES users(id),
  method TEXT NOT NULL CHECK (method IN ('cash', 'card', 'transfer')),
  amount_cents INTEGER NOT NULL,
  received_cents INTEGER,
  change_cents INTEGER,
  reference TEXT NOT NULL DEFAULT '',
  card_last4 TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK (status IN ('approved', 'rejected')),
  rejection_reason TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS checkout_attempts (
  cashier_id INTEGER NOT NULL REFERENCES users(id),
  attempt_key TEXT NOT NULL,
  signature TEXT NOT NULL,
  http_status INTEGER NOT NULL,
  result TEXT NOT NULL,
  PRIMARY KEY (cashier_id, attempt_key)
);

CREATE TABLE IF NOT EXISTS invoices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  invoice_number TEXT NOT NULL UNIQUE,
  sale_id INTEGER NOT NULL UNIQUE REFERENCES sales(id),
  customer_name TEXT NOT NULL,
  customer_id_number TEXT NOT NULL,
  customer_email TEXT NOT NULL DEFAULT '',
  subtotal_cents INTEGER NOT NULL,
  discount_cents INTEGER NOT NULL,
  tax_rate_bps INTEGER NOT NULL,
  tax_cents INTEGER NOT NULL,
  total_cents INTEGER NOT NULL,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('cash', 'card', 'transfer')),
  status TEXT NOT NULL CHECK (status IN ('issued', 'voided')) DEFAULT 'issued',
  void_reason TEXT NOT NULL DEFAULT '',
  voided_by INTEGER REFERENCES users(id),
  voided_at TEXT,
  issued_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS inventory_movements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  supply_id INTEGER NOT NULL REFERENCES supplies(id),
  movement_type TEXT NOT NULL CHECK (movement_type IN ('purchase_in', 'sale_out', 'void_return', 'adjustment')),
  qty_delta REAL NOT NULL,
  stock_before REAL NOT NULL,
  stock_after REAL NOT NULL,
  invoice_id INTEGER REFERENCES invoices(id),
  user_id INTEGER REFERENCES users(id),
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS support_tickets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  ai_context TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK (status IN ('open', 'resolved')) DEFAULT 'open',
  email_sent INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_products_category_active ON products(category, active);
CREATE INDEX IF NOT EXISTS idx_sales_created_status ON sales(created_at, status);
CREATE INDEX IF NOT EXISTS idx_sale_items_sale ON sale_items(sale_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status_issued ON invoices(status, issued_at);
CREATE INDEX IF NOT EXISTS idx_payments_status_created ON payments(status, created_at);
CREATE INDEX IF NOT EXISTS idx_movements_supply_created ON inventory_movements(supply_id, created_at);
CREATE INDEX IF NOT EXISTS idx_recipes_product ON product_recipes(product_id);
CREATE INDEX IF NOT EXISTS idx_support_tickets_status_created ON support_tickets(status, created_at);
`;

export const CATEGORIES = [
  { id: "copas", label: "Copas" },
  { id: "sabores", label: "Sabores" },
  { id: "conos", label: "Conos" },
  { id: "toppings", label: "Toppings" },
  { id: "bebidas", label: "Bebidas" },
  { id: "postres", label: "Cocina y fruta" },
] as const;

export type ProductCategory = (typeof CATEGORIES)[number]["id"];
