"use client";

import { useRef, useState, type CSSProperties } from "react";
import dynamic from "next/dynamic";
import { Plus } from "lucide-react";
import { BuildSundaeLink } from "./BuildSundaeLink";
import { coneScoops } from "@/lib/sundae-order";
import type { GalleryProduct } from "./ProductDialog";
import { CatalogPhoto } from "./CatalogPhoto";
import { PickupCheckout } from "./PickupCheckout";
import { addPickupProduct, pickupCount, usePickupCart } from "@/lib/pickup-cart";
import { formatUsd, salePriceWithTax, withTax } from "@/lib/money";
import styles from "./full-menu.module.css";

const ProductDialog = dynamic(() => import("./ProductDialog"));

export function FullMenuItems({ sections, products, taxRateBps, hours, english }: {
  sections: { id: string; label: string; products: GalleryProduct[]; vessel: "cono" | "copa" | null }[];
  products: GalleryProduct[]; taxRateBps: number; hours: string; english: boolean;
}) {
  const [selected, setSelected] = useState<GalleryProduct | null>(null);
  const [notice, setNotice] = useState("");
  const trigger = useRef<HTMLButtonElement>(null);
  const cart = usePickupCart();
  function add(product: GalleryProduct) {
    if (addPickupProduct(product.id)) {
      setNotice(english ? product.name + " added to your order." : "Añadiste " + product.name + " a tu pedido.");
    } else {
      setNotice(english ? "Review your order to continue." : "Revisa tu pedido para continuar.");
    }
  }
  return <>
    <div className={styles.orderLayout}>
      <div className={styles.catalog}>
        {sections.length > 0 && <nav className={styles.categories} style={{ "--category-cols": Math.ceil(sections.length / 2) } as CSSProperties}
          id="categorias" aria-label={english ? "Menu categories" : "Categorías de la carta"}>
          {sections.map(section => <a key={section.id} href={"#" + section.id}>{section.label}</a>)}
        </nav>}
        {sections.map(section => (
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
                  <h3 className={styles.cardHeading}><button type="button" className={styles.dish} aria-labelledby={"dish-" + product.id} aria-haspopup="dialog" onClick={event => {
                    trigger.current = event.currentTarget; setSelected(product);
                  }}>
                    <span className={styles.photo}><CatalogPhoto src={product.imageUrl} alt={product.name} sizes="(max-width: 560px) 44vw, (max-width: 1100px) 30vw, 275px" /></span>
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
        example={sections.flatMap(section => section.products).find(p => !coneScoops(p) && p.maxProducible > 0)} />
    </div>
    {selected && <ProductDialog key={selected.id} product={selected} products={products} taxRateBps={taxRateBps} english={english} onClose={() => {
      setSelected(null);
      trigger.current?.focus({ preventScroll: true });
    }} />}
  </>;
}
