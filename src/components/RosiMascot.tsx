"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import { MessageCircle, Pause, Play, X } from "lucide-react";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const mql = window.matchMedia(REDUCED_MOTION_QUERY);
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

function getReducedMotionSnapshot() {
  return typeof window !== "undefined" && window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

type MascotPose = "idle" | "walk" | "jump" | "talk";

const MASCOT_TIPS = [
  "¡Hola! Soy Rosi. Haz clic en mí para saltar o pedir ayuda.",
  "Desde 1988 preparando helados artesanales en Ibarra.",
  "¿No sabes qué pedir? Abre Atención IA y te recomiendo un sabor.",
  "¿Necesitas cotizar un evento? Te ayudamos a enviarnos un correo.",
];

function RosiSprite({
  pose,
  frame,
  facingLeft,
}: {
  pose: MascotPose;
  frame: number;
  facingLeft: boolean;
}) {
  // Ciclo de 4 cuadros para caminar / saludar
  const stepPhase = pose === "walk" ? frame % 4 : 0;
  const leftLegY = stepPhase === 1 ? -4 : stepPhase === 3 ? 1 : 0;
  const rightLegY = stepPhase === 3 ? -4 : stepPhase === 1 ? 1 : 0;
  const bobY = pose === "walk" && stepPhase % 2 === 1 ? -2 : 0;
  const armAngle = pose === "jump" ? -38 : pose === "talk" ? -24 : stepPhase === 1 ? 14 : stepPhase === 3 ? -14 : 0;
  const isBlinking = pose === "idle" && frame % 12 === 11;

  return (
    <svg
      width="56"
      height="66"
      viewBox="0 0 64 76"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      style={{
        transform: `translateY(${bobY}px) scaleX(${facingLeft ? -1 : 1})`,
        transition: "transform 140ms ease-out",
      }}
    >
      {/* Sombra en el piso */}
      <ellipse
        cx="32"
        cy="71"
        rx={pose === "jump" ? 11 : 16}
        ry="3.5"
        fill="#61340E"
        fillOpacity="0.18"
      />

      {/* Patitas animadas */}
      <g transform={`translate(0, ${leftLegY})`}>
        <rect x="22" y="59" width="5" height="9" rx="2.5" fill="#875C38" />
        <ellipse cx="25.5" cy="68" rx="4.5" ry="2.6" fill="#61340E" />
      </g>
      <g transform={`translate(0, ${rightLegY})`}>
        <rect x="36" y="59" width="5" height="9" rx="2.5" fill="#875C38" />
        <ellipse cx="39.5" cy="68" rx="4.5" ry="2.6" fill="#61340E" />
      </g>

      {/* Bracito izquierdo */}
      <path
        d="M16 46 C10 44, 9 39, 13 36"
        stroke="#875C38"
        strokeWidth="4"
        strokeLinecap="round"
        transform={`rotate(${-armAngle} 16 46)`}
      />

      {/* Bracito derecho */}
      <path
        d="M48 46 C54 42, 55 36, 51 33"
        stroke="#875C38"
        strokeWidth="4"
        strokeLinecap="round"
        transform={`rotate(${armAngle} 48 46)`}
      />

      {/* Copo tricolor inspirado en rosinelda_logo_Color.svg */}
      <path
        d="M34 6 C26 12, 23 18, 25 23 C19 25, 16 30, 19 35 C15 38, 15 43, 18 46 H47 C50 42, 48 36, 44 34 C46 29, 43 24, 37 22 C40 17, 38 11, 34 6 Z"
        fill="#FFFFFF"
        stroke="#61340E"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Cintas oficiales del copo: Rojo, Amarillo, Marrón claro y Beige */}
      <path d="M33 8.5 C30 14, 31 19, 36 21 C31 20, 28 16, 33 8.5 Z" fill="#BB1F34" />
      <path d="M22 26 C28 23, 37 24, 41 27 C35 28, 28 27, 22 26 Z" fill="#FBD356" />
      <path d="M19 35 C27 32, 37 32, 44 36 C37 37, 26 37, 19 35 Z" fill="#875C38" />
      <path d="M21 41 C28 39, 37 39, 44 42 C37 43, 27 43, 21 41 Z" fill="#D9C090" />

      {/* Vasito Marrón principal "1988" con pañoleta Celeste */}
      <rect x="16" y="45" width="32" height="15" rx="5" fill="#61340E" />
      <path d="M18 46 H46 L42 50 H22 Z" fill="#7DCBE3" />
      <text
        x="32"
        y="57.2"
        textAnchor="middle"
        fill="#FBD356"
        fontSize="7"
        fontWeight="800"
        fontFamily="sans-serif"
      >
        1988
      </text>

      {/* Rostro expresivo */}
      {pose === "jump" ? (
        <>
          <path d="M24 31 Q26 28 28 31" stroke="#61340E" strokeWidth="2" strokeLinecap="round" />
          <path d="M35 31 Q37 28 39 31" stroke="#61340E" strokeWidth="2" strokeLinecap="round" />
        </>
      ) : isBlinking ? (
        <>
          <line x1="24" y1="30" x2="28" y2="30" stroke="#61340E" strokeWidth="2" strokeLinecap="round" />
          <line x1="35" y1="30" x2="39" y2="30" stroke="#61340E" strokeWidth="2" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="26" cy="30" r="2.2" fill="#61340E" />
          <circle cx="37" cy="30" r="2.2" fill="#61340E" />
          <circle cx="26.7" cy="29.3" r="0.7" fill="#FFFFFF" />
          <circle cx="37.7" cy="29.3" r="0.7" fill="#FFFFFF" />
        </>
      )}

      {/* Mejillas y sonrisa */}
      <circle cx="22.5" cy="33.5" r="2.1" fill="#BB1F34" fillOpacity="0.35" />
      <circle cx="40.5" cy="33.5" r="2.1" fill="#BB1F34" fillOpacity="0.35" />
      {pose === "talk" || pose === "jump" ? (
        <path d="M28.5 34 Q31.5 38 34.5 34 Z" fill="#BB1F34" stroke="#61340E" strokeWidth="1.2" />
      ) : (
        <path d="M28.5 34 Q31.5 36.8 34.5 34" stroke="#61340E" strokeWidth="1.6" strokeLinecap="round" />
      )}
    </svg>
  );
}

