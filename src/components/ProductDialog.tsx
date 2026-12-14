"use client";

import { useEffect, useId, useRef, useState, type TouchEvent } from "react";
import { Check, ChevronLeft, ChevronRight, Copy, MessageCircle, Share2, X } from "lucide-react";
import type { getPublicCatalogData } from "@/lib/catalog";
import { formatUsd, salePriceWithTax, withTax } from "@/lib/money";
import { menuCategories } from "@/lib/menu-categories";
import { editorialFilms } from "@/lib/editorial-films";
import { CatalogPhoto } from "./CatalogPhoto";
import { ProductFilm } from "./ProductFilm";
import { PickupProductAction } from "./PickupProductAction";
import { ConeFlavorPicker } from "./ConeFlavorPicker";
import { coneScoops } from "@/lib/sundae-order";
import { productPath } from "@/lib/product-link";
import styles from "./product-film.module.css";

export type GalleryProduct = Awaited<ReturnType<typeof getPublicCatalogData>>["products"][number];

function ShareProduct({ product, english }: { product: GalleryProduct; english: boolean }) {
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState<"ready" | "copied" | "manual">("ready");
  const panel = useId();
  const label = english ? "Share product" : "Compartir producto";
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus("copied");
    } catch {
      setStatus("manual");
    }
  }
  return <>
    <button type="button" className={styles.share} title={label} aria-label={label}
      aria-expanded={!!url} aria-controls={panel} onClick={() => {
        setStatus("ready");
        setUrl(url ? "" : new URL(productPath(product.slug, english), window.location.origin).href);
      }}>
      <Share2 size={18} aria-hidden="true" />
    </button>
    <div id={panel} className={styles.sharePanel} hidden={!url}>
      {url && <>
        <a href={"https://wa.me/?text=" + encodeURIComponent(product.name + " · La Rosinelda\n" + url)}
          target="_blank" rel="noopener noreferrer">
          <MessageCircle size={17} aria-hidden="true" /> WhatsApp
        </a>
        <button type="button" onClick={copyLink}>
          {status === "copied" ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}
          <span aria-live="polite">{status === "copied" ? (english ? "Copied" : "Copiado") : (english ? "Copy link" : "Copiar enlace")}</span>
        </button>
        {status === "manual" && <input aria-label={english ? "Product link" : "Enlace del producto"}
          type="url" readOnly value={url} onFocus={event => event.currentTarget.select()}
          onClick={event => event.currentTarget.select()} />}
      </>}
    </div>
  </>;
}

