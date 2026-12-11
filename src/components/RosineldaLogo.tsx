import React from "react";

interface LogoProps {
  size?: "sm" | "md" | "lg";
  showSubtitle?: boolean;
}

/**
 * Logotipo oficial en SVG de La Rosinelda (`rosinelda_logo_Color.svg`).
 * Según la Guía Visual oficial, el nombre "Rosinelda" solo se usa como imagen del logo,
 * nunca renderizado como fuente de texto normal.
 */
export function RosineldaLogo({ size = "md", showSubtitle = true }: LogoProps) {
  const imgSize = size === "sm" ? 44 : size === "lg" ? 76 : 58;

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className="inline-flex items-center justify-center rounded-full bg-white p-1 border shadow-xs shrink-0"
        style={{
          width: imgSize + 6,
          height: imgSize + 6,
          borderColor: "var(--brand-beige)",
        }}
      >
        <img
          src="/brand/rosinelda_logo_Color.svg"
          alt="La Rosinelda — Heladería, Frutería y Cafetería desde 1988"
          width={imgSize}
          height={imgSize}
          className="w-full h-full object-contain"
        />
      </span>

      {showSubtitle && (
        <span className="flex flex-col leading-tight">
          <span className="font-display text-sm font-bold" style={{ color: "var(--text-main)" }}>
            Desde 1988
          </span>
          <span className="text-[11px] font-semibold" style={{ color: "var(--text-muted)" }}>
            Ibarra, Ecuador
          </span>
        </span>
      )}
    </span>
  );
}
