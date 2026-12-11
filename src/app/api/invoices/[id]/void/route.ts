import { NextResponse } from "next/server";
import { ensureDb } from "@/db/client";
import { requireAdmin } from "@/lib/auth";
import { nowIso } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;

  try {
    const { id } = await context.params;
    const invoiceId = Number(id);
    if (!Number.isInteger(invoiceId) || invoiceId <= 0) {
      return NextResponse.json({ error: "ID de factura inválido." }, { status: 400 });
    }

    const body = (await req.json()) as { reason?: string };
    const reason = (body.reason || "").trim();
    if (reason.length < 5) {
      return NextResponse.json(
        { error: "Ingresa un motivo de anulación de al menos 5 caracteres." },
        { status: 400 }
      );
    }

    const db = await ensureDb();
    const now = nowIso();
    const tx = await db.transaction("write");

    try {
      const invRes = await tx.execute({
        sql: "SELECT id, invoice_number, sale_id, status FROM invoices WHERE id = ?",
        args: [invoiceId],
      });
      const inv = invRes.rows[0];
      if (!inv) {
        await tx.rollback();
        return NextResponse.json({ error: "Factura no encontrada." }, { status: 404 });
      }
      if (String(inv.status) === "voided") {
        await tx.rollback();
        return NextResponse.json({ error: "La factura ya se encuentra anulada." }, { status: 409 });
      }

      const saleId = Number(inv.sale_id);
      const invoiceNumber = String(inv.invoice_number);

      await tx.execute({
        sql: `UPDATE invoices
              SET status = 'voided', void_reason = ?, voided_by = ?, voided_at = ?
              WHERE id = ?`,
        args: [reason, auth.session.id, now, invoiceId],
      });

      await tx.execute({
        sql: "UPDATE sales SET status = 'voided' WHERE id = ?",
        args: [saleId],
      });

      const consRes = await tx.execute({
        sql: "SELECT supply_id, qty_consumed FROM sale_consumptions WHERE sale_id = ?",
        args: [saleId],
      });

      const returnedSupplies: Array<{ supplyId: number; qtyReturned: number }> = [];
      for (const c of consRes.rows) {
        const supplyId = Number(c.supply_id);
        const qtyReturned = Number(c.qty_consumed);
        const sRow = await tx.execute({
          sql: "SELECT current_stock FROM supplies WHERE id = ?",
          args: [supplyId],
        });
        const before = Number(sRow.rows[0]?.current_stock ?? 0);
        const after = Number((before + qtyReturned).toFixed(3));

        await tx.execute({
          sql: "UPDATE supplies SET current_stock = ?, updated_at = ? WHERE id = ?",
          args: [after, now, supplyId],
        });
        await tx.execute({
          sql: `INSERT INTO inventory_movements (supply_id, movement_type, qty_delta, stock_before, stock_after, invoice_id, user_id, note, created_at)
                VALUES (?, 'void_return', ?, ?, ?, ?, ?, ?, ?)`,
          args: [
            supplyId,
            qtyReturned,
            before,
            after,
            invoiceId,
            auth.session.id,
            `Devolución por anulación ${invoiceNumber}: ${reason}`,
            now,
          ],
        });
        returnedSupplies.push({ supplyId, qtyReturned });
      }

      await tx.commit();
      return NextResponse.json({
        ok: true,
        invoiceNumber,
        status: "voided",
        returnedSupplies,
      });
    } catch (err) {
      await tx.rollback();
      throw err;
    } finally {
      tx.close();
    }
  } catch (err) {
    console.error("POST /api/invoices/[id]/void error:", err);
    return NextResponse.json({ error: "No se pudo anular la factura." }, { status: 500 });
  }
}
