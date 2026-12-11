import React from "react";
import { redirect } from "next/navigation";
import { ensureDb } from "@/db/client";
import { getSession } from "@/lib/auth";
import { InventoryManager, type MovementDto, type SupplyDto } from "@/components/InventoryManager";

export const dynamic = "force-dynamic";

export default async function AdminInventarioPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const db = await ensureDb();
  const [supRes, movRes] = await Promise.all([
    db.execute(
      `SELECT id, code, name, unit, current_stock, min_stock, cost_cents
       FROM supplies
       ORDER BY CASE WHEN current_stock <= min_stock THEN 0 ELSE 1 END, name ASC`
    ),
    db.execute(
      `SELECT m.id, s.name AS supply_name, s.unit AS supply_unit,
              m.movement_type, m.qty_delta, m.stock_before, m.stock_after,
              i.invoice_number, u.name AS user_name, m.note, m.created_at
       FROM inventory_movements m
       JOIN supplies s ON s.id = m.supply_id
       LEFT JOIN invoices i ON i.id = m.invoice_id
       LEFT JOIN users u ON u.id = m.user_id
       ORDER BY m.created_at DESC, m.id DESC
       LIMIT 100`
    ),
  ]);

  const supplies: SupplyDto[] = supRes.rows.map((s) => {
    const currentStock = Number(s.current_stock);
    const minStock = Number(s.min_stock);
    const isLowStock = currentStock <= minStock;
    const suggestedRestockQty = isLowStock ? Math.max(1, Math.ceil(minStock * 2 - currentStock)) : 0;
    return {
      id: Number(s.id),
      code: String(s.code),
      name: String(s.name),
      unit: String(s.unit),
      currentStock,
      minStock,
      costCents: Number(s.cost_cents),
      isLowStock,
      suggestedRestockQty,
    };
  });

  const movements: MovementDto[] = movRes.rows.map((m) => ({
    id: Number(m.id),
    supplyName: String(m.supply_name),
    supplyUnit: String(m.supply_unit),
    movementType: String(m.movement_type),
    qtyDelta: Number(m.qty_delta),
    stockBefore: Number(m.stock_before),
    stockAfter: Number(m.stock_after),
    invoiceNumber: m.invoice_number ? String(m.invoice_number) : null,
    userName: m.user_name ? String(m.user_name) : "Sistema",
    note: String(m.note || ""),
    createdAt: String(m.created_at),
  }));

  return <InventoryManager user={session} initialSupplies={supplies} initialMovements={movements} />;
}
