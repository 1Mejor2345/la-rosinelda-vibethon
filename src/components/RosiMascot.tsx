"use client";

import React, { useEffect, useRef, useState } from "react";

type MascotStyle = "editorial" | "clay" | "pixel";

const MASCOT_STYLES: Array<{ id: MascotStyle; label: string }> = [
  { id: "editorial", label: "Editorial" },
  { id: "clay", label: "3D" },
  { id: "pixel", label: "Pixel" },
];

const SHORT_COMMENTS = [
  "¡Hola! Desde 1988 en Ibarra.",
  "Prueba la Copa Rosinelda.",
  "Fruta fresca cada mañana.",
  "Arma tu helado arriba.",
];

/**
 * Mascota fija en la barra del footer:
 * - Queda quieta en reposo para no distraer.
 * - Al hacer clic: salta, camina un tramo corto dentro de su carril y muestra un comentario breve.
 * - Incluye selector discreto 1/2/3 para probar las 3 propuestas de sprite en vivo.
 */
export function RosiMascot() {
  const [styleKey, setStyleKey] = useState<MascotStyle>("editorial");
  const [frame, setFrame] = useState<0 | 1 | 2 | 3>(0);
  const [offsetX, setOffsetX] = useState(0);
  const [facingLeft, setFacingLeft] = useState(false);
  const [commentIdx, setCommentIdx] = useState(0);
  const [showComment, setShowComment] = useState(false);
  const animTimerRef = useRef<number | null>(null);
  const endTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (animTimerRef.current) window.clearInterval(animTimerRef.current);
      if (endTimerRef.current) window.clearTimeout(endTimerRef.current);
    };
  }, []);

  const triggerPlay = () => {
    if (animTimerRef.current) window.clearInterval(animTimerRef.current);
    if (endTimerRef.current) window.clearTimeout(endTimerRef.current);

    setCommentIdx((i) => (i + 1) % SHORT_COMMENTS.length);
    setShowComment(true);
    setFrame(3); // Salto alegre

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reducedMotion) {
      endTimerRef.current = window.setTimeout(() => setFrame(0), 600);
      return;
    }

    let step = 0;
    const targetNext = offsetX > 36 ? 0 : 64;
    setFacingLeft(targetNext < offsetX);

    endTimerRef.current = window.setTimeout(() => {
      animTimerRef.current = window.setInterval(() => {
        step += 1;
        setFrame(step % 2 === 0 ? 1 : 2);
        setOffsetX((prev) => {
          const delta = targetNext > prev ? 8 : -8;
          const next = prev + delta;
          if ((delta > 0 && next >= targetNext) || (delta < 0 && next <= targetNext)) {
            if (animTimerRef.current) window.clearInterval(animTimerRef.current);
            setFrame(0);
            setFacingLeft(false);
            return targetNext;
          }
          return next;
        });
      }, 150);
    }, 360);
  };

  return (
    <div
      className="mt-6 pt-5 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      style={{ borderColor: "var(--border-subtle)" }}
    >
      {/* Carril reservado donde descansa y camina brevemente la mascota sin tocar el texto */}
      <div className="flex items-center gap-3 min-h-[78px]">
        <div className="w-[136px] h-[72px] flex items-end shrink-0">
          <div
            className="transition-transform duration-150 ease-linear shrink-0"
            style={{
              transform: `translate3d(${offsetX}px, 0, 0)`,
            }}
          >
            <button
              type="button"
              onClick={triggerPlay}
              className="block cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{ outlineColor: "var(--brand-red)" }}
              aria-label="Mascota de La Rosinelda. Haz clic para verla saltar y caminar."
              title="Haz clic para interactuar"
            >
              <img
                src={`/mascot/${styleKey}-${frame}.webp`}
                alt="Mascota La Rosinelda"
                width={64}
                height={64}
                className="w-16 h-16 object-contain select-none"
                style={{
                  transform: facingLeft ? "scaleX(-1)" : "none",
                  imageRendering: styleKey === "pixel" ? "pixelated" : "auto",
                }}
              />
            </button>
          </div>
        </div>

        {/* Comentario compacto, más pequeño y proporcionado que la mascota */}
        <p
          className="text-xs font-medium px-3 py-1.5 rounded-full border self-center transition-opacity"
          style={{
            backgroundColor: "var(--bg-subtle)",
            borderColor: "var(--border-subtle)",
            color: "var(--text-muted)",
          }}
        >
          {showComment ? SHORT_COMMENTS[commentIdx] : "Haz clic en la mascota"}
        </p>
      </div>

      {/* Selector discreto para probar las 3 propuestas de estilo en vivo */}
      <div className="flex items-center gap-1.5 self-start sm:self-center" role="group" aria-label="Estilo de mascota">
        {MASCOT_STYLES.map((st) => {
          const active = st.id === styleKey;
          return (
            <button
              key={st.id}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setStyleKey(st.id);
                setFrame(0);
              }}
              className="rounded-full px-2.5 py-1 text-[11px] font-semibold border cursor-pointer"
              style={{
                backgroundColor: active ? "var(--brand-brown)" : "transparent",
                color: active ? "#FFFFFF" : "var(--text-main)",
                borderColor: active ? "var(--brand-brown)" : "var(--border-subtle)",
              }}
            >
              {st.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
