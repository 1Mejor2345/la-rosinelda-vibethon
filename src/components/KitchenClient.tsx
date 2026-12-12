"use client";

import React, { useEffect, useEffectEvent, useState } from "react";
import { CheckCircle2, Clock, RefreshCw } from "lucide-react";
import { AppShell, type NavUser } from "./AppShell";
import type { KitchenOrder } from "@/lib/kitchen";

export function KitchenClient({
  user,
  initialOrders,
}: {
  user: NavUser;
  initialOrders: KitchenOrder[];
}) {
  const [orders, setOrders] = useState<KitchenOrder[]>(initialOrders);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [updating, setUpdating] = useState<number | null>(null);

  const reload = async () => {
    setError("");
    setRefreshing(true);
    try {
      const res = await fetch("/api/kitchen", { cache: "no-store", signal: AbortSignal.timeout(10000) });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setOrders(data.orders);
    } catch {
      setError("No pudimos cargar los pedidos. Pulsa Actualizar para reintentar.");
    } finally {
      setRefreshing(false);
    }
  };

  const poll = useEffectEvent(() => {
    if (!document.hidden && !refreshing && updating === null) void reload();
  });
  useEffect(() => {
    const timer = window.setInterval(poll, 15000);
    document.addEventListener("visibilitychange", poll);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", poll);
    };
  }, []);

  const advance = async (saleId: number, kitchenStatus: "preparing" | "ready" | "delivered") => {
    setUpdating(saleId);
    setError("");
    try {
      const response = await fetch("/api/kitchen", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ saleId, kitchenStatus }),
      });
      if (!response.ok) throw new Error();
      await reload();
    } catch {
      setError("No pudimos actualizar el pedido. Revisa su estado e intenta otra vez.");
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
    { key: "ready", title: "Listo para entregar", next: "delivered", nextLabel: "Marcar entregado", color: "var(--brand-royal)" },
    { key: "delivered", title: "Entregado", color: "#15803d" },
  ];

  return (
    <AppShell user={user}>
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold flex items-center gap-2">
              Cocina y despacho
            </h1>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              Pedidos de hoy y recogidas pendientes. Se actualizan automáticamente.
            </p>
          </div>
          <button
            type="button"
            onClick={reload}
            disabled={refreshing || updating !== null}
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold border cursor-pointer"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Actualizar
          </button>
        </div>

        {error && <p role="alert" className="wr-error">{error}</p>}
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
                        className="rounded-xl border p-3 space-y-2"
                        style={{ backgroundColor: "var(--bg-page)", borderColor: "var(--border-subtle)" }}
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono font-bold">{order.invoiceNumber}</span>
                          <span className="inline-flex items-center gap-1 text-[11px]" style={{ color: "var(--text-muted)" }}>
                            <Clock className="w-3 h-3" />
                            {new Intl.DateTimeFormat("es-EC", { timeStyle: "short", timeZone: "America/Guayaquil" }).format(new Date(order.createdAt))}
                          </span>
                        </div>
                        <p className="text-xs font-semibold">{order.customerName}</p>
                        {order.pickupCode && <p className="text-xs font-bold" style={{ color: "var(--brand-berry-ink)" }}>Recogida en tienda · {order.pickupCode}</p>}
                        <ul className="space-y-1 text-xs">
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
                            disabled={updating !== null || refreshing}
                            onClick={() => advance(order.saleId, col.next!)}
                            className="w-full rounded-xl py-2 text-xs font-bold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
                            style={{ backgroundColor: col.color }}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {col.nextLabel}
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
