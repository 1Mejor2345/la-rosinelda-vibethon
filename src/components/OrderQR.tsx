"use client";

import { useMemo } from "react";
import QRCode from "qrcode";

// Mounted only after checkout or when opening the invoice. Vector modules
// keep the four-module quiet zone and sharp edges on a printed ticket.
export default function OrderQR({ value, label, size = 148 }: {
  value: string; label: string; size?: number;
}) {
  const { side, path } = useMemo(() => {
    const text = value.startsWith("/") ? new URL(value, window.location.origin).href : value;
    const { modules } = QRCode.create(text, { errorCorrectionLevel: "M" });
    let path = "";
    for (let row = 0; row < modules.size; row++) {
      for (let col = 0; col < modules.size; col++) {
        if (modules.get(row, col)) path += `M${col + 4} ${row + 4}h1v1h-1z`;
      }
    }
    return { side: modules.size + 8, path };
  }, [value]);

  return <svg role="img" aria-label={label} width={size} height={size} viewBox={`0 0 ${side} ${side}`}
    shapeRendering="crispEdges" style={{ maxWidth: "100%", height: "auto", flexShrink: 0 }}>
    <rect width={side} height={side} fill="white" />
    <path d={path} fill="black" />
  </svg>;
}
