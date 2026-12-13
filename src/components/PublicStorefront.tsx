"use client";

import { Suspense, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type TouchEvent } from "react";
import Link from "next/link";
import { CatalogPhoto } from "./CatalogPhoto";
import dynamic from "next/dynamic";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  SquareArrowOutUpRight,
  Star,
} from "lucide-react";
import type { getPublicCatalogData } from "@/lib/catalog";
import { menuCategories } from "@/lib/menu-categories";
import { builderVessel, isMenuProduct } from "@/lib/menu-products";
import { BuildSundaeLink } from "./BuildSundaeLink";
import { formatUsd, salePriceWithTax } from "@/lib/money";
import { CategoryStrip } from "./CategoryStrip";
import { OfferCarousel } from "./OfferCarousel";
import { SundaeStudio } from "./SundaeStudio";
import { publicPages } from "@/lib/public-seo";

// Keep the catalog mounted while the first product dialog loads, preserving its scroll position.
const ProductDialog = dynamic(() => import("./ProductDialog"), { loading: () => null });

type Storefront = Awaited<ReturnType<typeof getPublicCatalogData>>;
type Product = Storefront["products"][number];

function hasVideo(product: Product) {
  return Boolean(product.videoUrl) || product.galleryMedia.some(item => item.kind === "video");
}

function measureMenu(list: HTMLDivElement) {
  const style = getComputedStyle(list);
  if (!list.clientHeight || style.gridTemplateColumns === "none") return null;
  return style.gridTemplateColumns.split(" ").length;
}

export function PublicStorefront({
  ivaRateBps,
  products: allProducts,
  promotions,
  iceCreamOfTheDay,
  english = false,
}: Omit<Storefront, "store"> & { ivaRateBps: number; english?: boolean }) {
  const [detail, setDetail] = useState<Product | null>(null);
  const detailTrigger = useRef<HTMLElement | null>(null);

  const products = allProducts.filter(isMenuProduct);
  const featuredOffers = ["waffle-fresas-helado", "copa-rosinelda", "cono-artesanal-doble"].flatMap(slug => {
    const product = products.find(item => item.slug === slug);
    const offer = promotions.find(item => item.productId === product?.id);
    return offer ? [offer] : [];
  });
  const orderedOffers = [...featuredOffers, ...promotions.filter(offer => !featuredOffers.includes(offer))];
  function openDetail(p: Product, trigger = document.activeElement) {
    detailTrigger.current = trigger instanceof HTMLElement ? trigger : null;
    setDetail(p);
  }
  function closeDetail() {
    setDetail(null);
    const trigger = detailTrigger.current;
    if (!trigger) return;
    trigger.focus({ preventScroll: true });
    // Native dialog focus restoration can leave the tapped card underneath the mobile dock.
    const dock = document.getElementById("parlor-main-nav");
    const top = document.querySelector(".parlor-header")?.getBoundingClientRect().bottom ?? 0;
    const bottom = dock && getComputedStyle(dock).position === "fixed" ? dock.getBoundingClientRect().top : innerHeight;
    const rect = trigger.getBoundingClientRect();
    if (rect.top < top || rect.bottom > bottom) {
      window.scrollBy({ top: rect.top + rect.height / 2 - (top + bottom) / 2, behavior: "instant" });
    }
  }
  return (
    <>
      <MenuPreview english={english} allProducts={allProducts} products={products} taxRateBps={ivaRateBps}
        iceCreamOfTheDay={iceCreamOfTheDay} openDetail={openDetail} />
      <Suspense fallback={null}>
        <SundaeStudio english={english} products={allProducts} ivaRateBps={ivaRateBps} />
      </Suspense>
      <Suspense fallback={null}>
        <OfferCarousel offers={orderedOffers} products={products} taxRateBps={ivaRateBps} english={english} onOpen={openDetail} />
      </Suspense>
      {detail && <ProductDialog key={detail.id} product={detail} products={allProducts} taxRateBps={ivaRateBps} english={english} onClose={closeDetail} />}
    </>
  );
}

