"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, Camera, ChevronDown, ExternalLink, Film, Play, X } from "lucide-react";
import type { AlbumGroup, AlbumItem } from "@/lib/album";
import { publicPages } from "@/lib/public-seo";
import { PickupProductAction } from "./PickupProductAction";
import styles from "./album.module.css";

function MediaCard({ item, onOpen, english }: { item: AlbumItem; onOpen: () => void; english: boolean }) {
  const isFilm = item.group === "videos";
  const seconds = Math.round(item.duration ?? 0);
  return <button type="button" className={styles.card} aria-haspopup="dialog" id={item.id} aria-labelledby={item.id + "-caption"} onClick={onOpen}>
    <span className={styles.frame}>
      <Image src={item.preview} unoptimized width={item.width} height={item.height} alt={item.alt || item.title} loading="lazy" />
      {isFilm && <span className={styles.play}><Play size={18} fill="currentColor" aria-hidden="true" /></span>}
    </span>
    <span id={item.id + "-caption"} className={styles.caption}><span className="sr-only">{isFilm ? (english ? "Play " : "Reproducir ") : (english ? "Enlarge " : "Ampliar ")}</span>{item.title}
      {isFilm && <small>{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</small>}
    </span>
  </button>;
}

function FilmPlayer({ item, english }: { item: AlbumItem; english: boolean }) {
  const [source, setSource] = useState(item.src);
  const [failed, setFailed] = useState(false);
  if (failed) return <p className={styles.filmError}>{english ? "This video could not load." : "No se pudo cargar este video."}{" "}
    <a href={item.original} target="_blank" rel="noreferrer">{english ? "Watch the original" : "Ver el original"}</a></p>;
  return <video src={source} poster={item.preview} playsInline controls autoPlay muted preload="metadata"
    aria-label={item.title} onError={() => {
      if (item.fallback && source !== item.fallback) setSource(item.fallback);
      else setFailed(true);
    }} />;
}

type AlbumOffers = Record<string, { id: number; maxProducible: number; price: number }>;

function Viewer({ items, position, select, close, english, orderables }: {
  items: AlbumItem[]; position: number; select: (id: string) => void; close: () => void; english: boolean;
  orderables: AlbumOffers;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const start = useRef<{x: number; y: number} | null>(null);
  const item = items[position];
  const product = item.productSlug ? orderables[item.productSlug] : undefined;
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    closeButton.current?.focus({ preventScroll: true });
    return () => element?.close();
  }, []);
  function go(delta: number) {
    select(items[(position + delta + items.length) % items.length].id);
  }
  function keys(event: KeyboardEvent) {
    if (event.target instanceof HTMLVideoElement || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      go(event.key === "ArrowRight" ? 1 : -1);
    }
  }
  return <dialog ref={dialog} className={styles.viewer} aria-labelledby="album-item-title"
    onCancel={event => { event.preventDefault(); close(); }} onKeyDown={keys}
    onClick={event => { if (event.target === dialog.current) close(); }}>
    <div className={styles.viewerPanel} style={{ "--piece-ratio": item.width / item.height } as CSSProperties}>
      <header>
        <span>{position + 1} / {items.length}</span>
        <button type="button" ref={closeButton} aria-label={english ? "Close viewer" : "Cerrar visor"} onClick={close}><X size={21} /></button>
      </header>
      <div className={styles.screen} onTouchStart={event => {
        start.current = item.group !== "videos" && event.touches.length === 1 ? {x: event.touches[0].clientX, y: event.touches[0].clientY} : null;
      }} onTouchEnd={event => {
        const point = start.current;
        start.current = null;
        if (!point || !event.changedTouches.length) return;
        const dx = event.changedTouches[0].clientX - point.x;
        if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(event.changedTouches[0].clientY - point.y)) go(dx < 0 ? 1 : -1);
      }} onTouchCancel={() => { start.current = null; }}>
        {item.group === "videos" ? <FilmPlayer key={item.id} item={item} english={english} /> :
          <Image key={item.id} src={item.src} unoptimized width={item.width} height={item.height} alt={item.alt} loading="eager" />}
      </div>
      <footer>
        <button type="button" aria-label={english ? "Previous item" : "Pieza anterior"} onClick={() => go(-1)}><ArrowLeft size={20} /></button>
        <div aria-live="polite"><h2 id="album-item-title">{item.title}</h2>
          <a href={item.original} target="_blank" rel="noreferrer">{english ? "View original" : "Ver original"} <ExternalLink size={13} /></a>
        </div>
        <button type="button" aria-label={english ? "Next item" : "Pieza siguiente"} onClick={() => go(1)}><ArrowRight size={20} /></button>
      </footer>
      <div className={styles.order}>
        {product ? <PickupProductAction key={product.id} product={product} price={product.price} english={english} />
          : item.productSlug ? <span>{english ? "Currently off the menu" : "Fuera de carta por ahora"}</span>
          : <a href={publicPages.menu[english ? "en" : "es"]}>{english ? "Explore the pickup menu" : "Ver opciones para recoger"} <ArrowRight size={16} /></a>}
      </div>
    </div>
  </dialog>;
}

