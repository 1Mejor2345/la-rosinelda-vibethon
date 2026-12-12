"use client";

import React, { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

/**
 * Vibe Pack · Interacción obligatoria: Selector Claro / Oscuro
 * sincronizado con <meta name="color-scheme"> y localStorage sin FOUC.
 */
export function ThemeToggle({ english = false }: { english?: boolean }) {
  const [scheme, setScheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const sync = () => {
      const stored = localStorage.getItem("color-scheme");
      if (stored === "dark" || stored === "light") {
        setScheme(stored);
      } else {
        setScheme(window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
      }
    };
    sync();
    const onStorage = (e: StorageEvent) => {
      if (e.key === "color-scheme") sync();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const toggle = () => {
    const next = scheme === "dark" ? "light" : "dark";
    const meta = document.querySelector('meta[name="color-scheme"]');
    const osDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const osScheme = osDark ? "dark" : "light";

    if (next === osScheme) {
      localStorage.removeItem("color-scheme");
      if (meta) meta.setAttribute("content", "light dark");
    } else {
      localStorage.setItem("color-scheme", next);
      if (meta) meta.setAttribute("content", next);
    }
    setScheme(next);
  };

  const label = scheme === "dark"
    ? (english ? "Switch to light mode" : "Cambiar a modo claro")
    : (english ? "Switch to dark mode" : "Cambiar a modo oscuro");

  return (
    <button
      type="button"
      onClick={toggle}
      data-theme-toggle=""
      aria-label={label}
      title={label}
      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold border transition-transform active:scale-95 cursor-pointer"
      style={{
        backgroundColor: "var(--bg-subtle)",
        borderColor: "var(--border-subtle)",
        color: "var(--text-main)",
      }}
    >
      {scheme === "dark" ? (
        <>
          <Sun className="w-3.5 h-3.5" style={{ color: "var(--brand-mango)" }} />
          <span className="hidden sm:inline">{english ? "Light" : "Claro"}</span>
        </>
      ) : (
        <>
          <Moon className="w-3.5 h-3.5" style={{ color: "var(--brand-royal)" }} />
          <span className="hidden sm:inline">{english ? "Dark" : "Oscuro"}</span>
        </>
      )}
    </button>
  );
}
