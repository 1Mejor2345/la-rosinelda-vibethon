"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import type { getPublicCatalogData } from "@/lib/catalog";
import { formatUsd, salePriceWithTax, withTax } from "@/lib/money";
import { CatalogPhoto } from "./CatalogPhoto";
import "./offers.css";
import "./offer-silhouettes.css";

type Catalog = Awaited<ReturnType<typeof getPublicCatalogData>>;
type Product = Catalog["products"][number];
type Offer = Catalog["promotions"][number];

function cutoutFor(source: string) {
  // Only the original catalog photographs match these silhouettes.
  return source.match(/^(?:\/images\/products\/|https:\/\/[\w-]+\.public\.blob\.vercel-storage\.com\/rosinelda\/products\/)(waffles|copa_rosinelda|cono_artesanal)\.webp$/)?.[1];
}

function slotAt(position: number, active: number, count: number) {
  const offset = (position - active + count) % count;
  if (!offset) return "center";
  if (offset === 1) return "right";
  if (offset === count - 1) return "left";
  return "back";
}

export function OfferCarousel({ offers, products, taxRateBps, english, onOpen }: {
  offers: Offer[]; products: Product[]; taxRateBps: number; english: boolean; onOpen: (product: Product) => void;
}) {
  const requestedOffer = useSearchParams().get("oferta");
  const [index, setIndex] = useState(() =>
    Math.max(0, offers.findIndex(entry => String(entry.id) === requestedOffer)),
  );
  const scene = useRef<HTMLDivElement>(null);
  const gesture = useRef<{ id: number; x: number; y: number } | null>(null);
  const count = offers.length;
  const active = Math.max(0, Math.min(index, count - 1));
  const offer = offers[active];
  // Match the active unit price shown in the menu, including VAT rounding.
  const deals = offers.map(entry => {
    const item = products.find(product => product.id === entry.productId);
    const before = item ? withTax(item.priceCents, taxRateBps) : 0;
    const price = item ? salePriceWithTax(item, taxRateBps) : 0;
    return { entry, item, before, price, percent: item?.offerPercent ?? entry.discountPercent };
  });
  const discount = deals[active]?.percent ?? 0;
  const canMove = count > 1;
  const positionText = english ? `Offer ${active + 1} of ${count}` : `Promoción ${active + 1} de ${count}`;

  function move(delta: number) {
    if (canMove) setIndex(current => (Math.min(current, count - 1) + delta + count) % count);
  }

  useEffect(() => {
    const node = scene.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => node.toggleAttribute("data-visible", entry.isIntersecting));
    observer.observe(node);
    // A trackpad sends many wheel events for the same swipe, including its momentum.
    let lastWheel = -Infinity;
    let distance = 0;
    let turned = false;
    function wheel(event: WheelEvent) {
      if (count < 2 || event.ctrlKey || Math.abs(event.deltaX) < 1.4 * Math.abs(event.deltaY) || !event.deltaX) return;
      event.preventDefault();
      if (event.timeStamp - lastWheel > 160) { distance = 0; turned = false; }
      lastWheel = event.timeStamp;
      distance += event.deltaX * (event.deltaMode === 1 ? 16 : 1);
      if (!turned && Math.abs(distance) >= 40) {
        const delta = Math.sign(distance);
        setIndex(current => (Math.min(current, count - 1) + delta + count) % count);
        turned = true;
      }
    }
    node.addEventListener("wheel", wheel, { passive: false });
    return () => { observer.disconnect(); node.removeEventListener("wheel", wheel); };
  }, [count]);

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    if (!canMove || event.altKey || event.ctrlKey || event.metaKey) return;
    switch (event.key) {
      case "ArrowLeft": move(-1); break;
      case "ArrowRight": move(1); break;
      case "Home": setIndex(0); break;
      case "End": setIndex(count - 1); break;
      default: return;
    }
    event.preventDefault();
    if (event.target instanceof Element && event.target.closest(".offer-slide")) {
      event.currentTarget.querySelector<HTMLButtonElement>(".offer-next")?.focus({ preventScroll: true });
    }
  }
  function drag(event: PointerEvent<HTMLDivElement>) {
    const start = gesture.current;
    if (start?.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    if (Math.abs(dx) > Math.abs(event.clientY - start.y)) {
      event.currentTarget.style.setProperty("--pull", Math.max(-24, Math.min(24, dx * .2)) + "px");
    }
  }
  function resetDrag(event: PointerEvent<HTMLDivElement>) {
    if (gesture.current?.id !== event.pointerId) return;
    gesture.current = null;
    event.currentTarget.style.removeProperty("--pull");
    event.currentTarget.removeAttribute("data-dragging");
  }

  return (
    <section className="promos" id="promociones" aria-labelledby="promos-title" data-offer-id={offer?.id}>
      <div className="parlor-width offer-inner" data-tour={canMove ? "specials" : undefined} onKeyDown={navigate}>
        <div className="offer-header">
          <h2 id="promos-title" className="shop-heading">{english ? "Specials" : "Promociones"}</h2>
          {canMove && <span className="offer-position" aria-hidden="true"><strong>{active + 1}</strong> / {count}</span>}
        </div>
        {offer ? <div className="offer-counter" data-palette={cutoutFor(offer.imageUrl) ?? "custom"}
          role="group" aria-roledescription={english ? "carousel" : "carrusel"} aria-labelledby="promos-title">
          <div className="offer-stage">
            <div ref={scene} className="offer-scene" aria-hidden="true"
              onPointerDown={event => {
                if (!canMove || !event.isPrimary || event.button !== 0) return;
                gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
                event.currentTarget.setPointerCapture(event.pointerId);
                event.currentTarget.setAttribute("data-dragging", "");
              }} onPointerMove={drag} onPointerCancel={resetDrag} onLostPointerCapture={resetDrag}
              onPointerUp={event => {
                const start = gesture.current;
                if (start?.id !== event.pointerId) return;
                const dx = event.clientX - start.x;
                if (Math.abs(dx) >= 36 && Math.abs(dx) > Math.abs(event.clientY - start.y) * 1.3) move(dx < 0 ? 1 : -1);
                resetDrag(event);
              }}>
              <div className="offer-orbit" />
              <div className="offer-fruit" />
              <div className="offer-reel">
                {offers.map((entry, position) => {
                  const slot = slotAt(position, active, count);
                  const flavor = cutoutFor(entry.imageUrl);
                  const description = products.find(product => product.id === entry.productId)?.name ?? entry.title;
                  return <div className="offer-slot" key={entry.id} data-slot={slot}>
                    {slot !== "back" && <div className="offer-lift">
                      {flavor ? <div className="offer-cut" data-photo={flavor}>
                        {/* The silhouettes only match these three local WebPs. Keep their full
                            resolution when a small side preview moves into the spotlight. */}
                        <picture>
                          {flavor !== "cono_artesanal" && <source media="(min-resolution: 1.5dppx)" srcSet={`/images/promos/${flavor}.webp`} />}
                          <Image src={`/images/products/${flavor}.webp`} alt={description}
                            width={flavor === "cono_artesanal" ? 1344 : 1400} height={flavor === "cono_artesanal" ? 756 : 785}
                            unoptimized draggable={false} />
                        </picture>
                      </div> : <div className="offer-photo">
                        <CatalogPhoto src={entry.imageUrl} alt={description} sizes="(max-width: 700px) 80vw, 840px" />
                      </div>}
                    </div>}
                  </div>;
                })}
              </div>
              {discount > 0 && <div className="offer-seal" key={offer.id}>
                <strong>−{discount}<small>%</small></strong>
              </div>}
            </div>
            {canMove && <>
              <button className="offer-arrow offer-prev" type="button" aria-controls="offer-slides"
                aria-label={english ? "Previous offer" : "Promoción anterior"} onClick={() => move(-1)}><ChevronLeft aria-hidden="true" /></button>
              <button className="offer-arrow offer-next" type="button" aria-controls="offer-slides"
                aria-label={english ? "Next offer" : "Siguiente promoción"} onClick={() => move(1)}><ChevronRight aria-hidden="true" /></button>
            </>}
          </div>
          <div className="offer-labels" id="offer-slides">
            {deals.map(({ entry, item, before, price, percent }, position) => {
              return <article key={entry.id} className="offer-slide" inert={position !== active}
                aria-roledescription={english ? "slide" : "diapositiva"} aria-labelledby={`offer-title-${entry.id}`}>
                <div className="offer-copy">
                  <h3 id={`offer-title-${entry.id}`}>{entry.title}</h3>
                  {percent > 0 && <span className="sr-only">{percent}% {english ? "off" : "de descuento"}</span>}
                  {entry.subtitle && <p>{entry.subtitle}</p>}
                  {!item && entry.discountPercent > 0 && <p>{english ? "Ask at the counter for details." : "Consulta las condiciones en caja."}</p>}
                </div>
                {item && <div className="offer-purchase">
                  <div className="offer-prices">
                    <strong><span className="sr-only">{english ? "Now " : "Ahora "}</span>{formatUsd(price)}</strong>
                    {before > price && <>
                      <del><span className="sr-only">{english ? "Was " : "Antes "}</span>{formatUsd(before)}</del>
                      <span className="offer-saving">{english ? "Save" : "Ahorras"} {formatUsd(before - price)}</span>
                    </>}
                  </div>
                  <button className="promo-product" type="button" aria-haspopup="dialog" onClick={() => onOpen(item)}>
                    {english ? "View offer" : "Ver oferta"}
                    <span className="sr-only"> {item.name} · {formatUsd(price)}</span>
                    <ArrowUpRight aria-hidden="true" size={17} />
                  </button>
                </div>}
              </article>;
            })}
          </div>
          <span className="sr-only" role="status" aria-atomic="true">{positionText}. {offer.title}{discount > 0 && `, ${discount}% ${english ? "off" : "de descuento"}`}</span>
        </div> : <p>{english ? "Check back for our next specials." : "Pronto tendremos nuevas promociones."}</p>}
      </div>
    </section>
  );
}
