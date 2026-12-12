// A till can check one row between changes. Triggers advance the revision in
// the same transaction as an edit, sale or void, across all server instances.
const revisionTriggers = ["products", "product_recipes", "supplies", "promotions", "settings"].flatMap(table =>
  ["INSERT", "UPDATE", "DELETE"].map(operation => {
    const row = operation === "DELETE" ? "OLD" : "NEW";
    const when = table === "settings" ? `WHEN ${row}.key = 'iva_rate_bps'` : "";
    return `CREATE TRIGGER IF NOT EXISTS pos_revision_${table}_${operation}
      AFTER ${operation} ON ${table} ${when}
      BEGIN
        UPDATE settings SET value = CAST(value AS INTEGER) + 1 WHERE key = 'pos_catalog_revision';
      END;`;
  })
);

export const POS_REVISION_SQL = `
  INSERT OR IGNORE INTO settings (key, value, updated_at)
  VALUES ('pos_catalog_revision', '1', CURRENT_TIMESTAMP);
  ${revisionTriggers.join("\n")}
`;
