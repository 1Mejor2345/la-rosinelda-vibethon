"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, Images, Film, LoaderCircle, Pause, Play, Plus } from "lucide-react";
import type { getPublicCatalogData } from "@/lib/catalog";
import Image from "next/image";
import { ParlorFilm } from "./ParlorFilm";
import { TastingNotes } from "./TastingNotes";
import "./especialidades.css";

const products = [
  {id:"rosinelda", slug:"copa-rosinelda", es:"Copa Rosinelda", en:"Rosinelda Sundae", image:"copa-en-rojo", backup:"copa_rosinelda"},
  {id:"granizado", slug:"granizado-sabores", es:"Granizado de sabores", en:"Fruit Granita", image:"granizado-local", backup:"granizados_sabores"},
  {id:"waffle", slug:"waffle-fresas-helado", es:"Waffle con helado", en:"Waffle & Ice Cream", image:"waffle-local", backup:"waffles"},
  {id:"amor", slug:"copa-amor", es:"Copa Amor", en:"Amor Sundae", image:"amor-local", backup:"copa_amor"},
];
const clips = [
  ...products,
  {id:"latte", es:"Latte frío", en:"Iced Latte"},
  {id:"frisky", es:"Copa Frisky", en:"Frisky Sundae"},
  {id:"banana", es:"Banana Split", en:"Classic Banana Split"},
  {id:"frozen", es:"Frozen de sabores", en:"Frozen Drinks"},
  {id:"crepe", es:"Crepe de frutas", en:"Fruit Crêpe"},
  {id:"tropical", es:"Copa Tropical", en:"Tropical Sundae"},
  {id:"paletas", es:"Helados de palo", en:"Ice Pops"},
  {id:"mix", es:"Copa Mix", en:"Mix Sundae"},
  {id:"fresas", es:"Fresas con crema", en:"Strawberries & Cream"},
];
const interval = 5600;
const wrap = (n: number) => (n + products.length) % products.length;
const initial = { current: 0, previous: -1, direction: 1 };

