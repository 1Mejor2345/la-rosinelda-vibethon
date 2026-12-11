"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Banknote,
  BarChart3,
  CreditCard,
  Flame,
  Landmark,
  Receipt,
  RefreshCw,
  Settings2,
  TrendingUp,
} from "lucide-react";
import { AppShell, type NavUser } from "./AppShell";
import { formatUsd } from "@/lib/money";

export interface DashboardData {
  dateLabel: string;
  taxRateBps: number;
  kpis: {
    todaySalesCents: number;
    completedCount: number;
    voidedCount: number;
    averageTicketCents: number;
    rejectedPaymentsToday: number;
  };
  paymentBreakdown: {
    cash: { totalCents: number; count: number };
    card: { totalCents: number; count: number };
    transfer: { totalCents: number; count: number };
  };
  topProducts: Array<{
    productId: number;
    name: string;
    category: string;
    imageUrl: string;
    unitsSold: number;
    revenueCents: number;
  }>;
  iceCreamOfTheDay: {
    productId: number;
    name: string;
    imageUrl: string;
    unitsSold: number;
    revenueCents: number;
  } | null;
  hourlySales: Array<{ hour: number; label: string; totalCents: number }>;
  lowStockSupplies: Array<{
    id: number;
    code: string;
    name: string;
    unit: string;
    currentStock: number;
    minStock: number;
    suggestedRestockQty: number;
  }>;
}

