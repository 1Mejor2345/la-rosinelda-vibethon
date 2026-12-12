"use client";

import { useState } from "react";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { addPickupCone, addPickupProduct, pickupLineKey, usePickupCart } from "@/lib/pickup-cart";
import type { SundaeSelection } from "@/lib/sundae-order";
import { formatUsd } from "@/lib/money";
import { publicPages } from "@/lib/public-seo";
import styles from "./pickup-product-action.module.css";

export function PickupProductAction({ product, english, price, coneSelection }: {
  product: { id: number; maxProducible: number }; english: boolean; price?: number; coneSelection?: SundaeSelection | null;
}) {
  const [feedback, setFeedback] = useState("");
  const cart = usePickupCart();
  const key = pickupLineKey({ productId: product.id, quantity: 1, sundae: coneSelection ?? undefined });
  const quantity = cart.lines.find(line => pickupLineKey(line) === key)?.quantity ?? 0;
  const soldOut = product.maxProducible <= 0;
  const atLimit = quantity >= Math.min(12, product.maxProducible);
  return <div className={styles.actions}>
    <button type="button" disabled={soldOut || atLimit || !!cart.attempt || coneSelection === null} onClick={() => {
      const added = coneSelection ? addPickupCone(product.id, coneSelection.flavorId, coneSelection.secondFlavorId) : addPickupProduct(product.id);
      setFeedback(added ? (english ? `Added · ${quantity + 1} in your order` : `Añadido · ${quantity + 1} en tu pedido`)
        : (english ? "Review your cart to add more." : "Revisa tu carrito para añadir más."));
    }}>
      <ShoppingBag aria-hidden="true" size={17} />
      {soldOut ? (english ? "Sold out" : "Agotado") : atLimit ? (english ? "Limit reached" : "Límite alcanzado")
        : (english ? "Add to order" : "Añadir al pedido")}
      {price !== undefined && !soldOut && " · " + formatUsd(price)}
    </button>
    {cart.lines.length > 0 && <a href={publicPages.menu[english ? "en" : "es"] + "#pedido"} onClick={event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (location.pathname === event.currentTarget.pathname) event.currentTarget.closest("dialog")?.close("pickup");
    }}>
      {english ? "View order" : "Ver pedido"} <ArrowRight size={16} aria-hidden="true" />
    </a>}
    <span role="status">{feedback}</span>
  </div>;
}
