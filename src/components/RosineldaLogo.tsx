import React from "react";

interface LogoProps {
  size?: "sm" | "md" | "lg";
  showSubtitle?: boolean;
}

/**
 * Vibe Pack · Elemento 1: Logotipo oficial en SVG de La Rosinelda ("desde 1988")
 * con la paleta de marca (#E81F76, #2B5597, #F5CE3E) y acento tradicional cacao.
 */
export function RosineldaLogo({ size = "md", showSubtitle = true }: LogoProps) {
  const iconDim = size === "sm" ? 34 : size === "lg" ? 56 : 44;
  const titleCls = size === "sm" ? "text-lg" : size === "lg" ? "text-3xl" : "text-xl";

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={iconDim}
        height={iconDim}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0 drop-shadow-xs"
      >
        <circle cx="32" cy="32" r="30" fill="#FFFDF9" stroke="#E81F76" strokeWidth="2.5" />
        {/* Copo / espiral tricolor del helado Rosinelda */}
        <path
          d="M34 9C27 14 23 19 26 24C21 26 18 30 21 34C17 37 16 41 19 44H45C48 40 46 35 42 33C44 29 41 25 36 24C39 20 37 14 34 9Z"
          fill="#FFF4E6"
          stroke="#5C2D14"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Cinta fresa / frambuesa */}
        <path
          d="M33 11C31 16 32 20 35 23C30 22 28 18 33 11Z"
          fill="#E81F76"
        />
        {/* Cinta mango / vainilla */}
        <path
          d="M23 27C28 24 36 25 40 28C35 28 28 28 23 27Z"
          fill="#F5CE3E"
        />
        {/* Cinta cacao tradicional */}
        <path
          d="M20 36C27 33 37 33 43 37C37 37 26 37 20 36Z"
          fill="#5C2D14"
        />
        {/* Base marrón "1988" */}
        <rect x="17" y="43" width="30" height="10" rx="4" fill="#5C2D14" />
        <text
          x="32"
          y="50.2"
          textAnchor="middle"
          fill="#F5CE3E"
          fontSize="6.6"
          fontWeight="800"
          fontFamily="sans-serif"
          letterSpacing="0.5"
        >
          1988
        </text>
      </svg>

      <span className="flex flex-col leading-tight">
        <span className={`font-display font-bold tracking-tight ${titleCls}`} style={{ color: "var(--brand-berry)" }}>
          La Rosinelda
        </span>
        {showSubtitle && (
          <span className="text-[11px] font-semibold tracking-wide" style={{ color: "var(--text-muted)" }}>
            Heladería · Frutería · Ibarra
          </span>
        )}
      </span>
    </span>
  );
}
