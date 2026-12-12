"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CatalogPhoto } from "./CatalogPhoto";
import { ProductFilm } from "./ProductFilm";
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
} from "lucide-react";
import type { getPublicCatalogData } from "@/lib/catalog";
import { menuCategories } from "@/lib/menu-categories";
import { formatUsd, saleUnitPrice } from "@/lib/money";
import { ParlorHeader } from "./ParlorHeader";
import { ParlorFilm } from "./ParlorFilm";
import { ParlorVisit } from "./ParlorVisit";
import { SundaeStudio } from "./SundaeStudio";
import { publicPages } from "@/lib/public-seo";
import "./storefront.css";

type Storefront = Awaited<ReturnType<typeof getPublicCatalogData>>;
type Product = Storefront["products"][number];

export function PublicStorefront({
  store,
  products,
  promotions,
  iceCreamOfTheDay,
  english = false,
}: Storefront & { english?: boolean }) {
  const [category, setCategory] = useState("all");
  const [firstProduct, setFirstProduct] = useState(0);
  const [pageLayout, setPageLayout] = useState({ rows: 2, columns: 2 });
  const menuList = useRef<HTMLDivElement>(null);
  const [detail, setDetail] = useState<Product | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const categories = menuCategories(english).filter((c) =>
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
  const featuredOffers = ["waffle-fresas-helado", "copa-rosinelda", "cono-artesanal-doble"].flatMap(slug => {
    const product = products.find(item => item.slug === slug);
    const offer = promotions.find(item => item.productId === product?.id);
    return offer ? [offer] : [];
  });
  const orderedOffers = [...featuredOffers, ...promotions.filter(offer => !featuredOffers.includes(offer))];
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
  useEffect(() => {
    const list = menuList.current;
    if (!list) return;
    const measure = () => {
      const style = getComputedStyle(list);
      const rowHeight = parseFloat(style.gridAutoRows);
      const rowGap = parseFloat(style.rowGap) || 0;
      const columns = style.gridTemplateColumns.split(" ").length;
      if (rowHeight > 0) {
        const rows = Math.max(1, Math.floor((list.clientHeight + rowGap) / (rowHeight + rowGap)));
        setPageLayout(current => current.rows === rows && current.columns === columns ? current : { rows, columns });
      }
    };
    // Size the first page as the menu approaches, once the browser has laid it out.
    const resize = new ResizeObserver(measure);
    const approaching = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        resize.observe(list);
        approaching.disconnect();
      }
    }, { rootMargin: "280px 0px" });
    approaching.observe(list);
    return () => {
      approaching.disconnect();
      resize.disconnect();
    };
  }, [products.length]);
  function chooseCategory(id: string) {
    setCategory(id);
    setFirstProduct(0);
  }
  useEffect(() => {
    if (detail) dialog.current?.showModal();
  }, [detail]);
  function openDetail(p: Product) {
    setDetail(p);
  }
  const detailPhoto = detail && <CatalogPhoto src={detail.imageUrl} alt={detail.name} loading="eager" sizes="(max-width: 510px) 92vw, 470px" />;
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
              {english ? "of a scoop" : "de saborear"}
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
              {english ? "The menu" : "La carta"}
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
          {pageProducts.length > 0 && (
            <div ref={menuList} className="menu-lines" id="menu-products"
              style={{ gridTemplateRows: `repeat(${pageLayout.rows}, minmax(0, 1fr))` }}>
              {pageProducts.map((p) => (
                <button
                  type="button"
                  className="product-tile"
                  key={p.id}
                  aria-labelledby={`menu-name-${p.id} menu-price-${p.id} menu-category-${p.id}`}
                  aria-haspopup="dialog"
                  onClick={() => openDetail(p)}
                >
                  <span className="menu-thumb">
                    <CatalogPhoto src={p.imageUrl}
                      sizes="(min-width: 560px) and (max-height: 480px) 10vw, (max-width: 559px) 44vw, (max-width: 1100px) 30vw, (max-width: 1466px) 22vw, 314px" />
                    <span id={`menu-price-${p.id}`} className="menu-price">{formatUsd(saleUnitPrice(p))}</span>
                  </span>
                  <span className="menu-text">
                    <span id={`menu-category-${p.id}`} className="tile-meta">
                      {p.maxProducible <= 0
                        ? (english ? "Sold out" : "Agotado")
                        : categories.find((c) => c.id === p.category)?.label}
                    </span>
                    <strong id={`menu-name-${p.id}`}>{p.name}</strong>
                  </span>
                </button>
              ))}
            </div>
          )}
          {!filtered.length && <p>{english ? "There are no items in this section yet." : "Aún no hay productos en esta sección."}</p>}
          {pageProducts.length > 0 && (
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
              <Link className="full-menu-link" href={publicPages.menu[english ? "en" : "es"]} prefetch={false}>
                {english ? "Full menu" : "Carta completa"} <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </div>
          )}
        </section>
        <SundaeStudio english={english} products={products} ivaRateBps={store.ivaRateBps} />
        <section id="promociones" className="promos" aria-labelledby="promos-title">
          <div className="parlor-width">
            <h2 id="promos-title">{english ? "Specials" : "Promociones"}</h2>
            {orderedOffers.length ? (
              <div className="promo-list">
                {orderedOffers.map((offer, index) => {
                  const item = products.find(product => product.id === offer.productId);
                  return (
                  <article key={offer.id}>
                    <CatalogPhoto src={offer.imageUrl} sizes={index === 0
                      ? "(max-width: 650px) 90vw, (max-width: 1466px) 48vw, 706px"
                      : "(max-width: 650px) 28vw, (max-width: 1466px) 18vw, 260px"} />
                    <div className="promo-copy">
                      <h3>{offer.title}</h3>
                      {offer.discountPercent > 0 && (
                        <small>
                          <span aria-hidden="true">−{offer.discountPercent}&nbsp;%</span>
                          <span className="sr-only">{offer.discountPercent}% {english ? "off" : "de descuento"}</span>
                        </small>
                      )}
                      {offer.subtitle && <p>{offer.subtitle}</p>}
                      {!item && offer.discountPercent > 0 && <p>{english ? "Ask at the counter for details." : "Consulta las condiciones en caja."}</p>}
                      {item && <button type="button" className="promo-product" aria-haspopup="dialog" onClick={() => openDetail(item)}>
                        {item.name} · {formatUsd(saleUnitPrice(item))} <ArrowUpRight size={15} aria-hidden="true" />
                      </button>}
                    </div>
                  </article>
                  );
                })}
              </div>
            ) : <p>{english ? "Check back for our next specials." : "Pronto tendremos nuevas promociones."}</p>}
          </div>
        </section>
        <ParlorVisit store={store} english={english} />
      </main>
      <ParlorFooter english={english} store={store} />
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
            {detail.videoUrl ? (
              <ProductFilm key={detail.id} url={detail.videoUrl} slug={detail.slug} name={detail.name} english={english}>
                {detailPhoto}
              </ProductFilm>
            ) : detailPhoto}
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
                <div className="dish-price">
                  <strong>{formatUsd(saleUnitPrice(detail))}</strong>
                  {detail.offerPercent > 0 && <span>{english ? "Was" : "Antes"} <del>{formatUsd(detail.priceCents)}</del> · −{detail.offerPercent}%</span>}
                  <span>{english ? "Before VAT" : "Antes de IVA"}</span>
                </div>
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
