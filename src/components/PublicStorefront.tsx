"use client";

import { useEffect, useRef, useState, type ImgHTMLAttributes } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUpRight,
  ChevronDown,
  MapPin,
  Clock3,
  IceCreamBowl,
  Coffee,
  Cherry,
  X,
  Plus,
} from "lucide-react";
import type { getPublicCatalogData } from "@/lib/catalog";
import { CATEGORIES } from "@/db/schema";
import { formatUsd } from "@/lib/money";
import blobs from "@/db/blob-urls.json";
import { ParlorHeader } from "./ParlorHeader";
import { ParlorFilm } from "./ParlorFilm";
import { SundaeStudio } from "./SundaeStudio";
import { SupportAssistant } from "./SupportAssistant";
import "./storefront.css";

type Storefront = Awaited<ReturnType<typeof getPublicCatalogData>>;
type Product = Storefront["products"][number];

const localPhotos = new Map(
  Object.entries(blobs).map(([name, url]) => [url, "/images/products/" + name]),
);
function Photo({
  src,
  alt = "",
  ...props
}: ImgHTMLAttributes<HTMLImageElement> & { src: string }) {
  // Official Blob images have bundled copies for offline demonstrations.
  return (
    <img
      {...props}
      src={src}
      alt={alt}
      width={1400}
      height={785}
      onError={(event) => {
        const image = event.currentTarget;
        const fallback = localPhotos.get(src);
        if (fallback && image.getAttribute("src") !== fallback)
          image.src = fallback;
      }}
    />
  );
}