export function AlbumBrowser({ items, initialId, english, orderables }: { items: AlbumItem[]; initialId?: string; english: boolean; orderables: AlbumOffers }) {
  const [selected, setSelected] = useState(initialId);
  const opener = useRef<string | undefined>(initialId);
  const groups: {id: AlbumGroup; label: string}[] = [
    { id: "portadas", label: english ? "Posters" : "Portadas" },
    { id: "videos", label: english ? "Films" : "Videos" },
    { id: "fotografias", label: english ? "Photographs" : "Fotografías" },
  ];
  const current = items.find(item => item.id === selected);
  const peers = current ? items.filter(item => item.group === current.group) : [];
  function open(id: string) { opener.current = id; setSelected(id); }
  function close() {
    setSelected(undefined);
    if (initialId) {
      const url = new URL(window.location.href);
      url.searchParams.delete("pieza");
      window.history.replaceState(window.history.state, "", url);
    }
    const trigger = opener.current ? document.getElementById(opener.current) : null;
    requestAnimationFrame(() => trigger?.focus({ preventScroll: !initialId }));
  }
  return <>
    <nav className={styles.contents} aria-label={english ? "Album sections" : "Secciones del álbum"}>
      {groups.map(group => <a key={group.id} href={"#" + group.id}>{group.label} <ArrowDown size={15} /></a>)}
    </nav>
    {groups.map(({ id, label }) => {
      const entries = items.filter(item => item.group === id);
      if (!entries.length) return null;
      const limit = id === "videos" ? 4 : 6;
      function cards(list: AlbumItem[]) {
        return list.map(item => <MediaCard item={item} english={english} key={item.id} onOpen={() => open(item.id)} />);
      }
      return <section key={id} id={id} className={styles.group} data-media={id} aria-labelledby={"heading-" + id}>
        <div className={styles.sectionTitle}><h2 id={"heading-" + id}>{label}</h2>
          <span>{id === "videos" ? <Film size={17} /> : <Camera size={17} />} {entries.length}</span>
        </div>
        <div className={id === "videos" ? styles.filmSpread : styles.grid} data-opening>{cards(entries.slice(0, limit))}</div>
        {entries.length > limit && <details className={styles.more} open={entries.slice(limit).some(item => item.id === initialId) || undefined}>
          <summary>
            <span>{english ? "Show all" : "Ver"} {entries.length} {label.toLowerCase()}</span>
            <span>{english ? "Show fewer" : "Mostrar menos"}</span> <ChevronDown size={18} />
          </summary>
          <div className={styles.grid}>{cards(entries.slice(limit))}</div>
        </details>}
      </section>;
    })}
    {current && <Viewer items={peers} position={peers.indexOf(current)} select={setSelected} close={close} english={english} orderables={orderables} />}
  </>;
}
