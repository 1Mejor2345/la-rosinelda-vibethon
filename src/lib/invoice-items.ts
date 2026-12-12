import type { InStatement, Row, Transaction } from "@libsql/client";

export interface SaleLine {
  productId: number;
  name: string;
  quantity: number;
  listUnitPriceCents: number;
  offerPercent: number;
  unitPriceCents: number;
  lineTotalCents: number;
  notes: string;
}

export function saveSaleItems(tx: Transaction, saleId: number, lines: SaleLine[]) {
  const statements: InStatement[] = [];
  for (const line of lines) {
    statements.push({
      sql: `INSERT INTO sale_items (sale_id, product_id, product_name, quantity, unit_price_cents, line_total_cents, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
      args: [saleId, line.productId, line.name, line.quantity, line.unitPriceCents, line.lineTotalCents, line.notes],
    });
    if (line.offerPercent > 0) {
      statements.push({
        sql: "INSERT INTO sale_item_offers (sale_item_id, list_unit_price_cents, discount_percent) VALUES (last_insert_rowid(), ?, ?)",
        args: [line.listUnitPriceCents, line.offerPercent],
      });
    }
  }
  return tx.batch(statements);
}

export function saveSaleItem(tx: Transaction, saleId: number, line: SaleLine) {
  return saveSaleItems(tx, saleId, [line]);
}

export const invoiceItemsSql = `SELECT si.*, o.list_unit_price_cents, o.discount_percent
  FROM sale_items si LEFT JOIN sale_item_offers o ON o.sale_item_id = si.id`;

export const recentInvoiceItemsSql = invoiceItemsSql + `
  WHERE si.sale_id IN (SELECT sale_id FROM invoices ORDER BY id DESC LIMIT 150)
  ORDER BY si.id`;

export function invoiceItem(row: Row) {
  return {
    productId: Number(row.product_id),
    name: String(row.product_name),
    quantity: Number(row.quantity),
    unitPriceCents: Number(row.unit_price_cents),
    listUnitPriceCents: Number(row.list_unit_price_cents ?? row.unit_price_cents),
    offerPercent: Number(row.discount_percent ?? 0),
    lineTotalCents: Number(row.line_total_cents),
    notes: String(row.notes || ""),
  };
}

export function groupInvoiceItems(rows: Row[]) {
  const grouped = new Map<number, ReturnType<typeof invoiceItem>[]>();
  for (const row of rows) {
    const saleId = Number(row.sale_id);
    const items = grouped.get(saleId) ?? [];
    items.push(invoiceItem(row));
    grouped.set(saleId, items);
  }
  return grouped;
}
