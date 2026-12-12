"use client";

import Image from "next/image";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  CreditCard,
  Flame,
  Landmark,
  MessageSquare,
  Receipt,
  RefreshCw,
  Settings2,
  Star,
  TrendingUp,
} from "lucide-react";
import { AppShell, type NavUser } from "./AppShell";
import { formatUsd } from "@/lib/money";
import styles from "./hourly-sales.module.css";

export interface DashboardData {
  dateLabel: string;
  taxRateBps: number;
  kpis: {
    todaySalesCents: number;
    completedCount: number;
    voidedCount: number;
    averageTicketCents: number;
    rejectedPaymentsToday: number;
    ratingAverage: number | null;
    ratingCount: number;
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
  supportTickets: Array<{
    id: number;
    ticketCode: string;
    customerName: string;
    customerEmail: string;
    subject: string;
    message: string;
    status: "open" | "resolved";
    emailSent: boolean;
    createdAt: string;
  }>;
}

function HourlySales({ hours }: { hours: DashboardData["hourlySales"] }) {
  const [selection, setSelection] = useState<number | null>(null);
  const peak = hours.reduce((best, row) => row.totalCents > best.totalCents ? row : best, hours[0]);
  if (!peak?.totalCents) {
    return <p className={styles.empty}>Las ventas por hora aparecerán con el primer cobro del día.</p>;
  }
  const selected = hours.find(row => row.hour === selection) ?? peak;
  const range = `${selected.label.slice(0, 2)}:00 – ${selected.label.slice(0, 2)}:59`;
  const amount = formatUsd(selected.totalCents);
  return (
    <div className={styles.chart}>
      <div className={styles.readout} aria-hidden="true">
        <strong>{amount}</strong>
        <span>{range}</span>
        {selected.totalCents === peak.totalCents && <span className={styles.peak}>Hora pico</span>}
      </div>
      <div className={styles.plot} style={{ "--hours": hours.length } as React.CSSProperties}>
        {hours.map((row, i) => (
          <div key={row.hour} className={styles.slot} data-selected={row === selected} aria-hidden="true">
            <div className={styles.track}>
              <div className={styles.bar} style={{ height: `${100 * row.totalCents / peak.totalCents}%` }} />
            </div>
            <span data-major={i % Math.ceil(hours.length / 6) === 0}>{row.label}</span>
          </div>
        ))}
        <input type="range" min={hours[0].hour} max={hours[hours.length - 1].hour}
          aria-label="Consultar ventas por hora" aria-valuetext={`${range}, ${amount}`}
          value={selected.hour} onChange={event => setSelection(event.currentTarget.valueAsNumber)} />
      </div>
    </div>
  );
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
  const [panelMessage, setPanelMessage] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [updatingTicketId, setUpdatingTicketId] = useState<number | null>(null);

  const isAdmin = user.role === "admin";

  const toggleTicketStatus = async (id: number, currentStatus: "open" | "resolved") => {
    setPanelMessage("");
    setUpdatingTicketId(id);
    try {
      const nextStatus = currentStatus === "open" ? "resolved" : "open";
      const res = await fetch("/api/support", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: nextStatus }),
      });
      if (!res.ok) throw new Error();
      await refresh();
    } catch {
      setPanelMessage("No pudimos actualizar la consulta. Revisa tu conexión e intenta otra vez.");
    } finally {
      setUpdatingTicketId(null);
    }
  };

  const refresh = async () => {
    setPanelMessage("");
    setRefreshing(true);
    try {
      const res = await fetch("/api/dashboard");
      if (!res.ok) throw new Error();
      const updated = (await res.json()) as DashboardData;
      setData(updated);
      setIvaInput(String(updated.taxRateBps / 100));
    } catch {
      setPanelMessage("No pudimos cargar las cifras. Pulsa Actualizar cifras para reintentar.");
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
        setIvaMessage("IVA actualizado.");
        await refresh();
      } else {
        const err = await res.json();
        setIvaMessage(err.error || "Error al actualizar.");
      }
    } catch {
      setIvaMessage("Revisa tu conexión e intenta otra vez.");
    } finally {
      setSavingIva(false);
    }
  };

  const totalDay = Math.max(1, data.kpis.todaySalesCents);

  return (
    <AppShell user={user}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold flex items-center gap-2">
              Resumen de ventas
            </h1>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              {new Intl.DateTimeFormat("es-EC", { dateStyle: "full", timeZone: "UTC" }).format(new Date(data.dateLabel + "T12:00:00Z"))}
            </p>
          </div>
          <div role="status" className="flex items-center gap-2 rounded-xl px-2 min-[380px]:px-3 py-2 sm:ml-auto" style={{ background: "var(--mango-soft)" }}>
            <Star aria-hidden="true" size={21} fill="var(--brand-yellow)" style={{ color: "var(--brand-royal-ink)" }} />
            <div className="text-xs">
              <p className="font-bold">Calificación de hoy</p>
              {data.kpis.ratingAverage === null ? (
                <p style={{ color: "var(--text-muted)" }}>Sin respuestas</p>
              ) : (
                <p className="tabular-nums">
                  <strong>{data.kpis.ratingAverage.toLocaleString("es-EC", { minimumFractionDigits: 1 })} / 5</strong>
                  {" · "}{data.kpis.ratingCount} {data.kpis.ratingCount === 1 ? "respuesta" : "respuestas"}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={refresh}
            disabled={refreshing}
            aria-label="Actualizar cifras"
            className="inline-flex items-center gap-1.5 rounded-full px-2 min-[380px]:px-4 py-2 text-xs font-bold border cursor-pointer"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            <span>Actualizar<span className="max-[380px]:hidden"> cifras</span></span>
          </button>
        </div>

        {panelMessage && <p role="alert" className="wr-error">{panelMessage}</p>}

        {/* 4 KPI principales */}
        <div className="wr-kpis grid grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border p-4" style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}>
            <p className="text-xs font-bold" style={{ color: "var(--text-muted)" }}>
              Ventas de hoy
            </p>
            <p className="text-2xl sm:text-3xl font-extrabold tabular-nums mt-1" style={{ color: "var(--brand-berry-ink)" }}>
              {formatUsd(data.kpis.todaySalesCents)}
            </p>
          </div>

          <div className="rounded-2xl border p-4" style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}>
            <p className="text-xs font-bold" style={{ color: "var(--text-muted)" }}>
              Facturas vigentes
            </p>
            <p className="text-2xl sm:text-3xl font-extrabold tabular-nums mt-1" style={{ color: "var(--brand-royal-ink)" }}>
              {data.kpis.completedCount}
            </p>
            <p className="text-[11px] mt-0.5" style={{ color: "var(--text-muted)" }}>
              {data.kpis.voidedCount} {data.kpis.voidedCount === 1 ? "anulada" : "anuladas"} ·{" "}
              {data.kpis.rejectedPaymentsToday} {data.kpis.rejectedPaymentsToday === 1 ? "pago rechazado" : "pagos rechazados"}
            </p>
          </div>

          <div className="rounded-2xl border p-4" style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}>
            <p className="text-xs font-bold" style={{ color: "var(--text-muted)" }}>
              Venta promedio
            </p>
            <p className="text-2xl sm:text-3xl font-extrabold tabular-nums mt-1">
              {formatUsd(data.kpis.averageTicketCents)}
            </p>
          </div>

          <div className="rounded-2xl border p-4" style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}>
            <p className="text-xs font-bold" style={{ color: "var(--text-muted)" }}>
              Insumos por reponer
            </p>
            <p
              className="text-2xl sm:text-3xl font-extrabold tabular-nums mt-1"
              style={{ color: data.lowStockSupplies.length > 0 ? "var(--brand-berry-ink)" : "light-dark(#166534, #86efac)" }}
            >
              {data.lowStockSupplies.length}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Ventas por forma de pago */}
          <section
            className="lg:col-span-5 rounded-2xl border p-5 space-y-4"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-sm flex items-center gap-2">
                <Receipt className="w-4 h-4" style={{ color: "var(--brand-royal-ink)" }} />
                Ventas por forma de pago
              </h2>
              <span className="text-xs font-extrabold tabular-nums">
                {formatUsd(data.kpis.todaySalesCents)}
              </span>
            </div>

            <div data-tour="payments" className="space-y-3">
              {(
                [
                  ["Efectivo", data.paymentBreakdown.cash, Banknote, "var(--brand-royal-ink)"],
                  ["Tarjeta (simulada)", data.paymentBreakdown.card, CreditCard, "var(--brand-sky-ink)"],
                  ["Transferencia", data.paymentBreakdown.transfer, Landmark, "var(--brand-berry-ink)"],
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
            <div data-tour="tax" className="pt-4 border-t space-y-2" style={{ borderColor: "var(--border-subtle)" }}>
              <h3 className="text-xs font-bold flex items-center gap-1.5">
                <Settings2 className="w-3.5 h-3.5" style={{ color: "var(--brand-berry-ink)" }} />
                IVA aplicado en caja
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
                  {ivaMessage && <span role="status" className="text-xs font-semibold">{ivaMessage}</span>}
                </form>
              ) : (
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                  Tarifa activa: <strong>{(data.taxRateBps / 100).toLocaleString("es-EC")} %</strong> (solo Admin puede modificarla).
                </p>
              )}
            </div>
          </section>

          <section
            className="lg:col-span-7 min-w-0 rounded-2xl border p-5 space-y-4"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold text-sm flex items-center gap-2">
                <TrendingUp className="w-4 h-4" style={{ color: "var(--brand-berry-ink)" }} />
                Ventas por hora en Ibarra
              </h2>
              {data.iceCreamOfTheDay && (
                <span
                  className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold"
                  style={{ backgroundColor: "var(--mango-soft)", color: "var(--brand-cacao-ink)" }}
                >
                  <Flame className="w-3.5 h-3.5" style={{ color: "var(--brand-berry-ink)" }} />
                  Más vendido · {data.iceCreamOfTheDay.name}
                </span>
              )}
            </div>

            <HourlySales hours={data.hourlySales} />
          </section>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Productos más vendidos */}
          <section
            className="rounded-2xl border p-5 space-y-3"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <h2 className="font-bold text-sm">Productos más vendidos</h2>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>Importes con ofertas aplicadas, antes de IVA y descuentos adicionales al pedido.</p>
            <div className="space-y-2.5">
              {data.topProducts.map((p, idx) => (
                <div
                  key={p.productId}
                  className="flex items-center justify-between gap-3 rounded-xl p-2.5 border"
                  style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-page)" }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 text-center text-xs font-extrabold" style={{ color: "var(--brand-berry-ink)" }}>
                      #{idx + 1}
                    </span>
                    <Image unoptimized width={80} height={64} src={p.imageUrl} alt="" className="w-10 h-8 rounded-lg object-cover shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold wrap-anywhere">{p.name}</p>
                      <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                        {p.unitsSold} {p.unitsSold === 1 ? "unidad vendida" : "unidades vendidas"}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-extrabold tabular-nums" style={{ color: "var(--brand-royal-ink)" }}>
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
                Insumos por reponer
              </h2>
              <Link
                href="/admin/inventario"
                className="text-xs font-bold underline"
                style={{ color: "var(--brand-royal-ink)" }}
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
                    style={{
                      backgroundColor: "var(--berry-soft)",
                      borderColor: "var(--border-subtle)",
                      color: "var(--text-main)",
                    }}
                  >
                    <div>
                      <p className="text-xs font-bold">{s.name}</p>
                      <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                        Actual: <strong>{s.currentStock} {s.unit}</strong> · Mínimo: {s.minStock} {s.unit}
                      </p>
                    </div>
                    <span
                      className="rounded-lg px-2.5 py-1 text-[11px] font-extrabold border shrink-0"
                      style={{
                        backgroundColor: "var(--bg-surface)",
                        borderColor: "var(--border-subtle)",
                        color: "var(--brand-berry-ink)",
                      }}
                    >
                      Sug: +{s.suggestedRestockQty} {s.unit}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Consultas recibidas desde Rosi Asistente / Atención Web */}
        <section
          data-tour="support"
          className="rounded-2xl border p-5 space-y-3"
          style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-sm flex items-center gap-2">
              <MessageSquare className="w-4 h-4" style={{ color: "var(--brand-berry-ink)" }} />
              Consultas desde la web
            </h2>
            <span className="text-[11px] font-semibold" style={{ color: "var(--text-muted)" }}>
              {data.supportTickets.filter((t) => t.status === "open").length} abiertas
            </span>
          </div>

          {data.supportTickets.length === 0 ? (
            <p className="text-xs py-4 text-center" style={{ color: "var(--text-muted)" }}>
              No hay consultas pendientes desde el menú de atención web.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {data.supportTickets.map((ticket) => (
                <article
                  key={ticket.id}
                  className="rounded-xl border p-3.5 flex flex-col justify-between gap-3"
                  style={{
                    backgroundColor: "var(--bg-page)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                      <span style={{ color: "var(--brand-royal-ink)" }}>{ticket.ticketCode}</span>
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px]"
                        style={{
                          backgroundColor: ticket.status === "open" ? "var(--mango-soft)" : "var(--sky-soft)",
                          color: ticket.status === "open" ? "var(--brand-cacao-ink)" : "var(--brand-sky-ink)",
                        }}
                      >
                        {ticket.status === "open" ? "Pendiente" : "Atendida"}
                      </span>
                    </div>
                    <h3 className="text-xs font-bold">{ticket.subject}</h3>
                    <p className="text-xs break-words whitespace-pre-line" style={{ color: "var(--text-muted)" }}>
                      {ticket.message}
                    </p>
                    <p className="text-[11px] font-semibold" style={{ color: "var(--text-muted)" }}>
                      {ticket.customerName}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t" style={{ borderColor: "var(--border-subtle)" }}>
                    <button
                      type="button"
                      disabled={updatingTicketId === ticket.id}
                      onClick={() => toggleTicketStatus(ticket.id, ticket.status)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold border cursor-pointer"
                      style={{
                        borderColor: "var(--border-subtle)",
                        backgroundColor: "var(--bg-subtle)",
                      }}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" style={{ color: "var(--brand-berry-ink)" }} />
                      {ticket.status === "open" ? "Marcar atendida" : "Reabrir"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
