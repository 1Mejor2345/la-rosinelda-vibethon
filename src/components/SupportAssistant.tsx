"use client";

import dynamic from "next/dynamic";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Route, X } from "lucide-react";
import { RosiPortrait } from "./RosiPortrait";
import avatar from "@/assets/rosi-avatar.webp";
import { currentStorefrontSection, type StorefrontSection } from "./storefront-section";
import "./support-assistant.css";

const loadConversation = () => import("./RosiConversation");
const Conversation = lazy(loadConversation);
const PublicTour = dynamic(() => import("./RosiTour").then(module => module.RosiTour));
const iconButton = "grid size-11 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-white/15";

export function SupportAssistant({ english = false, page = "storefront" }: { english?: boolean; page?: "storefront" | "menu" | "album" }) {
  const openGuide = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [section, setSection] = useState<StorefrontSection>("portada");

  function startTour() {
    openGuide.current = true;
    dialog.current?.close();
  }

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
      <button ref={launcher} type="button" title={english ? "Chat with Rosi" : "Chat con Rosi"} aria-label={english ? "Chat with Rosi" : "Chat con Rosi"} aria-haspopup="dialog" aria-expanded={isOpen} aria-controls="rosi-chat"
        onFocus={() => { void loadConversation().catch(() => {}); }}
        onPointerEnter={() => { void loadConversation().catch(() => {}); }}
        onClick={() => {
          setSection(page === "menu" ? "catalogo" : page === "album" ? "galeria" : currentStorefrontSection());
          setHasOpened(true);
          dialog.current?.showModal();
          setIsOpen(true);
        }}
        className="help-launcher">
        <RosiPortrait pose="gatita" width={44} height={44} alt={english ? "Rosi, the ice cream cat" : "Rosi, la gatita de helado"} />
        <span className="rosi-launch-label">Chat</span>
      </button>
      <dialog ref={dialog} id="rosi-chat" aria-labelledby="rosi-chat-title" onClose={() => {
        setIsOpen(false);
        if (openGuide.current) {
          openGuide.current = false;
          if (page === "menu") document.getElementById("pickup-guide")?.click();
          else setTourOpen(true);
        } else launcher.current?.focus({ preventScroll: true });
      }}
        className="rosi-chat overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0 text-[var(--text-main)] shadow-2xl">
        <div className="rosi-panel">
          <div className="rosi-head flex shrink-0 items-center gap-2 bg-[var(--brand-red)] px-3 py-2 text-white sm:gap-3 sm:px-4">
            <span aria-hidden="true" className="size-9 shrink-0 rounded-full bg-white bg-contain bg-center bg-no-repeat"
              style={{ backgroundImage: `url("${avatar.src}")` }} />
            <h2 id="rosi-chat-title" className="grow">Rosi</h2>
            {page !== "album" && <button type="button" className="rosi-chat-guide" onClick={startTour}>
              <Route size={16} aria-hidden="true" />{english ? "Rosi’s tour" : "Guía de Rosi"}
            </button>}
            <button type="button" aria-label={english ? "Close help" : "Cerrar ayuda"} onClick={() => dialog.current?.close()} className={iconButton}><X size={20} aria-hidden="true" /></button>
          </div>
          {hasOpened && (
            <Suspense fallback={<p role="status" className="p-4">{english ? "Opening chat…" : "Abriendo el chat…"}</p>}>
              <Conversation english={english} isOpen={isOpen} section={section} onTour={page === "album" ? undefined : startTour} />
            </Suspense>
          )}
        </div>
      </dialog>
      {tourOpen && <PublicTour area="public" english={english} onFinish={() => setTourOpen(false)} />}
    </div>
  );
}
