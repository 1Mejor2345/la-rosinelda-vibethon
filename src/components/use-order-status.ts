"use client";

import { useEffect, useReducer, useState } from "react";

export type TrackedOrder = {
  code: string;
  pickupAt?: string;
  status: "preparing" | "ready" | "delivered" | "voided";
  items: { name: string; quantity: number; notes: string }[];
  rating: number | null;
};

export const stages = ["preparing", "ready", "delivered"] as const;
export function orderLabels(english: boolean) {
  return english
    ? { preparing: "In the kitchen", ready: "Ready for pickup", delivered: "Picked up", voided: "Order cancelled" }
    : { preparing: "En preparación", ready: "Listo para retirar", delivered: "Entregado", voided: "Pedido anulado" };
}

// One request at a time. A hidden tab catches up as soon as it becomes visible.
export function useOrderStatus(token: string) {
  const [order, setOrder] = useState<TrackedOrder>();
  const [error, setError] = useState<"missing" | "network">();
  const [attempt, refresh] = useReducer(n => n + 1, 0);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let request: AbortController | undefined;
    function pause() {
      clearTimeout(timer);
      request?.abort();
    }
    async function load() {
      pause();
      if (document.hidden) return;
      const controller = new AbortController();
      request = controller;
      try {
        const response = await fetch("/api/tracking", {
          cache: "no-store", headers: { Authorization: "Bearer " + token },
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]),
        });
        if (controller.signal.aborted) return;
        if (response.status === 404) {
          setOrder(undefined);
          setError("missing");
          return;
        }
        if (!response.ok) throw new Error();
        const next: TrackedOrder = await response.json();
        if (controller.signal.aborted) return;
        setError(undefined);
        setOrder(old => old?.status === next.status && old.rating === next.rating ? old : next);
        if (next.status === "preparing" || next.status === "ready") timer = setTimeout(load, 3000);
      } catch {
        if (controller.signal.aborted) return;
        setError("network");
        timer = setTimeout(load, 7000);
      }
    }
    void load();
    document.addEventListener("visibilitychange", load);
    window.addEventListener("online", load);
    return () => {
      pause();
      document.removeEventListener("visibilitychange", load);
      window.removeEventListener("online", load);
    };
  }, [token, attempt]);
  return { order, error, refresh };
}
