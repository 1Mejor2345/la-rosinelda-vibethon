"use client";

import React, { useEffect, useEffectEvent, useRef, useState } from "react";
import { CalendarClock, CheckCircle2, Clock, RefreshCw, ShoppingBag, Store } from "lucide-react";
import { formatPickupAt } from "@/lib/pickup-schedule";
import { AppShell, type NavUser } from "./AppShell";
import type { KitchenOrder } from "@/lib/kitchen";

const localTime = new Intl.DateTimeFormat("es-EC", { timeStyle: "short", timeZone: "America/Guayaquil" });

export function KitchenClient({
  user,
  initialOrders,
}: {
  user: NavUser;
  initialOrders: KitchenOrder[];
}) {
  const [orders, setOrders] = useState<KitchenOrder[]>(initialOrders);
  const [refreshing, setRefreshing] = useState(false);
  const read = useRef<AbortController | null>(null);
  const [disconnected, setDisconnected] = useState(false);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState<number | null>(null);

  const reload = async (manual = false) => {
    if (read.current) return;
    const request = new AbortController();
    read.current = request;
    const deadline = window.setTimeout(() => request.abort(), 10000);
    if (manual) {
      setError("");
      setRefreshing(true);
    }
    try {
      const res = await fetch("/api/kitchen", { cache: "no-store", signal: request.signal });
      if (!res.ok) throw new Error();
      const data = await res.json();
      if (read.current !== request) return;
      setDisconnected(false);
      setOrders(data.orders);
    } catch {
      if (read.current === request) setDisconnected(true);
    } finally {
      window.clearTimeout(deadline);
      if (read.current === request) {
        read.current = null;
        if (manual) setRefreshing(false);
      }
    }
  };

  const poll = useEffectEvent(() => {
    if (!document.hidden && !refreshing && updating === null) void reload();
  });
  useEffect(() => {
    const timer = window.setInterval(poll, 3000);
    window.addEventListener("online", poll);
    document.addEventListener("visibilitychange", poll);
    return () => {
      read.current?.abort();
      read.current = null;
      window.clearInterval(timer);
      window.removeEventListener("online", poll);
      document.removeEventListener("visibilitychange", poll);
    };
  }, []);

  const advance = async (saleId: number, kitchenStatus: "ready" | "delivered") => {
    // A background read started before the tap must never undo a confirmed change.
    read.current?.abort();
    read.current = null;
    setUpdating(saleId);
    setError("");
    try {
      const response = await fetch("/api/kitchen", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ saleId, kitchenStatus }),
        signal: AbortSignal.timeout(10000),
      });
      if (response.status === 409 || response.status === 404) {
        setError("Este pedido cambió en otra pantalla. Comprueba la lista actualizada.");
        await reload();
        return;
      }
      if (!response.ok) throw new Error();
      setOrders(current => current.map(order => order.saleId === saleId ? { ...order, kitchenStatus } : order));
    } catch {
      setError("No pudimos confirmar el cambio. Revisa el estado del pedido antes de reintentar.");
      await reload();
    } finally {
      setUpdating(null);
    }
  };

  const columns: Array<{
    key: "preparing" | "ready" | "delivered";
    title: string;
    next?: "ready" | "delivered";
    nextLabel?: string;
    color: string;
  }> = [
    { key: "preparing", title: "En preparación", next: "ready", nextLabel: "Marcar listo", color: "var(--brand-berry)" },
    { key: "ready", title: "Listo para retirar", next: "delivered", nextLabel: "Marcar entregado", color: "var(--brand-royal)" },
    { key: "delivered", title: "Entregado", color: "#15803d" },
  ];

  return (
    <AppShell user={user}>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold flex items-center gap-2">
              Cocina y despacho
            </h1>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              Pedidos de hoy y recogidas pendientes. Actualización cada 3 segundos.
            </p>
          </div>
          <button
            type="button"
            onClick={() => reload(true)}
            disabled={refreshing || updating !== null}
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold border cursor-pointer"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Actualizar
          </button>
        </div>

        {error && <p role="alert" className="wr-error">{error}</p>}
        {disconnected && <p role="status" className="wr-error">Sin conexión con cocina. Mostramos la última lista disponible mientras reintentamos.</p>}
        <p className="sr-only" role="status">
          En preparación, {orders.filter(order => order.kitchenStatus === "preparing").length}.
          Listos para retirar, {orders.filter(order => order.kitchenStatus === "ready").length}.
        </p>
        <div className="wr-kitchen grid grid-cols-1 md:grid-cols-3 gap-4">
          {columns.map((col) => {
            const list = orders.filter((o) => o.kitchenStatus === col.key);
            return (
              <section
                key={col.key}
                data-stage={col.key}
                className="rounded-2xl border p-4 space-y-3"
                style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
              >
                <div className="flex items-center justify-between pb-2 border-b" style={{ borderColor: "var(--border-subtle)" }}>
                  <h2 className="font-bold text-sm" style={{ color: "var(--text-main)" }}>
                    {col.title}
                  </h2>
                  <span
                    className="rounded-full px-2.5 py-0.5 text-xs font-extrabold"
                    style={{ backgroundColor: "var(--bg-subtle)" }}
                  >
                    {list.length}
                  </span>
                </div>

                {list.length === 0 ? (
                  <p className="text-xs py-8 text-center" style={{ color: "var(--text-muted)" }}>
                    Sin pedidos.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {list.map((order) => (
                      <article
                        key={order.saleId}
                        aria-labelledby={`order-${order.saleId}`}
                        className="rounded-xl border p-3 space-y-2 [overflow-wrap:anywhere]"
                        style={{ backgroundColor: "var(--bg-page)", borderColor: "var(--border-subtle)" }}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1 text-xs" style={{ color: "var(--text-muted)" }}>
                          <span className="inline-flex items-center gap-1 font-semibold">
                            {order.pickupCode ? <ShoppingBag aria-hidden="true" size={14} /> : <Store aria-hidden="true" size={14} />}
                            {order.pickupCode ? "Web" : "Caja"}
                          </span>
                          <time dateTime={order.createdAt} className="inline-flex items-center gap-1">
                            <Clock aria-hidden="true" className="w-3 h-3" />
                            {localTime.format(new Date(order.createdAt))}
                          </time>
                        </div>
                        <h3 id={`order-${order.saleId}`} className="font-mono text-lg font-bold leading-tight" style={{ color: "var(--brand-berry-ink)" }}>
                          <span className="sr-only">Pedido </span>{order.pickupCode ?? order.invoiceNumber.slice(-4)}
                        </h3>
                        {order.pickupAt && <time dateTime={order.pickupAt} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-bold"
                          style={{ backgroundColor: "var(--brand-yellow)", color: "#4e2a10" }}>
                          <CalendarClock aria-hidden="true" size={16} />Retiro · {formatPickupAt(order.pickupAt)}
                        </time>}
                        <p className="flex flex-wrap items-center justify-between gap-1 text-xs">
                          <strong>{order.customerName}</strong>
                          <span className="tabular-nums" style={{ color: "var(--text-muted)" }}>{order.invoiceNumber}</span>
                        </p>
                        <ul className="space-y-1 border-t pt-2 text-sm" style={{ borderColor: "var(--border-subtle)" }}>
                          {order.items.map((it, idx) => (
                            <li key={idx} className="flex justify-between">
                              <span>
                                <strong>×{it.quantity}</strong> {it.name}
                                {it.notes && <span className="block" style={{ color: "var(--text-muted)" }}>{it.notes}</span>}
                              </span>
                            </li>
                          ))}
                        </ul>
                        {col.next && col.nextLabel && (
                          <button
                            type="button"
                            aria-describedby={`order-${order.saleId}`}
                            aria-busy={updating === order.saleId}
                            disabled={updating !== null || refreshing}
                            onClick={() => advance(order.saleId, col.next!)}
                            className="w-full min-h-11 rounded-xl py-2 text-sm font-bold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-70"
                            style={{ backgroundColor: col.color }}
                          >
                            {updating === order.saleId ? <RefreshCw aria-hidden="true" size={15} className="animate-spin" /> : <CheckCircle2 aria-hidden="true" size={15} />}
                            {updating === order.saleId ? "Guardando…" : col.nextLabel}
                          </button>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
