"use client";

import { ReceiptText, ShoppingBag } from "lucide-react";
import { trackingPath } from "@/lib/tracking-link";
import { pickupCount, usePickupCart } from "@/lib/pickup-cart";
import { publicPages } from "@/lib/public-seo";
import styles from "./pickup-link.module.css";

export function PickupCartLink({ english = false, compact = false, local = false }: {
  english?: boolean; compact?: boolean; local?: boolean;
}) {
  const cart = usePickupCart();
  const quantity = pickupCount(cart.lines);
  if (compact && !local && cart.receipt?.trackingToken) {
    const label = english ? "Track my order" : "Seguir mi pedido";
    return <a className={styles.link} data-order-link="tracking" href={trackingPath(cart.receipt.trackingToken, english)} aria-label={label} title={label}>
      <ReceiptText size={20} aria-hidden="true" />
      <span className={styles.compactText}>{label}</span>
    </a>;
  }
  const label = english ? "Your order" : "Tu pedido";
  const units = english ? (quantity === 1 ? "item" : "items") : (quantity === 1 ? "artículo" : "artículos");
  return <a className={styles.link} data-order-link="cart" href={(local ? "" : publicPages.menu[english ? "en" : "es"]) + "#pedido"}
    aria-label={label + ", " + quantity + " " + units} title={label}>
    <ShoppingBag size={18} aria-hidden="true" />
    <span className={compact ? styles.compactText : styles.text}>{label}</span>
    {quantity > 0 && <span className={styles.count} aria-hidden="true">{quantity}</span>}
  </a>;
}
