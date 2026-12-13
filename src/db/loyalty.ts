import { createHash } from "node:crypto";
import type { Client } from "@libsql/client";

export const hashCard = (code: string) => createHash("sha256").update(code).digest("hex");

export async function stampBalance(db: Pick<Client, "execute">, cardHash: string) {
  const result = await db.execute({
    sql: `SELECT COALESCE(SUM(h.earned - h.spent), 0) AS balance
          FROM rosi_stamps h JOIN sales s ON s.id=h.sale_id
          WHERE h.card_hash=? AND s.status='completed'`,
    args: [cardHash],
  });
  return Number(result.rows[0].balance);
}