export function PublicStorefront({
  store,
  products,
  promotions,
  iceCreamOfTheDay,
}: Storefront) {
  const [category, setCategory] = useState("all");
  const [limit, setLimit] = useState(6);
  const [previewId, setPreviewId] = useState<number | null>(null);
  const [detail, setDetail] = useState<Product | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const categories = CATEGORIES.filter((c) =>
    products.some((p) => p.category === c.id),
  );
  const suggested = products.find(
    (product) => product.id === iceCreamOfTheDay?.id,
  );
  const houseSlugs = [
    "copa-rosinelda",
    "waffle-fresas-helado",
    "affogato-rosinelda",
  ];
  const signatures = houseSlugs.flatMap((slug) =>
    products.filter((product) => product.slug === slug),
  );
  const filtered =
    category === "all"
      ? [
          ...signatures,
          ...products.filter((product) => !signatures.includes(product)),
        ]
      : products.filter((product) => product.category === category);
  const preview =
    filtered.find((product) => product.id === previewId) ?? filtered[0];
  function chooseCategory(id: string) {
    setCategory(id);
    setPreviewId(null);
    setLimit(6);
  }
  useEffect(() => {
    if (detail) dialog.current?.showModal();
  }, [detail]);
  function openDetail(p: Product) {
    setDetail(p);
  }
  const maps =
    "https://www.google.com/maps/search/?api=1&query=" +
    encodeURIComponent(store.name + ", " + store.address);
  return (
    <div className="parlor" id="inicio">
      <a className="parlor-skip" href="#catalogo">
        Saltar a la carta
      </a>
      <ParlorHeader hasOffers={promotions.length > 0} />
      <main>
        <section id="portada" className="parlor-hero">
          <div className="hero-copy">
            <p className="hero-origin">
              <span aria-hidden="true" /> Heladería de Ibarra
            </p>
            <h1>
              El placer
              <br />
              de saborear.
            </h1>
            <p className="hero-intro">
              Copas de helado, fruta fresca y café. Los sabores de nuestra casa,
              desde la primera cucharada.
            </p>
            <div className="hero-actions">
              <a className="scoop-button" href="#catalogo">
                Ver la carta <ArrowDown size={18} />
              </a>
              <a className="hero-secondary" href="#arma-tu-helado">
                Crear mi helado <ArrowUpRight size={16} />
              </a>
            </div>
          </div>
          <ParlorFilm />
        </section>
        <div className="counter-strip">
          <div className="parlor-width">
            {[
              { label: "Heladería", id: "copas", Icon: IceCreamBowl },
              { label: "Frutería", id: "postres", Icon: Cherry },
              { label: "Cafetería", id: "bebidas", Icon: Coffee },
            ].map(({ label, id, Icon }) => (
              <a href="#catalogo" key={id} onClick={() => chooseCategory(id)}>
                <Icon aria-hidden="true" />
                {label}
              </a>
            ))}
          </div>
        </div>
        <section id="catalogo" className="parlor-width menu-section">
          <div className="menu-heading">
            <h2>
              La carta<span aria-hidden="true">.</span>
            </h2>
            {suggested && (
              <button
                type="button"
                className="menu-pick"
                onClick={() => openDetail(suggested)}
              >
                Sugerencia de hoy <ArrowUpRight size={16} />
              </button>
            )}
          </div>
          <div
            className="menu-filters"
            role="group"
            aria-label="Filtrar la carta"
          >
            {[{ id: "all", label: "Todo" }, ...categories].map((c) => (
              <button
                type="button"
                key={c.id}
                aria-pressed={category === c.id}
                onClick={() => chooseCategory(c.id)}
              >
                {c.label}
              </button>
            ))}
          </div>
          {preview && (
            <div className="menu-counter">
              <figure className="menu-portrait" aria-hidden="true">
                <Photo
                  key={preview.id}
                  src={preview.imageUrl}
                  alt=""
                  loading="lazy"
                />
                <figcaption>
                  <strong>{preview.name}</strong>
                  <span>{preview.description}</span>
                </figcaption>
              </figure>
              <div className="menu-lines">
                {filtered.slice(0, limit).map((p) => (
                  <button
                    type="button"
                    className="product-tile"
                    key={p.id}
                    data-preview={preview.id === p.id}
                    aria-haspopup="dialog"
                    onPointerEnter={(e) => {
                      if (e.pointerType === "mouse") setPreviewId(p.id);
                    }}
                    onFocus={() => setPreviewId(p.id)}
                    onClick={() => openDetail(p)}
                  >
                    <span className="menu-thumb">
                      <Photo src={p.imageUrl} alt="" loading="lazy" />
                    </span>
                    <span className="menu-text">
                      <span className="tile-meta">
                        {p.maxProducible <= 0
                          ? "Agotado"
                          : categories.find((c) => c.id === p.category)?.label}
                      </span>
                      <strong>{p.name}</strong>
                    </span>
                    <span className="menu-price">
                      {formatUsd(p.priceCents)}
                    </span>
                    <span className="tile-plus">
                      <Plus size={16} />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
          {!filtered.length && <p>Aún no hay productos en esta sección.</p>}
          {limit < filtered.length && (
            <button
              type="button"
              className="more-menu"
              onClick={() => setLimit(limit + 6)}
            >
              Ver más productos <ChevronDown size={17} />
            </button>
          )}
        </section>
        <SundaeStudio products={products} ivaRateBps={store.ivaRateBps} />
        {!!promotions.length && (
          <section id="promociones" className="promos parlor-width">
            <h2>Promociones</h2>
            <div className="promo-list">
              {promotions.map((p) => (
                <article key={p.id}>
                  <Photo src={p.imageUrl} alt="" loading="lazy" />
                  <div>
                    <h3>{p.title}</h3>
                    <p>{p.subtitle}</p>
                    {p.discountPercent > 0 && (
                      <small>{p.discountPercent}% de descuento</small>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
        <section className="visit" id="contacto">
          <div>
            <p className="visit-origin">
              <MapPin size={16} /> Ibarra, Imbabura
            </p>
            <h2>
              Te esperamos
              <br />
              en Ibarra.
            </h2>
            <p>
              Desde 1988, nuestra historia se cuenta entre helados, fruta y café
              en Ibarra.
            </p>
          </div>
          <div className="visit-detail">
            <p>
              <MapPin />
              {store.address}
            </p>
            <p>
              <Clock3 />
              {store.hours}
            </p>
            {store.phone && !/demo/i.test(store.phone) && <p>{store.phone}</p>}
            <a
              className="underlink"
              href={maps}
              target="_blank"
              rel="noreferrer"
            >
              Abrir mapa <ArrowUpRight size={16} />
            </a>
          </div>
        </section>
      </main>
      <footer className="parlor-footer">
        <div className="parlor-width">
          <div className="footer-links">
            <a href="#inicio">Volver al inicio ↑</a>
            {!!promotions.length && <a href="#promociones">Promociones</a>}
            <Link href="/login">Acceso del personal</Link>
          </div>
          <SupportAssistant avatarSrc="/mascot/clay-avatar.webp" />
        </div>
      </footer>
      <dialog
        className="dish-dialog"
        ref={dialog}
        onClose={() => setDetail(null)}
        aria-labelledby="dish-name"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        {detail && (
          <div>
            <Photo src={detail.imageUrl} alt={detail.name} />
            <button
              className="dish-close"
              type="button"
              aria-label="Cerrar ficha"
              onClick={() => dialog.current?.close()}
            >
              <X size={20} />
            </button>
            <div className="dish-copy">
              <p>{categories.find((c) => c.id === detail.category)?.label}</p>
              <h2 id="dish-name">{detail.name}</h2>
              <p>{detail.description}</p>
              <div>
                <strong>{formatUsd(detail.priceCents)}</strong>
                <span>
                  {detail.maxProducible > 0
                    ? "Disponible en el local"
                    : "Agotado"}
                </span>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