export function RosiMascot({ onOpenAssistant }: { onOpenAssistant: () => void }) {
  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false
  );
  const [hidden, setHidden] = useState(false);
  const [manualPaused, setManualPaused] = useState(false);
  const paused = manualPaused || prefersReducedMotion;
  const [pose, setPose] = useState<MascotPose>("walk");
  const [frame, setFrame] = useState(0);
  const [xPx, setXPx] = useState(28);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [tipIndex, setTipIndex] = useState(0);
  const [showBubble, setShowBubble] = useState(true);
  const [hopKey, setHopKey] = useState(0);

  // Ciclo de sprites y caminata suave de lado a lado sin tapar contenido
  useEffect(() => {
    if (hidden || paused) return;

    const timer = window.setInterval(() => {
      setFrame((f) => f + 1);
      setXPx((prev) => {
        if (pose === "jump" || pose === "talk") return prev;
        const maxRight = Math.max(16, Math.min(window.innerWidth - (showBubble ? 305 : 175), 920));
        const next = prev + direction * 5;
        if (next >= maxRight) {
          setDirection(-1);
          return maxRight;
        }
        if (next <= 16) {
          setDirection(1);
          return 16;
        }
        return next;
      });
    }, 150);

    return () => window.clearInterval(timer);
  }, [hidden, paused, direction, pose, showBubble]);

  const handleMascotClick = () => {
    setHopKey((k) => k + 1);
    setPose("jump");
    setShowBubble(true);
    setTipIndex((i) => (i + 1) % MASCOT_TIPS.length);
    window.setTimeout(() => {
      setPose(paused ? "idle" : "walk");
    }, 650);
  };

  if (hidden) {
    return (
      <div className="fixed bottom-3 right-3 z-40 no-print">
        <button
          type="button"
          onClick={() => setHidden(false)}
          className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold border shadow-md cursor-pointer"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--brand-beige)",
            color: "var(--text-main)",
          }}
        >
          <MessageCircle className="w-3.5 h-3.5" style={{ color: "var(--brand-red)" }} />
          <span>Mostrar a Rosi · Ayuda</span>
        </button>
      </div>
    );
  }

  return (
    <div
      className="fixed bottom-0 inset-x-0 z-40 pointer-events-none no-print overflow-hidden"
      aria-label="Mascota interactiva Rosi"
    >
      <div className="relative h-24 w-full max-w-6xl mx-auto">
        {/* Personaje en movimiento en el borde inferior */}
        <div
          className="absolute bottom-1 left-0 flex items-end gap-2 pointer-events-auto"
          style={{
            transform: `translate3d(${xPx}px, 0, 0)`,
            transition: "transform 150ms linear",
          }}
        >
          <button
            key={hopKey}
            type="button"
            onClick={handleMascotClick}
            className="cursor-pointer rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 rosi-hop"
            style={{ outlineColor: "var(--brand-red)" }}
            aria-label="Rosi, mascota de La Rosinelda. Haz clic para saltar o ver sugerencias."
            title="Haz clic en Rosi"
          >
            <RosiSprite pose={paused && pose === "walk" ? "idle" : pose} frame={frame} facingLeft={direction === -1} />
          </button>

          {showBubble && (
            <div
              className="mb-3 max-w-[205px] sm:max-w-[265px] rounded-2xl border px-3 py-2 shadow-md text-xs flex flex-col gap-1.5"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--brand-beige)",
                color: "var(--text-main)",
              }}
            >
              <p className="leading-snug font-medium">{MASCOT_TIPS[tipIndex]}</p>
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPose("talk");
                    onOpenAssistant();
                  }}
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
                  style={{ backgroundColor: "var(--brand-red)" }}
                >
                  <MessageCircle className="w-3 h-3" />
                  Atención IA
                </button>
                <button
                  type="button"
                  onClick={() => setShowBubble(false)}
                  className="text-[11px] font-semibold underline cursor-pointer"
                  style={{ color: "var(--text-muted)" }}
                >
                  Minimizar
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Controles accesibles WCAG 2.2.2 (Pausar / Abrir Ayuda / Ocultar) */}
        <div className="absolute bottom-2.5 right-3 flex items-center gap-1.5 pointer-events-auto">
          {!showBubble && (
            <button
              type="button"
              onClick={onOpenAssistant}
              className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold text-white shadow cursor-pointer"
              style={{ backgroundColor: "var(--brand-red)" }}
            >
              <MessageCircle className="w-3.5 h-3.5" />
              Atención IA
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              const nextPaused = !paused;
              setManualPaused(nextPaused);
              setPose(nextPaused ? "idle" : "walk");
            }}
            className="rounded-full p-2 border shadow-xs cursor-pointer"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--brand-beige)",
              color: "var(--text-main)",
            }}
            aria-label={paused ? "Reanudar caminata de Rosi" : "Pausar caminata de Rosi"}
            title={paused ? "Reanudar mascota" : "Pausar mascota"}
          >
            {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => setHidden(true)}
            className="rounded-full p-2 border shadow-xs cursor-pointer"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--brand-beige)",
              color: "var(--text-muted)",
            }}
            aria-label="Ocultar mascota"
            title="Ocultar mascota"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
