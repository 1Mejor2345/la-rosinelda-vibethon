"use client";

import { useRef, useState, type CSSProperties } from "react";
import dynamic from "next/dynamic";
import { Plus, Search, X } from "lucide-react";
import { BuildSundaeLink } from "./BuildSundaeLink";
import { coneScoops } from "@/lib/sundae-order";
import type { GalleryProduct } from "./ProductDialog";
import { MenuCardPhoto, MenuVideoNote, productVideo } from "./MenuCardPhoto";
import { PickupCheckout } from "./PickupCheckout";
import { addPickupProduct, pickupCount, usePickupCart } from "@/lib/pickup-cart";
import { formatUsd, salePriceWithTax, withTax } from "@/lib/money";
import { pickupSearch } from "@/lib/pickup-search";
import { useProductLink } from "./useProductLink";
import styles from "./full-menu.module.css";

// A shared link can select a product during server rendering. Its modal
// player needs the browser's motion preference before the first frame.
const ProductDialog = dynamic(() => import("./ProductDialog"), { ssr: false });

export function FullMenuItems({ sections, products, taxRateBps, hours, english }: {
  sections: { id: string; label: string; products: GalleryProduct[]; vessel: "cono" | "copa" | null }[];
  products: GalleryProduct[]; taxRateBps: number; hours: string; english: boolean;
}) {
  const [selected, setSelected] = useState<GalleryProduct | null>(null);
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");
  const trigger = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const cart = usePickupCart();
  const menu = sections.flatMap(section => section.products);
  const { linkedProduct, clearProductLink, invalidLink } = useProductLink(menu);
  const detail = selected ?? linkedProduct;
  const filtering = query.trim().length > 0;
  const matches = pickupSearch(query, taxRateBps);
  const visible = filtering ? sections.map(section => ({
    ...section, products: section.products.filter(product => matches(product, section.label)),
  })).filter(section => section.products.length) : sections;
  const count = visible.reduce((sum, section) => sum + section.products.length, 0);
  const searchLabel = english ? "Search the menu" : "Buscar en la carta";

  function clearSearch() {
    setQuery("");
    search.current?.focus();
  }
  function closeDetail() {
    if (selected) {
      setSelected(null);
      trigger.current?.focus({ preventScroll: true });
    } else if (linkedProduct) {
      clearProductLink();
      const button = document.querySelector<HTMLButtonElement>(`button[data-product-id="${linkedProduct.id}"]`);
      button?.focus({ preventScroll: true });
      button?.scrollIntoView({ block: "center" });
    }
  }
  function add(product: GalleryProduct) {
    if (addPickupProduct(product.id)) {
      setNotice(english ? product.name + " added to your order." : "Añadiste " + product.name + " a tu pedido.");
    } else {
      setNotice(english ? "Review your order to continue." : "Revisa tu pedido para continuar.");
    }
  }
  return <>
    <div className={styles.orderLayout} onClickCapture={event => {
      // Restore the full menu before Rosi locates the category and Add controls.
      if (filtering && (event.target as Element).closest("#pickup-guide")) setQuery("");
    }}>
      <div className={styles.catalog}>
        <MenuVideoNote english={english} />
        {invalidLink && <p className={styles.notice} role="status">
          {english ? "This item is no longer on the menu. Explore the other options below." : "Este producto ya no está en la carta. Puedes elegir otra opción."}
        </p>}
        {sections.length > 0 && <div id="categorias" className={styles.browse}>
          <search className={styles.search} aria-label={searchLabel}>
            <Search size={19} aria-hidden="true" />
            <input ref={search} type="search" value={query} aria-label={searchLabel} enterKeyHint="search" autoComplete="off"
              placeholder={english ? "Search by name or price" : "Buscar por nombre o precio"}
              onChange={event => setQuery(event.target.value)}
              onKeyDown={event => {
                if (event.nativeEvent.isComposing) return;
                if (event.key === "Escape") clearSearch();
                if (event.key === "Enter") event.currentTarget.blur();
              }} />
            <span role="status" aria-atomic="true">
              {filtering && (count === 0 ? (english ? "No results" : "Sin resultados")
                : english ? (count === 1 ? "1 item" : count + " items") : (count === 1 ? "1 producto" : count + " productos"))}
            </span>
            {query && <button type="button" onClick={clearSearch} aria-label={english ? "Clear search" : "Borrar búsqueda"}>
              <X size={19} aria-hidden="true" />
            </button>}
          </search>
          {(!filtering || visible.length > 1) && <nav className={styles.categories} style={{ "--category-cols": Math.ceil(visible.length / 2) } as CSSProperties}
            aria-label={english ? "Menu categories" : "Categorías de la carta"}>
            {visible.map(section => <a key={section.id} href={"#" + section.id}>{section.label}</a>)}
          </nav>}
        </div>}
        {filtering && count === 0 && <div className={styles.noMatch}>
          <p>{english ? "Try “coffee”, “offers” or “under $4”." : "Prueba con «café», «ofertas» o «hasta $4»."}</p>
          <button type="button" className={styles.more} onClick={clearSearch}>{english ? "Show the full menu" : "Ver toda la carta"}</button>
        </div>}
        {visible.map(section => (
          <section key={section.id} className={styles.group} aria-labelledby={section.id} itemProp="hasMenuSection" itemScope itemType="https://schema.org/MenuSection">
            <div className={styles.groupHeading}>
              <h2 id={section.id} itemProp="name">{section.label}</h2>
              {section.vessel && <BuildSundaeLink vessel={section.vessel} english={english} />}
            </div>
            <ul>
              {section.products.map(product => {
                const quantity = cart.lines.find(line => !line.sundae && line.productId === product.id)?.quantity ?? 0;
                const soldOut = product.maxProducible <= 0;
                const price = salePriceWithTax(product, taxRateBps);
                const scoops = coneScoops(product);
                const disabled = soldOut || quantity >= Math.min(12, product.maxProducible) || pickupCount(cart.lines) >= 24 ||
                  (!scoops && !quantity && cart.lines.length >= 20) || !!cart.attempt;
                const action = scoops ? (english ? "Choose flavor" : "Elegir sabor") : (english ? "Add" : "Añadir");
                return <li key={product.id} className={styles.card} id={"producto-" + product.slug} itemProp="hasMenuItem" itemScope itemType="https://schema.org/MenuItem">
                  <h3 className={styles.cardHeading}><button type="button" className={styles.dish} data-product-id={product.id}
                    aria-labelledby={"dish-" + product.id} aria-describedby={productVideo(product) ? "menu-video-note" : undefined}
                    aria-haspopup="dialog" onClick={event => {
                    trigger.current = event.currentTarget; setSelected(product);
                  }}>
                    <MenuCardPhoto product={product} className={styles.photo} sizes="(max-width: 560px) 44vw, (max-width: 1100px) 30vw, 275px" />
                    <span className={styles.dishTitle} id={"dish-" + product.id} itemProp="name">{product.name}</span>
                  </button></h3>
                  <p className={styles.description} itemProp="description">{product.description}</p>
                  <div className={styles.purchase}>
                    <div className={styles.price} itemProp="offers" itemScope itemType="https://schema.org/Offer">
                      <meta itemProp="priceCurrency" content="USD" />
                      <meta itemProp="price" content={(price / 100).toFixed(2)} />
                      <link itemProp="availability" href={soldOut ? "https://schema.org/OutOfStock" : "https://schema.org/InStock"} />
                      <b>{formatUsd(price)}</b>
                      {product.offerPercent > 0 && <small><del>{formatUsd(withTax(product.priceCents, taxRateBps))}</del> · −{product.offerPercent}%</small>}
                    </div>
                    <button type="button" className={styles.add} aria-label={action + " " + product.name} aria-haspopup={scoops ? "dialog" : undefined}
                      data-tour={!scoops && !disabled ? "pickup-add" : undefined}
                      disabled={disabled}
                      onClick={event => {
                        if (scoops) { trigger.current = event.currentTarget; setSelected(product); }
                        else add(product);
                      }}>
                      {soldOut ? (english ? "Sold out" : "Agotado") : <>{!scoops && <Plus size={16} aria-hidden="true" />} {action}</>}
                    </button>
                  </div>
                </li>;
              })}
            </ul>
          </section>
        ))}
        {!sections.length && <p>{english ? "There are no items on the menu yet." : "Aún no hay productos en la carta."}</p>}
        <span className="sr-only" role="status">{notice}</span>
      </div>
      <PickupCheckout products={products} taxRateBps={taxRateBps} hours={hours} english={english}
        example={menu.find(p => !coneScoops(p) && p.maxProducible > 0)} />
    </div>
    {detail && <ProductDialog key={detail.id} product={detail} products={products} taxRateBps={taxRateBps} english={english} onClose={closeDetail} />}
  </>;
}
