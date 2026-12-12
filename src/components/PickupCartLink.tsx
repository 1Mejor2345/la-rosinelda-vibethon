"use client";

import { ShoppingBag } from "lucide-react";
import { pickupCount, usePickupCart } from "@/lib/pickup-cart";
import { publicPages } from "@/lib/public-seo";
import styles from "./pickup-link.module.css";

export function PickupCartLink({ english = false, compact = false, local = false }: {
  english?: boolean; compact?: boolean; local?: boolean;
}) {
  const quantity = pickupCount(usePickupCart().lines);
  const label = english ? "Your order" : "Tu pedido";
  const units = english ? (quantity === 1 ? "item" : "items") : (quantity === 1 ? "artículo" : "artículos");
  return <a className={styles.link} href={(local ? "" : publicPages.menu[english ? "en" : "es"]) + "#pedido"}
    aria-label={label + ", " + quantity + " " + units} title={label}>
    <ShoppingBag size={18} aria-hidden="true" />
    {!compact && <span className={styles.text}>{label}</span>}
    <span className={styles.count} aria-hidden="true">{quantity}</span>
  </a>;
}