export default function ProductDialog({ product, products, taxRateBps, english, onClose }: {
  product: GalleryProduct; products: GalleryProduct[]; taxRateBps: number; english: boolean; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const stage = useRef<HTMLElement>(null);
  const heading = useId();
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [position, setPosition] = useState(0);
  const [unavailable, setUnavailable] = useState<string[]>([]);
  const primary = product.videoUrl ? [{ kind: "video" as const, url: product.videoUrl }] : [];
  const slides = [...primary, ...product.galleryMedia.filter(media => media.kind === "video"),
    { kind: "photo" as const, url: product.imageUrl }, ...product.galleryMedia.filter(media => media.kind === "photo")]
    .filter(item => !unavailable.includes(item.url));
  const last = slides.length - 1;
  const index = Math.min(position, last);
  const item = slides[index];
  const multiple = last > 0;
  const category = menuCategories(english).find(entry => entry.id === product.category);
  const kind = item.kind === "video" ? "Video" : english ? "Photo" : "Foto";

  useEffect(() => {
    const handle = dialog.current;
    handle?.showModal();
    closeButton.current?.focus({ preventScroll: true });
    return () => handle?.close();
  }, []);

  function step(direction: number) {
    const next = Math.max(0, Math.min(last, index + direction));
    if (next === index) return;
    setPosition(next);
    // Keep keyboard focus in the gallery when the final arrow disappears.
    if (stage.current?.contains(document.activeElement)) stage.current.focus({ preventScroll: true });
  }
  function swipe(event: TouchEvent) {
    const start = touch.current;
    touch.current = null;
    if (!start || !event.changedTouches.length) return;
    const dx = event.changedTouches[0].clientX - start.x;
    const dy = event.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
  }
  return (
    <dialog className={styles.dialog + " dish-dialog"} ref={dialog} aria-labelledby={heading}
      onClose={event => {
        if (event.currentTarget.open) return;
        const viewingCart = event.currentTarget.returnValue === "pickup";
        onClose();
        if (viewingCart) requestAnimationFrame(() => {
          const cart = document.getElementById("pedido");
          cart?.focus({ preventScroll: true });
          cart?.scrollIntoView({ block: "start" });
        });
      }}
      onClick={event => { if (event.target === dialog.current) dialog.current?.close(); }}
      onKeyDown={event => {
        if (event.target instanceof HTMLSelectElement) return;
        if (!multiple || event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
          event.preventDefault();
          step(event.key === "ArrowRight" ? 1 : -1);
        }
      }}>
      <div className={styles.content}>
        <figure className={styles.gallery} ref={stage} tabIndex={-1}
          aria-label={english ? "Product gallery" : "Galería del producto"}
          onTouchStart={event => {
            const finger = event.touches[0];
            touch.current = event.touches.length === 1 ? { x: finger.clientX, y: finger.clientY } : null;
          }} onTouchEnd={swipe} onTouchCancel={() => { touch.current = null; }}>
          {item.kind === "video" ? (
            <ProductFilm key={item.url} url={item.url} backup={editorialFilms.find(film => film.src === item.url)?.fallbackSrc}
              poster={product.imageUrl} english={english} name={product.name} onUnavailable={() => setUnavailable(current => [...current, item.url])} />
          ) : <CatalogPhoto key={item.url} src={item.url} alt={product.name} loading="eager" sizes="(max-width: 600px) 94vw, 540px" />}
          {multiple && <>
            {index > 0 && <button type="button" className={styles.previous} aria-label={english ? "Previous view" : "Vista anterior"}
              onClick={() => step(-1)}><ChevronLeft aria-hidden="true" size={22} /></button>}
            {index < last && <button type="button" className={styles.next} aria-label={english ? "Next view" : "Vista siguiente"}
              onClick={() => step(1)}><ChevronRight aria-hidden="true" size={22} /></button>}
            <figcaption className={styles.count} aria-live="polite" aria-atomic="true">{kind} · {index + 1}/{slides.length}</figcaption>
          </>}
        </figure>
        <div className={styles.copy}>
          <p>{category?.label}</p>
          <ShareProduct product={product} english={english} />
          <button className={styles.close} ref={closeButton} type="button" aria-label={english ? "Close details" : "Cerrar ficha"}
            onClick={() => dialog.current?.close()}><X size={20} aria-hidden="true" /></button>
          <h2 id={heading}>{product.name}</h2>
          <p>{product.description}</p>
          <div className={styles.offer}>
            <div className={styles.price}>
              <strong>{formatUsd(salePriceWithTax(product, taxRateBps))}</strong>
              {product.offerPercent > 0 && <span>{english ? "Was" : "Antes"} <del>{formatUsd(withTax(product.priceCents, taxRateBps))}</del> · −{product.offerPercent}%</span>}
              <span>{english ? "VAT included" : "IVA incluido"}</span>
            </div>
            <span>{product.maxProducible > 0 ? (english ? "Available in store" : "Disponible en el local") : (english ? "Sold out" : "Agotado")}</span>
          </div>
          {coneScoops(product) ? <ConeFlavorPicker cone={product} products={products} english={english}>
            {selection => <PickupProductAction key={`${selection?.flavorId}/${selection?.secondFlavorId}`} product={product} english={english} coneSelection={selection} />}
          </ConeFlavorPicker> : <PickupProductAction product={product} english={english} />}
        </div>
      </div>
    </dialog>
  );
}
