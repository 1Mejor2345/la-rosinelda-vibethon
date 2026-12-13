"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Expand, LocateFixed, Minus, Plus, X } from "lucide-react";
import type { AtlasState, MapView, loadAtlas } from "./visit-atlas";

type MapControls = Awaited<ReturnType<typeof loadAtlas>>;
export function NeighborhoodMap({ listing, english }: { listing: string; english: boolean }) {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<AtlasState | null>(null);
  const host = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const controls = useRef<MapControls | null>(null);
  const titles: Record<MapView, string> = { barrio: english ? "Shop" : "Local", ibarra: "Ibarra", imbabura: "Imbabura", ecuador: "Ecuador" };
  useEffect(() => {
    if (!open || !host.current) return;
    const el = host.current;
    const request = new AbortController();
    async function start() {
      try {
        const { loadAtlas } = await import("./visit-atlas");
        request.signal.throwIfAborted();
        const atlas = await loadAtlas(el, { english, listing, signal: request.signal, onMove: setState });
        if (request.signal.aborted) atlas.remove();
        else {
          controls.current = atlas;
          el.focus({ preventScroll: true });
          requestAnimationFrame(() => {
            const figure = el.closest("figure");
            const dock = document.getElementById("parlor-main-nav");
            const bottom = dock && getComputedStyle(dock).position === "fixed" ? dock.getBoundingClientRect().top : innerHeight;
            if (figure && figure.getBoundingClientRect().bottom > bottom - 4) figure.scrollIntoView({ block: "center", behavior: "instant" });
          });
        }
      } catch {
        if (!request.signal.aborted) setFailed(true);
      }
    }
    void start();
    return () => {
      request.abort();
      controls.current?.remove();
      controls.current = null;
    };
  }, [open, attempt, listing, english]);
  function close() {
    setOpen(false);
    setState(null);
    setFailed(false);
    requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
  }
  return (
    <figure className="parlor-location-map" aria-label={english ? "Location of La Rosinelda in Ibarra" : "Ubicación de La Rosinelda en Ibarra"}>
      <div className="visit-map-stage">
        {(!open || !state) && <Image className="visit-map-preview" src="/brand/mapa-ibarra.svg"
          alt={english ? "La Rosinelda on Calle Bartolomé García near Avenida Teodoro Gómez de la Torre in Ibarra" :
            "La Rosinelda en la calle Bartolomé García, junto a la avenida Teodoro Gómez de la Torre en Ibarra"}
          fill loading="lazy" unoptimized />}
        {!state && <div className="visit-map-place" aria-hidden="true">
          <span className="atlas-pin" />
          <strong>La Rosinelda</strong>
        </div>}
        {!open ? <button type="button" ref={trigger} className="visit-map-explore" onClick={() => setOpen(true)}>
          <Expand size={16} aria-hidden="true" />{english ? "Explore map" : "Explorar mapa"}
        </button> : <>
          <div className="visit-atlas" ref={host} tabIndex={state ? 0 : -1}
            role="region" aria-label={english ? "Interactive map" : "Mapa interactivo"} aria-describedby="atlas-help"
            onKeyDown={event => {
              if (event.key === "Home") { event.preventDefault(); controls.current?.goTo("barrio"); }
              if (event.key === "Escape") { event.preventDefault(); close(); }
            }} />
          <span id="atlas-help" className="sr-only">{english
            ? "Arrow keys move the map. Plus and minus zoom. Home returns to the shop. Escape closes the map."
            : "Usa las flechas para mover el mapa, más y menos para cambiar el zoom, Inicio para volver al local y Escape para cerrar."}</span>
          <button type="button" className="atlas-close" onClick={close} aria-label={english ? "Close map" : "Cerrar mapa"}><X size={18} aria-hidden="true" /></button>
          {state && <div className="atlas-zoom" role="group" aria-label={english ? "Map controls" : "Controles del mapa"}>
            <button type="button" disabled={!state.canZoomIn} onClick={() => controls.current?.zoom(1)} aria-label={english ? "Zoom in" : "Acercar"}><Plus size={19} aria-hidden="true" /></button>
            <button type="button" disabled={!state.canZoomOut} onClick={() => controls.current?.zoom(-1)} aria-label={english ? "Zoom out" : "Alejar"}><Minus size={19} aria-hidden="true" /></button>
            <button type="button" onClick={() => controls.current?.goTo("barrio")} aria-label={english ? "Return to the shop" : "Volver al local"}><LocateFixed size={18} aria-hidden="true" /></button>
          </div>}
          {!state && <div className="atlas-message">
            <span role="status">{failed
              ? (english ? "The interactive map could not load." : "No se pudo cargar el mapa interactivo.")
              : (english ? "Opening map…" : "Abriendo mapa…")}</span>
            {failed && <button type="button" onClick={() => { setFailed(false); setAttempt(value => value + 1); }}>
              {english ? "Try again" : "Reintentar"}
            </button>}
          </div>}
        </>}
        <div className="visit-map-credits">
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a>
          {state && <a href="/cartografia/fuentes.txt" target="_blank" rel="noreferrer">{english ? "Sources" : "Fuentes"}</a>}
        </div>
      </div>
      {state && <figcaption className="atlas-views" aria-label={english ? "Map views" : "Vistas del mapa"}>
        {(Object.keys(titles) as MapView[]).map(view => <button key={view} type="button" aria-pressed={state.view === view}
          onClick={() => controls.current?.goTo(view)}>{titles[view]}</button>)}
      </figcaption>}
    </figure>
  );
}
