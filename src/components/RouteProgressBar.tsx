"use client";

import React from "react";
import { usePathname } from "next/navigation";

/**
 * Barra discreta de transición entre rutas basada en CSS puro sobre compositor
 * (no bloquea interacción y respeta prefers-reduced-motion).
 */
export function RouteProgressBar() {
  const pathname = usePathname();

  return (
    <div
      key={pathname}
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 z-50 h-[3px] pointer-events-none origin-left route-progress-bar opacity-0"
      style={{
        background: "linear-gradient(90deg, var(--brand-red), var(--brand-yellow), var(--brand-sky))",
      }}
    />
  );
}