// Changing categories, swiping and measuring a new page size only update the menu.
function MenuPreview({ english, allProducts, products, taxRateBps, iceCreamOfTheDay, openDetail }: {
  english: boolean;
  taxRateBps: number;
  allProducts: Product[];
  products: Product[];
  iceCreamOfTheDay: Storefront["iceCreamOfTheDay"];
  openDetail: (product: Product, trigger?: Element | null) => void;
}) {
  const [category, setCategory] = useState("all");
  const [firstProduct, setFirstProduct] = useState(0);
  const [pageDirection, setPageDirection] = useState<"next" | "previous">();
  const [columnCount, setColumnCount] = useState<number | null>(null);
  const menuList = useRef<HTMLDivElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);

  const vessel = builderVessel(category, allProducts);
  const categories = menuCategories(english).filter((c) =>
    products.some((p) => p.category === c.id) || !!builderVessel(c.id, allProducts),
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
        ].sort((left, right) => Number(hasVideo(right)) - Number(hasVideo(left)))
      : products.filter((product) => product.category === category);
  const pageSize = 2 * (columnCount ?? 4);
  const currentProduct = Math.min(firstProduct, Math.max(0, filtered.length - 1));
  const pageStart = Math.floor(currentProduct / pageSize) * pageSize;
  const pageProducts = filtered.slice(pageStart, pageStart + pageSize);
  const pageEnd = pageStart + pageProducts.length;
  useEffect(() => {
    const list = menuList.current;
    const section = list?.closest("section");
    if (!list || !section) return;
    const heading = section.querySelector<HTMLElement>(".menu-heading");
    const title = section.querySelector<HTMLElement>("#menu-title");
    const pick = section.querySelector<HTMLElement>(".menu-pick");
    const order = section.querySelector<HTMLElement>(".full-menu-link");
    const measure = () => {
      const columns = measureMenu(list);
      if (columns) setColumnCount(columns);
      if (columns && columns >= 3 && heading && title && pick && order) {
        // Keep the three natural widths independent of the current row.
        // A longer product name or a font change can move the pick as well.
        const gap = parseFloat(getComputedStyle(heading).columnGap);
        const required = title.offsetWidth + pick.offsetWidth + order.offsetWidth + 2 * gap;
        section.toggleAttribute("data-pick-below", required > list.clientWidth);
      }
    };
    // The section keeps its layout box even while content-visibility skips the grid inside.
    const resize = new ResizeObserver(measure);
    if (pick && title && order) {
      resize.observe(title);
      resize.observe(pick);
      resize.observe(order);
      resize.observe(section);
    }
    const approaching = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        resize.observe(list);
        approaching.disconnect();
      }
    }, { rootMargin: "280px 0px" });
    approaching.observe(section);
    return () => {
      approaching.disconnect();
      resize.disconnect();
    };
  }, [products.length, suggested?.id]);
  function chooseCategory(id: string) {
    setCategory(id);
    setFirstProduct(0);
    setPageDirection(undefined);
  }
  function changePage(direction: 1 | -1) {
    // The first gesture can arrive before ResizeObserver delivers its first layout.
    const columns = menuList.current && measureMenu(menuList.current);
    const capacity = columns ? 2 * columns : pageSize;
    if (columns) setColumnCount(columns);
    const next = (Math.floor(currentProduct / capacity) + direction) * capacity;
    if (next < 0 || next >= filtered.length) return false;
    setPageDirection(direction === 1 ? "next" : "previous");
    setFirstProduct(next);
    return true;
  }
  function browseWithKeys(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey || filtered.length <= pageSize) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const focusedCard = menuList.current?.contains(document.activeElement);
    if (changePage(event.key === "ArrowRight" ? 1 : -1) && focusedCard) {
      requestAnimationFrame(() => menuList.current?.querySelector("button")?.focus({ preventScroll: true }));
    }
  }
  function finishSwipe(event: TouchEvent<HTMLDivElement>) {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start || !event.changedTouches.length) return;
    const dx = event.changedTouches[0].clientX - start.x;
    const dy = event.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      swiped.current = true;
      changePage(dx < 0 ? 1 : -1);
    }
  }
  return (
    <>
        <CategoryStrip english={english} onChoose={chooseCategory} />
        <section id="catalogo" className="parlor-width menu-section" aria-labelledby="menu-title">
          <div className="menu-heading">
            <h2 id="menu-title">
              {english ? "The menu" : "La carta"}
            </h2>
            {suggested && iceCreamOfTheDay && (
              <button
                type="button"
                className="menu-pick"
                aria-haspopup="dialog"
                onClick={event => openDetail(suggested, event.currentTarget)}
              >
                <Star size={17} fill="currentColor" aria-hidden="true" />
                <span>
                  <small>{iceCreamOfTheDay.unitsSold > 0
                    ? (english ? "Today’s pick" : "Recomendado del día")
                    : (english ? "House pick" : "Sugerencia de la casa")}</small>
                  <strong>{suggested.name}</strong>
                </span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </button>
            )}
            <Link className="full-menu-link" href={publicPages.menu[english ? "en" : "es"]} prefetch={false}>
              {english ? "Order for pickup" : "Pedir para recoger"} <SquareArrowOutUpRight size={17} aria-hidden="true" />
            </Link>
          </div>
          <div className="menu-category-tools">
            <div className="menu-filters" role="group" aria-label={english ? "Filter menu" : "Filtrar la carta"}
              style={{ "--filter-columns": Math.ceil((categories.length + 1) / 2) } as CSSProperties}>
              {[{ id: "all", label: english ? "All" : "Todo" }, ...categories].map(c => (
                <button type="button" key={c.id} aria-pressed={category === c.id} onClick={() => chooseCategory(c.id)}>
                  {c.label}
                </button>
              ))}
            </div>
            {vessel && <BuildSundaeLink vessel={vessel} english={english} />}
          </div>
          {pageProducts.length > 0 && (
            <div className="menu-browser" onKeyDown={browseWithKeys}>
              {filtered.length > pageSize && (
                <button type="button" className="menu-arrow menu-previous" aria-controls="menu-products" disabled={!columnCount}
                  aria-label={english ? "Previous products" : "Productos anteriores"}
                  aria-disabled={pageStart === 0} onClick={() => changePage(-1)}>
                  <ChevronLeft aria-hidden="true" />
                </button>
              )}
              <div ref={menuList} className="menu-lines" id="menu-products" data-direction={pageDirection} data-unmeasured={!columnCount || undefined}
                onTouchStart={event => {
                  const finger = event.touches[0];
                  touchStart.current = event.touches.length === 1 ? { x: finger.clientX, y: finger.clientY } : null;
                  swiped.current = false;
                }}
                onTouchCancel={() => { touchStart.current = null; }}
                onTouchEnd={finishSwipe}
                onPointerDown={() => { swiped.current = false; }}
                onClickCapture={event => {
                  if (swiped.current && event.detail !== 0) {
                    event.preventDefault();
                    event.stopPropagation();
                  }
                }}>
                {pageProducts.map((p) => (
                  <button
                    type="button"
                    className="product-tile"
                    key={p.id}
                    aria-haspopup="dialog"
                    onClick={event => openDetail(p, event.currentTarget)}
                  >
                    <span className="menu-thumb" aria-hidden="true">
                      <CatalogPhoto src={p.imageUrl} alt={p.name}
                        sizes="(min-width: 560px) and (max-width: 1024px) and (max-height: 480px) 10vw, (max-width: 559px) 44vw, (max-width: 1024px) and (orientation: portrait) 30vw, (max-width: 760px) 30vw, (max-width: 1440px) calc((100vw - 12rem) / 4), 315px" />
                    </span>
                    <span className="menu-text">
                      <span className="tile-meta" data-sold-out={p.maxProducible <= 0 || undefined}>
                        {p.maxProducible <= 0
                          ? (english ? "Sold out" : "Agotado")
                          : categories.find((c) => c.id === p.category)?.label}
                      </span>
                      <strong>{p.name}</strong>
                    </span>
                    <span className="menu-price">{formatUsd(salePriceWithTax(p, taxRateBps))}</span>
                  </button>
                ))}
              </div>
              {filtered.length > pageSize && (
                <button type="button" className="menu-arrow menu-next" aria-controls="menu-products" disabled={!columnCount}
                  aria-label={english ? "Next products" : "Productos siguientes"}
                  aria-disabled={pageEnd >= filtered.length} onClick={() => changePage(1)}>
                  <ChevronRight aria-hidden="true" />
                </button>
              )}
            </div>
          )}
          {!filtered.length && !vessel && <p>{english ? "There are no items in this section yet." : "Aún no hay productos en esta sección."}</p>}
          <span className="sr-only" aria-live="polite" aria-atomic="true">
            {pageProducts.length > 0 && <>{pageStart + 1}{pageEnd > pageStart + 1 && `–${pageEnd}`} {english ? "of" : "de"} {filtered.length} {english ? "products" : "productos"}</>}
          </span>
        </section>
    </>
  );
}
