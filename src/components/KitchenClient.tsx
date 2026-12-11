"use client";

import React, { useState } from "react";
import { ChefHat, CheckCircle2, Clock, RefreshCw } from "lucide-react";
import { AppShell, type NavUser } from "./AppShell";
import { formatEcuadorDateTime } from "@/lib/time";

export interface KitchenOrder {
  saleId: number;
  invoiceNumber: string;
  customerName: string;
  kitchenStatus: "preparing" | "ready" | "delivered";
  createdAt: string;
  items: Array<{ name: string; quantity: number; notes: string }>;
}

export function KitchenClient({
  user,
  initialOrders,
}: {
  user: NavUser;
  initialOrders: KitchenOrder[];
}) {
  const [orders, setOrders] = useState<KitchenOrder[]>(initialOrders);
  const [refreshing, setRefreshing] = useState(false);

  const reload = async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/kitchen");
      if (res.ok) {
        const d = await res.json();
        setOrders(d.orders);
      }
    } finally {
      setRefreshing(false);
    }
  };

  const advance = async (saleId: number, kitchenStatus: "preparing" | "ready" | "delivered") => {
    await fetch("/api/kitchen", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ saleId, kitchenStatus }),
    });
    await reload();
  };

  const columns: Array<{
    key: "preparing" | "ready" | "delivered";
    title: string;
    next?: "ready" | "delivered";
    nextLabel?: string;
    color: string;
  }> = [
    { key: "preparing", title: "En preparación", next: "ready", nextLabel: "Marcar Listo", color: "var(--brand-berry)" },
    { key: "ready", title: "Listo para entregar", next: "delivered", nextLabel: "Entregado", color: "var(--brand-royal)" },
    { key: "delivered", title: "Entregado", color: "#15803d" },
  ];

  return (
    <AppShell user={user}>
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold flex items-center gap-2">
              <ChefHat className="w-6 h-6" style={{ color: "var(--brand-berry)" }} />
              Pantalla de Cocina y Despacho
            </h1>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              Pedidos cobrados del día organizados por estado de entrega.
            </p>
          </div>
          <button
            type="button"
            onClick={reload}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold border cursor-pointer"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Actualizar
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {columns.map((col) => {
            const list = orders.filter((o) => o.kitchenStatus === col.key);
            return (
              <section
                key={col.key}
                className="rounded-2xl border p-4 space-y-3"
                style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
              >
                <div className="flex items-center justify-between pb-2 border-b" style={{ borderColor: "var(--border-subtle)" }}>
                  <h2 className="font-bold text-sm" style={{ color: col.color }}>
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
                  <p className="text-xs py-6 text-center" style={{ color: "var(--text-muted)" }}>
                    Sin pedidos en esta columna.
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
                            {formatEcuadorDateTime(order.createdAt).split(",")[1]}
                          </span>
                        </div>
                        <p className="text-xs font-semibold">{order.customerName}</p>
                        <ul className="space-y-1 text-xs">
                          {order.items.map((it, idx) => (
                            <li key={idx} className="flex justify-between">
                              <span>
                                <strong>×{it.quantity}</strong> {it.name}
                              </span>
                            </li>
                          ))}
                        </ul>
                        {col.next && col.nextLabel && (
                          <button
                            type="button"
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
