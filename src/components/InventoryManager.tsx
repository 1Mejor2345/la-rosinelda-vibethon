"use client";

import React, { useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowDownUp,
  PackagePlus,
  Plus,
  X,
} from "lucide-react";
import { AppShell, type NavUser } from "./AppShell";
import { formatEcuadorDateTime } from "@/lib/time";

export interface SupplyDto {
  id: number;
  code: string;
  name: string;
  unit: string;
  currentStock: number;
  minStock: number;
  costCents: number;
  isLowStock: boolean;
  suggestedRestockQty: number;
}

export interface MovementDto {
  id: number;
  supplyName: string;
  supplyUnit: string;
  movementType: string;
  qtyDelta: number;
  stockBefore: number;
  stockAfter: number;
  invoiceNumber: string | null;
  userName: string;
  note: string;
  createdAt: string;
}

interface InventoryManagerProps {
  user: NavUser;
  initialSupplies: SupplyDto[];
  initialMovements: MovementDto[];
}

const MOV_LABELS: Record<string, { text: string; bg: string; fg: string }> = {
  purchase_in: { text: "Ingreso", bg: "#dcfce7", fg: "#166534" },
  sale_out: { text: "Salida venta", bg: "#e0f2fe", fg: "#075985" },
  void_return: { text: "Devolución", bg: "#fef9c3", fg: "#854d0e" },
  adjustment: { text: "Ajuste", bg: "#f3e8ff", fg: "#6b21a8" },
};

