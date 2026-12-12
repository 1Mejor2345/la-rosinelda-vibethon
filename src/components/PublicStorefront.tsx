"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CatalogPhoto } from "./CatalogPhoto";
import dynamic from "next/dynamic";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type { getPublicCatalogData } from "@/lib/catalog";
import { menuCategories } from "@/lib/menu-categories";
import { formatUsd, saleUnitPrice } from "@/lib/money";
import { CategoryStrip } from "./CategoryStrip";
import { OfferCarousel } from "./OfferCarousel";
import { SundaeStudio } from "./SundaeStudio";
import { publicPages } from "@/lib/public-seo";

const ProductDialog = dynamic(() => import("./ProductDialog"));

type Storefront = Awaited<ReturnType<typeof getPublicCatalogData>>;
type Product = Storefront["products"][number];

function hasVideo(product: Product) {
  return Boolean(product.videoUrl) || product.galleryMedia.some(item => item.kind === "video");
}

export function PublicStorefront({
  ivaRateBps,
  products,
  promotions,
  iceCreamOfTheDay,
  english = false,
}: Omit<Storefront, "store"> & { ivaRateBps: number; english?: boolean }) {
  const [category, setCategory] = useState("all");
  const [firstProduct, setFirstProduct] = useState(0);
  const [pageLayout, setPageLayout] = useState({ rows: 2, columns: 2 });
  const menuList = useRef<HTMLDivElement>(null);
  const [detail, setDetail] = useState<Product | null>(null);
  const detailTrigger = useRef<HTMLElement | null>(null);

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
        ].sort((left, right) => Number(hasVideo(right)) - Number(hasVideo(left)))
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
  function openDetail(p: Product, trigger = document.activeElement) {
    detailTrigger.current = trigger instanceof HTMLElement ? trigger : null;
    setDetail(p);
  }
  function closeDetail() {
    setDetail(null);
    detailTrigger.current?.focus({ preventScroll: true });
  }
  return (
    <>
        <CategoryStrip english={english} onChoose={chooseCategory} />
        <section id="catalogo" className="parlor-width menu-section" aria-labelledby="menu-title">
          <div className="menu-heading">
            <h2 id="menu-title">
              {english ? "The menu" : "La carta"}
            </h2>
            {suggested && (
              <button
                type="button"
                className="menu-pick"
                onClick={event => openDetail(suggested, event.currentTarget)}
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
                  onClick={event => openDetail(p, event.currentTarget)}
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
        <SundaeStudio english={english} products={products} ivaRateBps={ivaRateBps} />
        <OfferCarousel offers={orderedOffers} products={products} english={english} onOpen={openDetail} />
      {detail && <ProductDialog key={detail.id} product={detail} english={english} onClose={closeDetail} />}
    </>
  );
}
