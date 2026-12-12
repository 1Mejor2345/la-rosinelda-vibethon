"use client";

import dynamic from "next/dynamic";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Route, X } from "lucide-react";
import { RosiPortrait } from "./RosiPortrait";
import type { HelpSection } from "./RosiConversation";

const loadConversation = () => import("./RosiConversation");
const Conversation = lazy(loadConversation);
const PublicTour = dynamic(() => import("./RosiTour").then(module => module.RosiTour));
const helpSections: HelpSection[] = ["portada", "catalogo", "arma-tu-helado", "promociones", "contacto", "contactanos"];
const iconButton = "grid size-11 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-white/15";

function currentSection(): HelpSection {
  const center = window.innerHeight / 2;
  return helpSections.find(id => {
    const bounds = document.getElementById(id)?.getBoundingClientRect();
    return bounds && bounds.top <= center && bounds.bottom > center;
  }) ?? "portada";
}

export function SupportAssistant({ english = false }: { english?: boolean }) {
  const openGuide = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [section, setSection] = useState<HelpSection>("portada");

  useEffect(() => {
    const viewport = window.visualViewport;
    const panel = dialog.current;
    if (!isOpen || !viewport || !panel) return;
    const fitKeyboard = () => {
      if (viewport.scale !== 1) return;
      panel.style.setProperty("--rosi-visible-height", viewport.height + "px");
      panel.style.setProperty("--rosi-keyboard", Math.max(0, innerHeight - viewport.height - viewport.offsetTop) + "px");
    };
    fitKeyboard();
    viewport.addEventListener("resize", fitKeyboard);
    viewport.addEventListener("scroll", fitKeyboard);
    return () => {
      viewport.removeEventListener("resize", fitKeyboard);
      viewport.removeEventListener("scroll", fitKeyboard);
      panel.style.removeProperty("--rosi-visible-height");
      panel.style.removeProperty("--rosi-keyboard");
    };
  }, [isOpen]);

  return (
    <div className="help-widget no-print">
      <button ref={launcher} type="button" title={english ? "Help from Rosi" : "Ayuda de Rosi"} aria-label={english ? "Help from Rosi" : "Ayuda de Rosi"} aria-haspopup="dialog" aria-expanded={isOpen} aria-controls="rosi-chat"
        onFocus={() => { void loadConversation().catch(() => {}); }}
        onPointerEnter={() => { void loadConversation().catch(() => {}); }}
        onClick={() => {
          setSection(currentSection());
          setHasOpened(true);
          dialog.current?.showModal();
          setIsOpen(true);
        }}
        className="help-launcher">
        <RosiPortrait pose="gatita" width={44} height={44} />
        <span>{english ? "Help" : "Ayuda"}</span>
      </button>
      <dialog ref={dialog} id="rosi-chat" aria-labelledby="rosi-chat-title" onClose={() => {
        setIsOpen(false);
        if (openGuide.current) {
          openGuide.current = false;
          setTourOpen(true);
        } else launcher.current?.focus({ preventScroll: true });
      }}
        className="rosi-chat overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0 text-[var(--text-main)] shadow-2xl">
        <div className="rosi-panel">
          <div className="flex shrink-0 items-center gap-2 bg-[var(--brand-red)] px-3 py-2 text-white sm:gap-3 sm:px-4">
            <RosiPortrait pose="gatita" width={36} height={36} className="size-9 rounded-full bg-white object-contain" />
            <h2 id="rosi-chat-title" className="grow">Rosi</h2>
            <button type="button" className="rosi-chat-guide" onClick={() => { openGuide.current = true; dialog.current?.close(); }}>
              <Route size={16} aria-hidden="true" />{english ? "Rosi’s tour" : "Guía de Rosi"}
            </button>
            <button type="button" aria-label={english ? "Close help" : "Cerrar ayuda"} onClick={() => dialog.current?.close()} className={iconButton}><X size={20} aria-hidden="true" /></button>
          </div>
          {hasOpened && (
            <Suspense fallback={<p role="status" className="p-4">{english ? "Opening chat…" : "Abriendo el chat…"}</p>}>
              <Conversation english={english} isOpen={isOpen} section={section} />
            </Suspense>
          )}
        </div>
      </dialog>
      {tourOpen && <PublicTour area="public" english={english} onFinish={() => setTourOpen(false)} />}
    </div>
  );
}