export function Specialties({ english, catalog }: { english: boolean; catalog: ReturnType<typeof getPublicCatalogData> }) {
  const [frame, setFrame] = useState(initial);
  const {current, previous, direction} = frame;
  const [clip, setClip] = useState<number | null>(null);
  const [presented, setPresented] = useState<number | null>(null);
  const [videoOn, setVideoOn] = useState(true);
  const [error, setError] = useState(false);
  const [outgoing, setOutgoing] = useState<number | "photo" | null>(null);
  const [saveData, setSaveData] = useState(false);
  const swiped = useRef(false);
  const [choice, setChoice] = useState<boolean | null>(null);
  const [reduced, setReduced] = useState(false);
  const [visible, setVisible] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [exploring, setExploring] = useState(false);
  const [reading, setReading] = useState(false);
  const photo = useRef<HTMLDivElement>(null);
  const start = useRef<{x:number;y:number;id:number} | null>(null);
  const videos = clip !== null;
  const running = videos ? videoOn : choice ?? !reduced;
  const cycling = visible && running && !dragging && !exploring && (videos || !reading) && clip === presented;
  // Queue just one successor. The photo carousel has its own clock, films advance on ended.
  const queued = clip !== null && presented === clip && visible && videoOn && outgoing === null && !saveData
    ? (clip + 1) % clips.length
    : null;
  const item = presented === null ? products[current] : clips[presented];
  const language = english ? "en" : "es";
  // Keep short connecting words with the next word on narrow screens.
  const caption = item[language].replace(/ (con|de|&) /g, " $1\u00a0");

  useEffect(() => {
    const art = photo.current;
    if (!art) return;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const network = (navigator as Navigator & {connection?: {saveData?: boolean}}).connection;
    const syncMotion = () => setReduced(preference.matches || !!network?.saveData);
    let inView = false;
    const syncPage = () => setVisible(inView && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= .4;
      syncPage();
    }, {threshold:.4});
    observer.observe(art);
    syncMotion();
    setSaveData(!!network?.saveData);
    preference.addEventListener("change", syncMotion);
    document.addEventListener("visibilitychange", syncPage);
    return () => {
      observer.disconnect();
      preference.removeEventListener("change", syncMotion);
      document.removeEventListener("visibilitychange", syncPage);
    };
  }, []);

  const move = useCallback((by: number) => {
    setError(false);
    if (videos) {
      setVideoOn(true);
      setClip(last => last === null ? last : (last + by + clips.length) % clips.length);
    } else {
      setFrame(last => ({current:wrap(last.current + by), previous:last.current, direction:Math.sign(by)}));
    }
  }, [videos]);

  useEffect(() => {
    if (videos || !cycling) return;
    const timer = window.setTimeout(() => move(1), interval);
    return () => clearTimeout(timer);
  }, [current, videos, cycling, move]);

  // Keep the final frame underneath the incoming film through the short dissolve.
  useEffect(() => {
    if (outgoing === null) return;
    const timer = window.setTimeout(() => setOutgoing(null), 380);
    return () => clearTimeout(timer);
  }, [outgoing]);

  function photos() {
    // For video-only products, return to the photograph that started the reel.
    const target = presented !== null && presented < products.length ? presented : current;
    // A pause belongs to the previous slideshow. Start a fresh cycle unless
    // the device asks us to reduce motion or save data.
    setChoice(null);
    start.current = null;
    setDragging(false);
    swiped.current = false;
    setFrame({current:target, previous:-1, direction:1});
    setOutgoing(null);
    setClip(null);
    setPresented(null);
  }

  function changeMode() {
    setError(false);
    setExploring(false);
    if (videos) photos();
    else {
      setVideoOn(true);
      setClip(current);
    }
  }

  function down(event: ReactPointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    swiped.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
    start.current = {x:event.clientX, y:event.clientY, id:event.pointerId};
    setDragging(true);
  }
  function release(event: ReactPointerEvent<HTMLDivElement>) {
    const first = start.current;
    if (!first || event.pointerId !== first.id) return;
    start.current = null;
    setDragging(false);
    if (event.type !== "pointerup") return;
    const dx = event.clientX - first.x;
    swiped.current = Math.hypot(dx, event.clientY - first.y) > 9;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(event.clientY - first.y) * 1.35) move(dx > 0 ? -1 : 1);
  }

  function activate() {
    if (videos) setVideoOn(active => !active);
    else setExploring(open => !open);
  }

  function backToCover() {
    setExploring(false);
    photo.current?.focus({preventScroll:true});
  }

  useEffect(() => {
    const art = photo.current;
    const hero = art?.closest("section");
    if (!art || !hero) return;
    const pointer = matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)");
    function track(event: PointerEvent) {
      if (!art || !hero || !pointer.matches || event.pointerType !== "mouse" || art.getAttribute("aria-expanded") !== "false") return;
      const r = hero.getBoundingClientRect();
      art.style.setProperty("--dx", ((event.clientX - r.left) / r.width - .5) * -22 + "px");
      art.style.setProperty("--dy", ((event.clientY - r.top) / r.height - .5) * -12 + "px");
    }
    function rest() {
      art?.style.removeProperty("--dx");
      art?.style.removeProperty("--dy");
    }
    hero.addEventListener("pointermove", track);
    hero.addEventListener("pointerleave", rest);
    return () => {
      hero.removeEventListener("pointermove", track);
      hero.removeEventListener("pointerleave", rest);
    };
  }, []);

  const pauseLabel = videos
    ? (running ? (english ? "Pause video" : "Pausar video") : (english ? "Play video" : "Reproducir video"))
    : (running ? (english ? "Pause slideshow" : "Pausar carrusel") : (english ? "Resume slideshow" : "Reanudar carrusel"));
  const modeLabel = videos ? (english ? "Photos" : "Fotos") : "Videos";
  const backLabel = english ? "Back" : "Volver";
  const action = videos ? pauseLabel : exploring ? backLabel : english ? "What's inside?" : "¿Qué lleva?";
  const ModeIcon = videos && presented === null ? LoaderCircle : videos ? Images : Film;
  return (
    <div className="specialties" data-feature={products[current].id} data-mode={videos ? "video" : "photo"} data-direction={direction}
      data-exploring={exploring || undefined}
      role="group" aria-label={english ? "House specialties" : "Especialidades de la casa"}
      aria-roledescription={english ? "carousel" : "carrusel"}
      onKeyDown={e => {
        if (e.key === "Escape" && exploring) { backToCover(); return; }
        if (e.key === "Escape" && videos) { photos(); return; }
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          move(e.key === "ArrowLeft" ? -1 : 1);
        }
      }}>
      <div id="product-art" className="copa-art" ref={photo} role="button" tabIndex={0}
        aria-label={item[language] + " · " + action} data-action={action}
        aria-expanded={videos ? undefined : exploring}
        aria-controls={exploring ? "tasting" : undefined}
        onFocus={e => setReading(e.currentTarget.matches(":focus-visible"))}
        onBlur={() => setReading(false)}
        onClick={e => { if (!swiped.current || !e.detail) activate(); }}
        onKeyDown={e => {
          if (e.key === " " || e.key === "Enter") {
            e.preventDefault();
            if (!e.repeat) activate();
          }
        }}
        onPointerDown={down} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}>
        <div className="copa-camera" aria-hidden={presented !== null}
          data-cycling={!videos && cycling && !reduced}
          style={{"--photo-duration": interval + "ms"} as CSSProperties}>
          {products.map((item, index) => (
            <div key={item.id} className="feature-slide" data-flavor={item.id}
              data-position={current === index ? (previous < 0 ? "first" : "current") : previous === index ? "previous" : "idle"}
              aria-hidden={current !== index}>
              <div className="copa-photo">
                <Image src={"/escenas/" + item.image + ".webp"} alt={item[language]}
                  fill unoptimized preload={index === 0} fetchPriority={index === 0 ? "high" : "low"}
                  draggable={false} onError={event => {
                    if (event.currentTarget.getAttribute("src")?.startsWith("/escenas/")) {
                      event.currentTarget.src = "/images/products/" + item.backup + ".webp";
                    }
                  }} />
                {index === 0 && <svg className="copa-shine" aria-hidden="true" viewBox="0 0 1672 941">
                  <path className="syrup" d="M1620 -8 C1495 32 1535 103 1416 137 S1329 212 1240 231 Q1214 229 1224 282 L1227 318" pathLength={1} />
                  <g className="spark" transform="translate(1155 195)"><path d="M0 -29 Q2 -2 23 0 Q2 1 0 29 Q-2 2 -23 0 Q-2 -2 0 -29Z"/></g>
                  <g className="spark" transform="translate(1268 646)"><path d="M0 -26 Q1 -1 30 0 Q1 2 0 26 Q-1 1 -30 0 Q-2 -1 0 -26Z"/></g>
                </svg>}
              </div>
            </div>
          ))}
        </div>
        {videos && <div className="house-films" aria-busy={clip !== presented}>
          {clips.map((product, index) => (clip === index || presented === index || queued === index || outgoing === index) && (
            <ParlorFilm key={product.id} product={product.id} label={product[language]}
              shown={presented === index} outgoing={outgoing === index && presented !== index}
              playing={visible && videoOn && clip === index}
              onReady={() => {
                if (clip !== index || presented === index) return;
                // Wait for the first dissolve as well before decoding the next product.
                setOutgoing(reduced ? null : presented ?? "photo");
                setPresented(index);
              }}
              onEnded={() => { if (clip === index) move(1); }}
              onFailed={() => { if (clip === index) { photos(); setError(true); } }} />
          ))}
        </div>}
      </div>
      {exploring ? <TastingNotes catalog={catalog} english={english} item={products[current]} label={item[language]} />
      : <div className="feature-caption" aria-live={cycling ? "off" : "polite"} aria-atomic="true">
        <span key={item.id}>{caption}{!videos && <small aria-hidden="true"><Plus size={14} />{action}</small>}</span>
        <svg className="feature-trace" key={"trace-" + item.id} aria-hidden="true" viewBox="0 0 76 42" fill="none">
          <path pathLength="1" d="M2 38 Q49 42 70 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
          <circle cx="70" cy="7" r="4.5" fill="currentColor"/>
        </svg>
      </div>}
      <div className="feature-tools">
        {exploring && <button className="feature-return" type="button" onClick={backToCover}>
          <ArrowLeft aria-hidden="true" size={17} />{backLabel}
        </button>}
        <button className="feature-mode" type="button" onClick={changeMode} aria-controls="product-art"
          aria-label={videos ? (english ? "Show photos" : "Ver fotos") : (english ? "Show videos" : "Ver videos")}>
          <ModeIcon aria-hidden="true" size={17} /> {modeLabel}
        </button>
      </div>
      {error && <span className="feature-error" role="status">
        {english ? "Video unavailable. Showing photos." : "Video no disponible. Te muestro las fotos."}
      </span>}
      {!videos && <>
        {!exploring && <button type="button" className="feature-motion" aria-label={pauseLabel} onClick={() => setChoice(!running)}>
          {running ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />} {pauseLabel}
        </button>}
        <button type="button" className="feature-arrow feature-back" onClick={() => move(-1)}
          aria-label={english ? "Previous product" : "Producto anterior"}>
          <ChevronLeft aria-hidden="true"/>
        </button>
        <button type="button" className="feature-arrow feature-next" onClick={() => move(1)}
          aria-label={english ? "Next product" : "Producto siguiente"}>
          <ChevronRight aria-hidden="true"/>
        </button>
      </>}
    </div>
  );
}
