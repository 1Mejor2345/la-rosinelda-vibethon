"use client";

import { Suspense, useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type TouchEvent } from "react";
import Link from "next/link";
import { MenuCardPhoto, MenuVideoNote, productVideo } from "./MenuCardPhoto";
import dynamic from "next/dynamic";
import {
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
import previewStyles from "./menu-preview.module.css";
import "./carta.css";

// Keep the catalog mounted while the first product dialog loads, preserving its scroll position.
const ProductDialog = dynamic(() => import("./ProductDialog"), { loading: () => null });

type Storefront = Awaited<ReturnType<typeof getPublicCatalogData>>;
type Product = Storefront["products"][number];

type Preview = { id: number; src: string };

function useMenuPreview() {
  const [hover, setHover] = useState<Preview | null>(null);
  const [clip, setClip] = useState<Preview | null>(null);
  const player = useRef<HTMLVideoElement>(null);
  const stop = useCallback(() => setHover(null), []);

  function enter(event: PointerEvent<HTMLButtonElement>, product: Product) {
    if (event.pointerType !== "mouse" || event.buttons || document.hidden) return;
    const src = productVideo(product);
    const network = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (!src || network?.saveData || !matchMedia("(any-hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
    // Resolve our hashed Blob URLs to the bundled 16:9 clips without loading the album on first paint.
    const local = src.match(/\/rosinelda(\/escenas\/(?:productos|editorial)\/[\w-]+)-[a-f0-9]{16}\.mp4$/);
    setHover({ id: product.id, src: local ? local[1] + ".mp4" : src });
  }

  useEffect(() => {
    if (!hover) return;
    const timer = window.setTimeout(() => setClip(hover), 450);
    const listeners = new AbortController();
    const options = { signal: listeners.signal };
    window.addEventListener("blur", stop, options);
    window.addEventListener("scroll", stop, options);
    window.addEventListener("resize", stop, options);
    document.addEventListener("visibilitychange", stop, options);
    document.addEventListener("pointerdown", stop, options);
    document.addEventListener("keydown", stop, options);
    document.addEventListener("focusin", stop, options);
    matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", stop, options);
    return () => {
      clearTimeout(timer);
      listeners.abort();
    };
  }, [hover, stop]);

  useEffect(() => {
    if (!clip) return;
    // Pause immediately on exit, keeping the last frame only for the crossfade.
    if (clip !== hover) {
      const fade = window.setTimeout(() => setClip(null), 200);
      return () => clearTimeout(fade);
    }
    const video = player.current;
    if (!video) return;
    let active = true;
    video.play().catch(() => { if (active) stop(); });
    return () => {
      active = false;
      video.pause();
      delete video.dataset.playing;
    };
  }, [clip, hover, stop]);

  const film = clip && (
    <video className={previewStyles.film} ref={player} src={clip.src} muted playsInline preload="none"
      width={800} height={450} aria-hidden="true" disablePictureInPicture
      onPlaying={event => { if (hover === clip) event.currentTarget.dataset.playing = "true"; }}
      onEnded={stop} onError={stop} />
  );
  return { enter, stop, film, id: clip?.id };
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
  flavorOfTheWeek,
  availablePresetIds,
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
        <SundaeStudio english={english} products={allProducts} ivaRateBps={ivaRateBps}
          flavorOfTheWeek={flavorOfTheWeek} availablePresetIds={availablePresetIds} />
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
  const preview = useMenuPreview();

  const vessel = builderVessel(category, allProducts);
  const categories = menuCategories(english).filter((c) =>
    products.some((p) => p.category === c.id) || !!builderVessel(c.id, allProducts),
  );
  const pickLabel = iceCreamOfTheDay?.unitsSold
    ? (english ? "Today’s pick" : "Favorito de hoy")
    : (english ? "House pick" : "De la casa");
  const houseSlugs = ["copa-rosinelda", "waffle-fresas-helado", "affogato-rosinelda"];
  function priority(product: Product) {
    if (product.id === iceCreamOfTheDay?.id) return -1;
    const index = houseSlugs.indexOf(product.slug);
    return index < 0 ? houseSlugs.length : index;
  }
  // The recommendation leads its media group without duplicating the dish.
  const filtered = category === "all"
    ? [...products].sort((left, right) =>
        Number(!!productVideo(right)) - Number(!!productVideo(left)) || priority(left) - priority(right))
    : products.filter((product) => product.category === category);
  // The builder occupies just the first slot, even after a resize or swipe.
  const entries: (Product | NonNullable<typeof vessel>)[] = vessel ? [vessel, ...filtered] : filtered;
  const hasEntries = entries.length > 0;
  const pageSize = 2 * (columnCount ?? 4);
  const currentProduct = Math.min(firstProduct, Math.max(0, entries.length - 1));
  const pageStart = Math.floor(currentProduct / pageSize) * pageSize;
  const pageEntries = entries.slice(pageStart, pageStart + pageSize);
  const pageEnd = pageStart + pageEntries.length;
  useEffect(() => {
    const list = menuList.current;
    const section = list?.closest("section");
    if (!list || !section) return;
    const measure = () => {
      const columns = measureMenu(list);
      if (columns) setColumnCount(columns);
    };
    // The section keeps its layout box even while content-visibility skips the grid inside.
    const resize = new ResizeObserver(measure);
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
  }, [hasEntries]);
  function chooseCategory(id: string) {
    preview.stop();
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
    if (next < 0 || next >= entries.length) return false;
    preview.stop();
    setPageDirection(direction === 1 ? "next" : "previous");
    setFirstProduct(next);
    return true;
  }
  function browseWithKeys(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey || entries.length <= pageSize) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const focusedCard = menuList.current?.contains(document.activeElement);
    if (changePage(event.key === "ArrowRight" ? 1 : -1) && focusedCard) {
      requestAnimationFrame(() => menuList.current?.querySelector<HTMLElement>("button, a[href]")?.focus({ preventScroll: true }));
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
          <MenuVideoNote english={english} />
          <div className="menu-heading">
            <h2 id="menu-title" className="shop-heading">
              {english ? "The menu" : "La carta"}
            </h2>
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
          </div>
          {hasEntries && (
            <div className="menu-browser" onKeyDown={browseWithKeys}
              data-single-row={pageEntries.length <= pageSize / 2 || undefined}>
              {entries.length > pageSize && (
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
                {pageEntries.map((p) => typeof p === "string" ? (
                  <BuildSundaeLink key={p} vessel={p} english={english} tile />
                ) : (
                  <button
                    type="button"
                    className="product-tile"
                    key={p.id}
                    data-product={p.slug}
                    data-category={p.category}
                    data-pick={p.id === iceCreamOfTheDay?.id || undefined}
                    aria-haspopup="dialog"
                    aria-describedby={productVideo(p) ? "menu-video-note" : undefined}
                    onPointerEnter={event => preview.enter(event, p)}
                    onPointerLeave={preview.stop}
                    onPointerCancel={preview.stop}
                    onClick={event => { preview.stop(); openDetail(p, event.currentTarget); }}
                  >
                    <MenuCardPhoto product={p} className="menu-thumb"
                      sizes="(min-width: 560px) and (max-width: 1024px) and (max-height: 480px) 16vw, (max-width: 559px) 44vw, (max-width: 1024px) and (orientation: portrait) 30vw, (max-width: 760px) 30vw, (max-width: 1440px) calc((100vw - 12rem) / 4), 315px">
                      {preview.id === p.id && preview.film}
                    </MenuCardPhoto>
                    {p.id === iceCreamOfTheDay?.id && (
                      <span className="menu-favorite" title={pickLabel}>
                        <Star size={14} fill="currentColor" aria-hidden="true" /><span>{pickLabel}</span>
                      </span>
                    )}
                    <span className="menu-text">
                      <strong>{p.name}</strong>
                      <span className="tile-meta">
                        {categories.find((c) => c.id === p.category)?.label}
                        {p.maxProducible <= 0 && <span className="tile-sold" data-sold-out>{english ? " · Sold out" : " · Agotado"}</span>}
                      </span>
                      <span className="menu-price">{formatUsd(salePriceWithTax(p, taxRateBps))}</span>
                    </span>
                  </button>
                ))}
              </div>
              {entries.length > pageSize && (
                <button type="button" className="menu-arrow menu-next" aria-controls="menu-products" disabled={!columnCount}
                  aria-label={english ? "Next products" : "Productos siguientes"}
                  aria-disabled={pageEnd >= entries.length} onClick={() => changePage(1)}>
                  <ChevronRight aria-hidden="true" />
                </button>
              )}
            </div>
          )}
          {!hasEntries && <p>{english ? "There are no items in this section yet." : "Aún no hay productos en esta sección."}</p>}
          <span className="sr-only" aria-live="polite" aria-atomic="true">
            {hasEntries && <>{pageStart + 1}{pageEnd > pageStart + 1 && `–${pageEnd}`} {english ? "of" : "de"} {entries.length} {vessel ? (english ? "options" : "opciones") : (english ? "products" : "productos")}</>}
          </span>
        </section>
    </>
  );
}
