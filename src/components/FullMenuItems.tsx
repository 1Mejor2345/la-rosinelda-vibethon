"use client";

import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import { ArrowUpRight } from "lucide-react";
import type { GalleryProduct } from "./ProductDialog";
import { formatUsd, saleUnitPrice } from "@/lib/money";
import styles from "./full-menu.module.css";

const ProductDialog = dynamic(() => import("./ProductDialog"));

export function FullMenuItems({ sections, english }: {
  sections: { id: string; label: string; products: GalleryProduct[] }[]; english: boolean;
}) {
  const [selected, setSelected] = useState<GalleryProduct | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <>
      <div className={styles.groups}>
        {sections.map(section => (
          <section key={section.id} aria-labelledby={section.id} itemProp="hasMenuSection" itemScope itemType="https://schema.org/MenuSection">
            <h2 id={section.id} itemProp="name">{section.label}</h2>
            <ul>
              {section.products.map(product => (
                <li key={product.id} id={"producto-" + product.slug} itemProp="hasMenuItem" itemScope itemType="https://schema.org/MenuItem">
                  <div>
                    <h3 itemProp="name"><button type="button" aria-haspopup="dialog" onClick={event => {
                      trigger.current = event.currentTarget;
                      setSelected(product);
                    }}>
                      {product.name} <ArrowUpRight size={15} aria-hidden="true" />
                    </button></h3>
                    <span>{formatUsd(saleUnitPrice(product))}</span>
                  </div>
                  {product.offerPercent > 0 && <p className={styles.offer}>{english ? "Was" : "Antes"} <del>{formatUsd(product.priceCents)}</del> · −{product.offerPercent}%</p>}
                  <p itemProp="description">{product.description}</p>
                  {product.maxProducible <= 0 && <strong>{english ? "Sold out" : "Agotado"}</strong>}
                </li>
              ))}
            </ul>
          </section>
        ))}
        {!sections.length && <p>{english ? "There are no items on the menu yet." : "Aún no hay productos en la carta."}</p>}
      </div>
      {selected && <ProductDialog key={selected.id} product={selected} english={english} onClose={() => {
        setSelected(null);
        trigger.current?.focus({ preventScroll: true });
      }} />}
    </>
  );
}
