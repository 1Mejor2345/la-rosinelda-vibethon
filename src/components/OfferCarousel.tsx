"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import type { getPublicCatalogData } from "@/lib/catalog";
import { formatUsd, saleUnitPrice } from "@/lib/money";
import { CatalogPhoto } from "./CatalogPhoto";
import "./offers.css";
import "./offer-silhouettes.css";

type Catalog = Awaited<ReturnType<typeof getPublicCatalogData>>;
type Product = Catalog["products"][number];
type Offer = Catalog["promotions"][number];

function cutoutFor(source: string) {
  // A photo changed in Administración keeps its own complete composition.
  return source.match(/^(?:\/images\/products\/|https:\/\/[\w-]+\.public\.blob\.vercel-storage\.com\/rosinelda\/products\/)(waffles|copa_rosinelda|cono_artesanal)\.webp$/)?.[1];
}

function OfferArtwork({ offer, english, flavor }: { offer: Offer; english: boolean; flavor?: string }) {
  return (
    <div className="offer-scene">
      <div className="offer-halo" aria-hidden="true" />
      <span className="offer-sprinkles" aria-hidden="true" />
      <div className="offer-shadow" aria-hidden="true" />
      <div className={flavor ? "offer-cut" : "offer-photo"} data-photo={flavor}>
        <CatalogPhoto src={offer.imageUrl} sizes={flavor === "waffles" ? "(max-width: 700px) 94vw, 680px" : "(max-width: 700px) 115vw, 960px"} />
      </div>
      {offer.discountPercent > 0 && (
        <div className="offer-seal">
          <span className="sr-only">{english ? `${offer.discountPercent}% off` : `${offer.discountPercent}% de descuento`}</span>
          <span aria-hidden="true">{offer.discountPercent}<i>%</i></span>
          <small aria-hidden="true">{english ? "off" : "descuento"}</small>
        </div>
      )}
    </div>
  );
}

export function OfferCarousel({ offers, products, english, onOpen }: {
  offers: Offer[]; products: Product[]; english: boolean; onOpen: (product: Product) => void;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const active = Math.min(index, Math.max(0, offers.length - 1));

  function goTo(next: number) {
    const rail = track.current;
    if (!rail) return;
    const position = Math.max(0, Math.min(next, offers.length - 1));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    rail.scrollTo({ left: position * rail.clientWidth, behavior: reduced ? "instant" : "smooth" });
  }
  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    const positions: Record<string, number> = { ArrowLeft: active - 1, ArrowRight: active + 1, Home: 0, End: offers.length - 1 };
    const next = positions[event.key];
    if (next === undefined) return;
    event.preventDefault();
    if (track.current?.contains(document.activeElement) && next >= 0 && next < offers.length && next !== active) {
      track.current.focus({ preventScroll: true });
    }
    goTo(next);
  }
  return (
    <section className="promos" id="promociones" aria-labelledby="promos-title">
      <div className="parlor-width offer-inner" data-tour="specials" onKeyDown={navigate}>
        <div className="offer-header">
          <h2 id="promos-title">{english ? "Specials" : "Promociones"}</h2>
          {offers.length > 1 && <div className="offer-controls">
            <span aria-live="polite" aria-atomic="true">{active + 1} / {offers.length}</span>
            <button type="button" aria-controls="offer-slides" aria-disabled={active === 0} aria-label={english ? "Previous offer" : "Promoción anterior"} onClick={() => goTo(active - 1)}><ArrowLeft aria-hidden="true" /></button>
            <button type="button" aria-controls="offer-slides" aria-disabled={active === offers.length - 1} aria-label={english ? "Next offer" : "Siguiente promoción"} onClick={() => goTo(active + 1)}><ArrowRight aria-hidden="true" /></button>
          </div>}
        </div>
        {offers.length ? (
          <div ref={track} className="offer-track" id="offer-slides" role="group" tabIndex={-1} aria-roledescription={english ? "carousel" : "carrusel"}
            aria-labelledby="promos-title" onScroll={event => {
              const rail = event.currentTarget;
              if (rail.clientWidth) setIndex(Math.round(rail.scrollLeft / rail.clientWidth));
            }}>
            {offers.map((offer, position) => {
              const item = products.find(p => p.id === offer.productId);
              const flavor = cutoutFor(offer.imageUrl);
              return <article key={offer.id} className="offer-slide" data-palette={flavor ?? "custom"} inert={position !== active}
                aria-roledescription={english ? "slide" : "diapositiva"} aria-labelledby={`offer-title-${offer.id}`}>
                <OfferArtwork offer={offer} english={english} flavor={flavor} />
                <div className="offer-copy">
                  <h3 id={`offer-title-${offer.id}`}>{offer.title}</h3>
                  {offer.subtitle && <p>{offer.subtitle}</p>}
                  {!item && offer.discountPercent > 0 && <p>{english ? "Ask at the counter for details." : "Consulta las condiciones en caja."}</p>}
                  {item && <button className="promo-product" type="button" aria-haspopup="dialog" onClick={() => onOpen(item)}>
                    {item.name} · {formatUsd(saleUnitPrice(item))} <ArrowUpRight aria-hidden="true" size={17} />
                  </button>}
                </div>
              </article>;
            })}
          </div>
        ) : <p>{english ? "Check back for our next specials." : "Pronto tendremos nuevas promociones."}</p>}
      </div>
    </section>
  );
}
