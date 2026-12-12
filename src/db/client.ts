import { createClient, type Client } from "@libsql/client";
import { SCHEMA_SQL } from "./schema";
import { MENU_ENGLISH_SQL } from "./menu-english";
import { POS_REVISION_SQL } from "./catalog-revision";

const globalForDb = globalThis as unknown as {
  __rosineldaClient?: Client;
  __rosineldaSchemaReady?: Promise<void>;
  __rosineldaSchemaSql?: string;
};

const schemaSql = SCHEMA_SQL + MENU_ENGLISH_SQL + POS_REVISION_SQL;

export function getDbClient(): Client {
  if (!globalForDb.__rosineldaClient) {
    const url = process.env.TURSO_DATABASE_URL?.trim();
    const authToken = process.env.TURSO_AUTH_TOKEN?.trim();

    if (process.env.VERCEL && !url) {
      throw new Error(
        "TURSO_DATABASE_URL no está configurada en Vercel. Agrega las credenciales de Turso en Environment Variables."
      );
    }

    globalForDb.__rosineldaClient = createClient({
      url: url || "file:local-dev.db",
      authToken: authToken || undefined,
    });
  }
  return globalForDb.__rosineldaClient;
}

export async function ensureDb(): Promise<Client> {
  const client = getDbClient();
  if (!globalForDb.__rosineldaSchemaReady || globalForDb.__rosineldaSchemaSql !== schemaSql) {
    globalForDb.__rosineldaSchemaSql = schemaSql;
    globalForDb.__rosineldaSchemaReady = (async () => {
      await client.execute("PRAGMA foreign_keys = ON;");
      await client.executeMultiple(schemaSql);
    })().catch((err) => {
      globalForDb.__rosineldaSchemaReady = undefined;
      throw err;
    });
  }
  await globalForDb.__rosineldaSchemaReady;
  return client;
}

export async function getTaxRateBps(client: Pick<Client, "execute">): Promise<number> {
  const res = await client.execute({
    sql: "SELECT value FROM settings WHERE key = 'iva_rate_bps'",
    args: [],
  });
  return parseTaxRateBps(res.rows[0]?.value);
}

export function parseTaxRateBps(raw: unknown): number {
  if (raw == null) return 1500;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 3000) return 1500;
  return Math.round(parsed);
}