export function InventoryManager({
  user,
  initialSupplies,
  initialMovements,
}: InventoryManagerProps) {
  const isAdmin = user.role === "admin";
  const [tab, setTab] = useState<"supplies" | "movements">("supplies");
  const [supplies, setSupplies] = useState<SupplyDto[]>(initialSupplies);
  const [movements, setMovements] = useState<MovementDto[]>(initialMovements);

  const restockRef = useRef<HTMLDialogElement>(null);
  const [targetSupply, setTargetSupply] = useState<SupplyDto | null>(null);
  const [movAction, setMovAction] = useState<"restock" | "adjust">("restock");
  const [qtyStr, setQtyStr] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const newSupplyRef = useRef<HTMLDialogElement>(null);
  const [newName, setNewName] = useState("");
  const [newCode, setNewCode] = useState("");
  const [newUnit, setNewUnit] = useState<"g" | "ml" | "u">("g");
  const [newQty, setNewQty] = useState("1000");
  const [newMin, setNewMin] = useState("300");

  const reload = async () => {
    const res = await fetch("/api/inventory");
    if (res.ok) {
      const d = await res.json();
      setSupplies(d.supplies);
      setMovements(d.movements);
    }
  };

  const openRestock = (s: SupplyDto) => {
    setTargetSupply(s);
    setMovAction("restock");
    setQtyStr(String(s.suggestedRestockQty > 0 ? s.suggestedRestockQty : 500));
    setNote("Reposición de mercadería");
    setError("");
    restockRef.current?.showModal();
  };

  const submitMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetSupply) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: movAction,
          supplyId: targetSupply.id,
          qty: Number(qtyStr),
          note,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo actualizar.");
        setSaving(false);
        return;
      }
      restockRef.current?.close();
      await reload();
    } catch {
      setError("Error de conexión.");
    } finally {
      setSaving(false);
    }
  };

  const submitNewSupply = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create", name: newName, code: newCode, unit: newUnit,
          qty: Number(newQty), minStock: Number(newMin),
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Revisa el nombre, código y cantidades.");
        return;
      }
      newSupplyRef.current?.close();
      setNewName("");
      setNewCode("");
      await reload();
    } catch {
      setError("Revisa tu conexión e intenta otra vez.");
    } finally {
      setSaving(false);
    }
  };

  const lowCount = supplies.filter((s) => s.isLowStock).length;

  return (
    <AppShell user={user}>
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold">Inventario</h1>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              {isAdmin
                ? "Revisa las existencias y registra ingresos o ajustes."
                : "Consulta las existencias y los movimientos de cada insumo."}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              data-tour="supplies"
              aria-pressed={tab === "supplies"}
              onClick={() => setTab("supplies")}
              className="rounded-full px-4 py-2 text-xs font-bold border cursor-pointer"
              style={{
                backgroundColor: tab === "supplies" ? "var(--brand-royal)" : "var(--bg-surface)",
                color: tab === "supplies" ? "#fff" : "var(--text-main)",
                borderColor: tab === "supplies" ? "var(--brand-royal)" : "var(--border-subtle)",
              }}
            >
              Insumos ({supplies.length})
            </button>
            <button
              type="button"
              data-tour="movements"
              aria-pressed={tab === "movements"}
              onClick={() => setTab("movements")}
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold border cursor-pointer"
              style={{
                backgroundColor: tab === "movements" ? "var(--brand-berry)" : "var(--bg-surface)",
                color: tab === "movements" ? "#fff" : "var(--text-main)",
                borderColor: tab === "movements" ? "var(--brand-berry)" : "var(--border-subtle)",
              }}
            >
              <ArrowDownUp className="w-3.5 h-3.5" />
              Movimientos ({movements.length})
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => { setError(""); newSupplyRef.current?.showModal(); }}
                className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-white cursor-pointer"
                style={{ backgroundColor: "var(--brand-berry)" }}
              >
                <Plus className="w-4 h-4" />
                Nuevo Insumo
              </button>
            )}
          </div>
        </div>

        {lowCount > 0 && (
          <div
            className="rounded-2xl border p-3.5 flex items-center gap-2.5 text-xs font-semibold"
            style={{ backgroundColor: "var(--mango-soft)", borderColor: "var(--brand-mango)", color: "var(--brand-cacao-ink)" }}
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              Hay <strong>{lowCount} insumos</strong> por debajo del stock mínimo. Revisa las sugerencias de reposición.
            </span>
          </div>
        )}

        {tab === "supplies" ? (
          <div
            key="supplies"
            className="page-enter rounded-2xl border table-wrapper"
            tabIndex={0}
            role="region"
            aria-label="Stock de insumos"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <table className="data-table data-table-responsive text-xs">
              <thead>
                <tr>
                  <th>Insumo</th>
                  <th>Stock Actual</th>
                  <th>Mínimo</th>
                  <th>Estado / Sugerencia</th>
                  {isAdmin && <th>Acción</th>}
                </tr>
              </thead>
              <tbody>
                {supplies.map((s) => (
                  <tr key={s.id}>
                    <th className="text-left">
                      <span className="font-bold block">{s.name}</span>
                      <span className="text-[11px] font-mono font-normal" style={{ color: "var(--text-muted)" }}>
                        {s.code}
                      </span>
                    </th>
                    <td data-label="Stock Actual" className="font-extrabold tabular-nums text-sm">
                      {s.currentStock} {s.unit}
                    </td>
                    <td data-label="Mínimo" className="tabular-nums">
                      {s.minStock} {s.unit}
                    </td>
                    <td data-label="Estado">
                      {s.isLowStock ? (
                        <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold bg-red-100 text-red-700">
                          Stock bajo · Pedir +{s.suggestedRestockQty} {s.unit}
                        </span>
                      ) : (
                        <span className="rounded-full px-2.5 py-0.5 text-[11px] font-bold bg-green-100 text-green-700">
                          Óptimo
                        </span>
                      )}
                    </td>
                    {isAdmin && (
                      <td data-label="Acción">
                        <button
                          type="button"
                          onClick={() => openRestock(s)}
                          className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 font-bold text-white cursor-pointer"
                          style={{ backgroundColor: "var(--brand-royal)" }}
                        >
                          <PackagePlus className="w-3.5 h-3.5" />
                          Ingresar / Ajustar
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div
            key="movements"
            className="page-enter rounded-2xl border table-wrapper"
            tabIndex={0}
            role="region"
            aria-label="Historial de movimientos de inventario"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <table className="data-table data-table-responsive text-xs">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Insumo</th>
                  <th>Tipo</th>
                  <th>Cambio</th>
                  <th>Stock</th>
                  <th>Detalle</th>
                </tr>
              </thead>
              <tbody>
                {movements.map((m) => {
                  const badge = MOV_LABELS[m.movementType] || MOV_LABELS.adjustment;
                  return (
                    <tr key={m.id}>
                      <th className="text-left font-normal">{formatEcuadorDateTime(m.createdAt)}</th>
                      <td data-label="Insumo" className="font-bold">{m.supplyName}</td>
                      <td data-label="Tipo">
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[10px] font-bold"
                          style={{ backgroundColor: badge.bg, color: badge.fg }}
                        >
                          {badge.text}
                        </span>
                      </td>
                      <td
                        data-label="Cambio"
                        className={`font-extrabold tabular-nums ${
                          m.qtyDelta >= 0 ? "text-green-600" : "text-red-600"
                        }`}
                      >
                        {m.qtyDelta >= 0 ? `+${m.qtyDelta}` : m.qtyDelta} {m.supplyUnit}
                      </td>
                      <td data-label="Stock" className="tabular-nums">
                        {m.stockBefore} → <strong>{m.stockAfter}</strong> {m.supplyUnit}
                      </td>
                      <td data-label="Detalle">
                        <span>{m.note}</span>
                        {m.invoiceNumber && (
                          <span className="block font-mono text-[10px]" style={{ color: "var(--brand-royal-ink)" }}>
                            {m.invoiceNumber}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Ingreso / Ajuste */}
      <dialog
        ref={restockRef}
        aria-labelledby="restock-title"
        onClick={(e) => {
          if (e.target === restockRef.current) restockRef.current?.close();
        }}
        className="m-auto w-[min(95vw,26rem)] rounded-3xl border p-0 shadow-2xl"
        style={{ borderColor: "var(--border-subtle)" }}
      >
        <form onSubmit={submitMovement} className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h1 id="restock-title" className="font-display text-lg font-bold">
              {targetSupply?.name}
            </h1>
            <button
              type="button"
              aria-label="Cerrar movimiento"
              onClick={() => restockRef.current?.close()}
              className="rounded-xl p-1.5 border cursor-pointer"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Stock actual: <strong>{targetSupply?.currentStock} {targetSupply?.unit}</strong>
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMovAction("restock")}
              className="rounded-xl py-2 text-xs font-bold border cursor-pointer"
              style={{
                backgroundColor: movAction === "restock" ? "var(--royal-soft)" : "transparent",
                borderColor: movAction === "restock" ? "var(--brand-royal)" : "var(--border-subtle)",
              }}
            >
              Ingreso (+)
            </button>
            <button
              type="button"
              onClick={() => setMovAction("adjust")}
              className="rounded-xl py-2 text-xs font-bold border cursor-pointer"
              style={{
                backgroundColor: movAction === "adjust" ? "var(--berry-soft)" : "transparent",
                borderColor: movAction === "adjust" ? "var(--brand-berry)" : "var(--border-subtle)",
              }}
            >
              Ajuste (+/-)
            </button>
          </div>
          <div>
            <label htmlFor="field-qtyStr" className="block text-xs font-bold mb-1">Cantidad ({targetSupply?.unit})</label>
            <input
              id="field-qtyStr"
              type="number"
              step="0.5"
              required
              value={qtyStr}
              onChange={(e) => setQtyStr(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-sm font-extrabold tabular-nums"
              style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-page)" }}
            />
          </div>
          <div>
            <label htmlFor="field-note" className="block text-xs font-bold mb-1">Nota</label>
            <input
              id="field-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-xs"
              style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-page)" }}
            />
          </div>
          {error && <p role="alert" className="wr-error">{error}</p>}
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl py-2.5 text-xs font-bold text-white cursor-pointer"
            style={{ backgroundColor: "var(--brand-royal)" }}
          >
            {saving ? "Registrando..." : "Guardar Movimiento"}
          </button>
        </form>
      </dialog>

      {/* Modal Nuevo Insumo */}
      <dialog
        ref={newSupplyRef}
        aria-labelledby="new-sup-title"
        onClick={(e) => {
          if (e.target === newSupplyRef.current) newSupplyRef.current?.close();
        }}
        className="m-auto w-[min(95vw,26rem)] rounded-3xl border p-0 shadow-2xl"
        style={{ borderColor: "var(--border-subtle)" }}
      >
        <form onSubmit={submitNewSupply} className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h1 id="new-sup-title" className="font-display text-lg font-bold">
              Nuevo Insumo
            </h1>
            <button
              type="button"
              aria-label="Cerrar nuevo insumo"
              onClick={() => newSupplyRef.current?.close()}
              className="rounded-xl p-1.5 border cursor-pointer"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <input
            type="text"
            required
            placeholder="Nombre (ej. Pulpa de Taxo)"
            aria-label="Nombre del insumo"
              value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="w-full rounded-xl border px-3 py-2 text-xs"
            style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-page)" }}
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="Código (ej. PULPA-TAXO)"
              aria-label="Código del insumo"
              value={newCode}
              onChange={(e) => setNewCode(e.target.value)}
              className="rounded-xl border px-3 py-2 text-xs font-mono"
              style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-page)" }}
            />
            <select
              aria-label="Unidad de medida"
              value={newUnit}
              onChange={(e) => setNewUnit(e.target.value as "g" | "ml" | "u")}
              className="rounded-xl border px-3 py-2 text-xs font-bold"
              style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-page)" }}
            >
              <option value="g">Gramos (g)</option>
              <option value="ml">Mililitros (ml)</option>
              <option value="u">Unidades (u)</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="field-newQty" className="block text-[11px] font-bold mb-1">Stock inicial</label>
              <input
                id="field-newQty"
                min="0" step="any"
                type="number"
                value={newQty}
                onChange={(e) => setNewQty(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-xs tabular-nums"
                style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-page)" }}
              />
            </div>
            <div>
              <label htmlFor="field-newMin" className="block text-[11px] font-bold mb-1">Stock mínimo</label>
              <input
                id="field-newMin"
                min="0" step="any"
                type="number"
                value={newMin}
                onChange={(e) => setNewMin(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-xs tabular-nums"
                style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-page)" }}
              />
            </div>
          </div>
          {error && <p role="alert" className="wr-error">{error}</p>}
          <button
            type="submit" disabled={saving}
            className="w-full rounded-xl py-2.5 text-xs font-bold text-white cursor-pointer"
            style={{ backgroundColor: "var(--brand-berry)" }}
          >
            Crear Insumo
          </button>
        </form>
      </dialog>
    </AppShell>
  );
}