export function DashboardClient({
  user,
  initialData,
}: {
  user: NavUser;
  initialData: DashboardData;
}) {
  const [data, setData] = useState<DashboardData>(initialData);
  const [ivaInput, setIvaInput] = useState(String(initialData.taxRateBps / 100));
  const [savingIva, setSavingIva] = useState(false);
  const [ivaMessage, setIvaMessage] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const isAdmin = user.role === "admin";

  const refresh = async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/dashboard");
      if (res.ok) {
        const d = (await res.json()) as DashboardData;
        setData(d);
        setIvaInput(String(d.taxRateBps / 100));
      }
    } finally {
      setRefreshing(false);
    }
  };

  const updateIva = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingIva(true);
    setIvaMessage("");
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ivaRatePercent: Number(ivaInput) }),
      });
      if (res.ok) {
        setIvaMessage("IVA actualizado en Turso.");
        await refresh();
      } else {
        const err = await res.json();
        setIvaMessage(err.error || "Error al actualizar.");
      }
    } finally {
      setSavingIva(false);
    }
  };

  const maxHourCents = Math.max(100, ...data.hourlySales.map((h) => h.totalCents));
  const totalDay = Math.max(1, data.kpis.todaySalesCents);

  return (
    <AppShell user={user}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold flex items-center gap-2">
              <BarChart3 className="w-6 h-6" style={{ color: "var(--brand-royal)" }} />
              Panel de Gestión · {data.dateLabel}
            </h1>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              Métricas en tiempo real calculadas directo desde Turso (solo facturas vigentes).
            </p>
          </div>
          <button
            type="button"
            onClick={refresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold border cursor-pointer"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Actualizar Cifras
          </button>
        </div>

        {/* 4 KPI principales */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border p-4" style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}>
            <p className="text-xs font-bold" style={{ color: "var(--text-muted)" }}>
              Ventas Netas del Día
            </p>
            <p className="text-2xl sm:text-3xl font-extrabold tabular-nums mt-1" style={{ color: "var(--brand-berry)" }}>
              {formatUsd(data.kpis.todaySalesCents)}
            </p>
          </div>

          <div className="rounded-2xl border p-4" style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}>
            <p className="text-xs font-bold" style={{ color: "var(--text-muted)" }}>
              Facturas Emitidas Hoy
            </p>
            <p className="text-2xl sm:text-3xl font-extrabold tabular-nums mt-1" style={{ color: "var(--brand-royal)" }}>
              {data.kpis.completedCount}
            </p>
            <p className="text-[11px] mt-0.5" style={{ color: "var(--text-muted)" }}>
              {data.kpis.voidedCount} anuladas · {data.kpis.rejectedPaymentsToday} pagos rechazados
            </p>
          </div>

          <div className="rounded-2xl border p-4" style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}>
            <p className="text-xs font-bold" style={{ color: "var(--text-muted)" }}>
              Ticket Promedio
            </p>
            <p className="text-2xl sm:text-3xl font-extrabold tabular-nums mt-1">
              {formatUsd(data.kpis.averageTicketCents)}
            </p>
          </div>

          <div className="rounded-2xl border p-4" style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}>
            <p className="text-xs font-bold" style={{ color: "var(--text-muted)" }}>
              Alertas de Stock Bajo
            </p>
            <p
              className="text-2xl sm:text-3xl font-extrabold tabular-nums mt-1"
              style={{ color: data.lowStockSupplies.length > 0 ? "#dc2626" : "#15803d" }}
            >
              {data.lowStockSupplies.length}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Total por Forma de Pago */}
          <section
            className="lg:col-span-5 rounded-2xl border p-5 space-y-4"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-sm flex items-center gap-2">
                <Receipt className="w-4 h-4" style={{ color: "var(--brand-royal)" }} />
                Total por Forma de Pago
              </h2>
              <span className="text-xs font-extrabold tabular-nums">
                {formatUsd(data.kpis.todaySalesCents)}
              </span>
            </div>

            <div className="space-y-3">
              {(
                [
                  ["Efectivo", data.paymentBreakdown.cash, Banknote, "#16a34a"],
                  ["Tarjeta (simulada)", data.paymentBreakdown.card, CreditCard, "#2B5597"],
                  ["Transferencia", data.paymentBreakdown.transfer, Landmark, "#E81F76"],
                ] as const
              ).map(([label, stat, Icon, barColor]) => {
                const pct = data.kpis.todaySalesCents > 0 ? Math.round((stat.totalCents / totalDay) * 100) : 0;
                return (
                  <div key={label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-semibold">
                        <Icon className="w-3.5 h-3.5" style={{ color: barColor }} />
                        {label} ({stat.count})
                      </span>
                      <span className="font-extrabold tabular-nums">{formatUsd(stat.totalCents)}</span>
                    </div>
                    <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: "var(--bg-muted)" }}>
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: barColor }} />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Configuración rápida IVA */}
            <div className="pt-4 border-t space-y-2" style={{ borderColor: "var(--border-subtle)" }}>
              <h3 className="text-xs font-bold flex items-center gap-1.5">
                <Settings2 className="w-3.5 h-3.5" style={{ color: "var(--brand-berry)" }} />
                IVA Vigente en Facturación
              </h3>
              {isAdmin ? (
                <form onSubmit={updateIva} className="flex items-center gap-2">
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max="30"
                    value={ivaInput}
                    onChange={(e) => setIvaInput(e.target.value)}
                    aria-label="Porcentaje de IVA"
                    className="w-24 rounded-xl border px-3 py-1.5 text-xs font-extrabold tabular-nums"
                    style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-page)" }}
                  />
                  <span className="text-xs font-bold">%</span>
                  <button
                    type="submit"
                    disabled={savingIva}
                    className="rounded-xl px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                    style={{ backgroundColor: "var(--brand-royal)" }}
                  >
                    {savingIva ? "..." : "Guardar IVA"}
                  </button>
                  {ivaMessage && <span className="text-[11px] font-semibold text-green-600">{ivaMessage}</span>}
                </form>
              ) : (
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                  Tarifa activa: <strong>{(data.taxRateBps / 100).toFixed(0)} %</strong> (solo Admin puede modificarla).
                </p>
              )}
            </div>
          </section>

          {/* Gráfico de Ventas por Hora */}
          <section
            className="lg:col-span-7 rounded-2xl border p-5 space-y-4"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-sm flex items-center gap-2">
                <TrendingUp className="w-4 h-4" style={{ color: "var(--brand-berry)" }} />
                Ventas por Hora (Horario Ibarra)
              </h2>
              {data.iceCreamOfTheDay && (
                <span
                  className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold"
                  style={{ backgroundColor: "var(--mango-soft)", color: "var(--brand-cacao-ink)" }}
                >
                  <Flame className="w-3.5 h-3.5" style={{ color: "var(--brand-berry)" }} />
                  Estrella: {data.iceCreamOfTheDay.name}
                </span>
              )}
            </div>

            <div className="h-44 flex items-end gap-2 pt-4">
              {data.hourlySales.map((h) => {
                const heightPct = h.totalCents > 0 ? Math.max(10, Math.round((h.totalCents / maxHourCents) * 100)) : 4;
                return (
                  <div key={h.hour} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="text-[10px] font-bold tabular-nums" style={{ color: "var(--text-muted)" }}>
                      {h.totalCents > 0 ? `$${(h.totalCents / 100).toFixed(0)}` : ""}
                    </span>
                    <div
                      className="w-full rounded-t-lg transition-all"
                      style={{
                        height: `${heightPct}%`,
                        backgroundColor: h.totalCents > 0 ? "var(--brand-berry)" : "var(--bg-muted)",
                      }}
                      title={`${h.label}: ${formatUsd(h.totalCents)}`}
                    />
                    <span className="text-[10px] font-semibold" style={{ color: "var(--text-muted)" }}>
                      {h.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Productos más vendidos */}
          <section
            className="rounded-2xl border p-5 space-y-3"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <h2 className="font-bold text-sm">Productos Más Vendidos</h2>
            <div className="space-y-2.5">
              {data.topProducts.map((p, idx) => (
                <div
                  key={p.productId}
                  className="flex items-center justify-between gap-3 rounded-xl p-2.5 border"
                  style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-page)" }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 text-center text-xs font-extrabold" style={{ color: "var(--brand-berry)" }}>
                      #{idx + 1}
                    </span>
                    <img src={p.imageUrl} alt={p.name} className="w-10 h-8 rounded-lg object-cover shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{p.name}</p>
                      <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                        {p.unitsSold} unidades vendidas
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-extrabold tabular-nums" style={{ color: "var(--brand-royal)" }}>
                    {formatUsd(p.revenueCents)}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Insumos con stock bajo */}
          <section
            className="rounded-2xl border p-5 space-y-3"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-sm flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-600" />
                Insumos con Stock Bajo
              </h2>
              <Link
                href="/admin/inventario"
                className="text-xs font-bold underline"
                style={{ color: "var(--brand-royal)" }}
              >
                Ir a Inventario
              </Link>
            </div>

            {data.lowStockSupplies.length === 0 ? (
              <p className="text-xs py-6 text-center" style={{ color: "var(--text-muted)" }}>
                Todos los insumos tienen stock suficiente.
              </p>
            ) : (
              <div className="space-y-2.5">
                {data.lowStockSupplies.map((s) => (
                  <div
                    key={s.id}
                    className="rounded-xl border p-3 flex items-center justify-between gap-2"
                    style={{ backgroundColor: "#fef2f2", borderColor: "#fecaca", color: "#7f1d1d" }}
                  >
                    <div>
                      <p className="text-xs font-bold">{s.name}</p>
                      <p className="text-[11px]">
                        Actual: <strong>{s.currentStock} {s.unit}</strong> · Mínimo: {s.minStock} {s.unit}
                      </p>
                    </div>
                    <span className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-extrabold text-red-700 border border-red-200">
                      Sug: +{s.suggestedRestockQty} {s.unit}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
}
