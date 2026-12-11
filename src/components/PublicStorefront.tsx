"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ParlorFooter } from "./ParlorFooter";
import {
  ArrowDown,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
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
import { ParlorVisit } from "./ParlorVisit";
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
  loading = "eager",
}: { src: string; alt?: string; loading?: "eager" | "lazy" }) {
  // Official Blob images have bundled copies for offline demonstrations.
  return (
    <Image
      src={src}
      alt={alt}
      width={1400}
      height={785}
      loading={loading}
      unoptimized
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
  english = false,
}: Storefront & { english?: boolean }) {
  const [category, setCategory] = useState("all");
  const [firstProduct, setFirstProduct] = useState(0);
  const [pageLayout, setPageLayout] = useState({ rows: 4, columns: 1 });
  const menuList = useRef<HTMLDivElement>(null);
  const [previewId, setPreviewId] = useState<number | null>(null);
  const [detail, setDetail] = useState<Product | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const categoryNames = { copas: "Sundaes", sabores: "Flavors", conos: "Cones", toppings: "Toppings", bebidas: "Drinks", postres: "Desserts & fruit" };
  const categories = CATEGORIES.map(c => ({ ...c, label: english ? categoryNames[c.id] : c.label })).filter((c) =>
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
  const pageSize = pageLayout.rows * pageLayout.columns;
  const pageStart = Math.floor(Math.min(firstProduct, Math.max(0, filtered.length - 1)) / pageSize) * pageSize;
  const pageProducts = filtered.slice(pageStart, pageStart + pageSize);
  const pageEnd = pageStart + pageProducts.length;
  const preview = pageProducts.find(product => product.id === previewId) ?? pageProducts[0];
  useEffect(() => {
    const list = menuList.current;
    if (!list) return;
    const measure = () => {
      const style = getComputedStyle(list);
      const rowHeight = parseFloat(style.gridAutoRows);
      const columns = style.gridTemplateColumns.split(" ").length;
      if (rowHeight > 0) {
        const rows = Math.max(1, Math.floor(list.clientHeight / rowHeight));
        setPageLayout(current => current.rows === rows && current.columns === columns ? current : { rows, columns });
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    return () => observer.disconnect();
  }, [products.length]);
  function chooseCategory(id: string) {
    setCategory(id);
    setPreviewId(null);
    setFirstProduct(0);
  }
  useEffect(() => {
    if (detail) dialog.current?.showModal();
  }, [detail]);
  function openDetail(p: Product) {
    setDetail(p);
  }
  return (
    <div className="parlor" id="inicio">
      <a className="parlor-skip" href="#catalogo">
        {english ? "Skip to menu" : "Saltar a la carta"}
      </a>
      <ParlorHeader english={english} />
      <main>
        <section id="portada" className="parlor-hero">
          <div className="hero-copy">
            <p className="hero-origin">
              <span aria-hidden="true" /> {english ? "Ice cream in Ibarra" : "Heladería de Ibarra"}
            </p>
            <h1>
              {english ? "The joy" : "El placer"}
              <br />
              {english ? "of a scoop." : "de saborear."}
            </h1>
            <p className="hero-intro">
              {english ? "Ice cream sundaes, fresh fruit and coffee. Get a taste of our house specialties, one spoonful at a time." : "Copas de helado, fruta fresca y café. Los sabores de nuestra casa, desde la primera cucharada."}
            </p>
            <div className="hero-actions">
              <a className="scoop-button" href="#catalogo">
                {english ? "Browse the menu" : "Ver la carta"} <ArrowDown size={18} />
              </a>
              <a className="hero-secondary" href="#arma-tu-helado">
                {english ? "Build my sundae" : "Crear mi helado"} <ArrowUpRight size={16} />
              </a>
            </div>
          </div>
          <ParlorFilm english={english} />
        </section>
        <div className="counter-strip">
          <div className="parlor-width">
            {[
              { label: english ? "Ice cream" : "Heladería", id: "copas", Icon: IceCreamBowl },
              { label: english ? "Fresh fruit" : "Frutería", id: "postres", Icon: Cherry },
              { label: english ? "Coffee" : "Cafetería", id: "bebidas", Icon: Coffee },
            ].map(({ label, id, Icon }) => (
              <a href="#catalogo" key={id} onClick={() => chooseCategory(id)}>
                <Icon aria-hidden="true" />
                {label}
              </a>
            ))}
          </div>
        </div>
        <section id="catalogo" className="parlor-width menu-section" aria-labelledby="menu-title">
          <div className="menu-heading">
            <h2 id="menu-title">
              {english ? "The menu" : "La carta"}<span aria-hidden="true">.</span>
            </h2>
            {suggested && (
              <button
                type="button"
                className="menu-pick"
                onClick={() => openDetail(suggested)}
              >
                {english ? "Today’s pick" : "Sugerencia de hoy"} <ArrowUpRight size={16} />
              </button>
            )}
          </div>
          <div
            className="menu-filters"
            role="group"
            aria-label={english ? "Filter menu" : "Filtrar la carta"}
          >
            {[{ id: "all", label: english ? "All" : "Todo" }, ...categories].map((c) => (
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
              <div ref={menuList} className="menu-lines" id="menu-products"
                style={{ gridTemplateRows: `repeat(${pageLayout.rows}, minmax(0, 1fr))` }}>
                {pageProducts.map((p) => (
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
                          ? (english ? "Sold out" : "Agotado")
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
          {!filtered.length && <p>{english ? "There are no items in this section yet." : "Aún no hay productos en esta sección."}</p>}
          {preview && (
            <div className="menu-pages">
              {filtered.length > pageSize && (
                <button type="button" className="menu-previous" aria-controls="menu-products"
                  aria-label={english ? "Previous products" : "Productos anteriores"}
                  aria-disabled={pageStart === 0}
                  onClick={() => { if (pageStart > 0) setFirstProduct(pageStart - pageSize); }}>
                  <ChevronLeft size={18} aria-hidden="true" />
                </button>
              )}
              <span aria-live="polite" aria-atomic="true">
                {pageStart + 1}–{pageEnd} {english ? "of" : "de"} {filtered.length}
                <span className="sr-only"> {english ? "products" : "productos"}</span>
              </span>
              {filtered.length > pageSize && (
                <button type="button" className="more-menu" aria-controls="menu-products"
                  aria-disabled={pageEnd >= filtered.length}
                  onClick={() => { if (pageEnd < filtered.length) setFirstProduct(pageEnd); }}>
                  {english ? "Show more" : "Ver más"} <ChevronRight size={17} aria-hidden="true" />
                </button>
              )}
            </div>
          )}
        </section>
        <SundaeStudio english={english} products={products} ivaRateBps={store.ivaRateBps} />
        <section id="promociones" className="promos parlor-width">
            <h2>{english ? "Specials" : "Promociones"}</h2>
            {!promotions.length && <p>{english ? "Check back for our next specials." : "Pronto tendremos nuevas promociones."}</p>}
            <div className="promo-list">
              {promotions.map((p) => (
                <article key={p.id}>
                  <Photo src={p.imageUrl} alt="" loading="lazy" />
                  <div>
                    <h3>{p.title}</h3>
                    <p>{p.subtitle}</p>
                    {p.discountPercent > 0 && (
                      <small>{p.discountPercent}% {english ? "off" : "de descuento"}</small>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        <ParlorVisit store={store} english={english} />
      </main>
      <ParlorFooter english={english} store={store} />
      <SupportAssistant english={english} />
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
              aria-label={english ? "Close details" : "Cerrar ficha"}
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
                    ? (english ? "Available in store" : "Disponible en el local")
                    : (english ? "Sold out" : "Agotado")}
                </span>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
