"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { ShowOrderQR } from "./ShowOrderQR";
import { trackingPath } from "@/lib/tracking-link";
import { orderLabels, useOrderStatus } from "./use-order-status";
import {
  beginPickup, changePickupQuantity, dismissPickupReceipt, finishPickup, pickupCount,
  pickupLineKey, usePickupCart, type PickupLine, type PickupPayment,
} from "@/lib/pickup-cart";
import { computeOrderTotals, formatUsd, saleUnitPrice } from "@/lib/money";
import { coneScoops, ingredientsFor, quoteSundae } from "@/lib/sundae-order";
import { isMenuProduct } from "@/lib/menu-products";
import type { GalleryProduct } from "./ProductDialog";
import styles from "./full-menu.module.css";

function ReceiptTracking({ token, code, english }: { token: string; code: string; english: boolean }) {
  const { order, error } = useOrderStatus(token);
  const href = trackingPath(token, english);
  return <div className={styles.tracking}>
    <p role="status">{error
      ? (english ? "Unable to check the order status." : "No pudimos consultar el estado.")
      : order ? orderLabels(english)[order.status] : (english ? "Checking your order…" : "Consultando tu pedido…")}</p>
    <a href={href} className={styles.pay}>{english ? "Track my order" : "Seguir mi pedido"} <ArrowRight size={18} aria-hidden="true" /></a>
    <ShowOrderQR href={href} code={code} english={english} />
  </div>;
}

function quoteCart(lines: PickupLine[], products: GalleryProduct[]) {
  const byId = new Map(products.map(product => [product.id, product]));
  const demand = new Map<number, number>();
  const quotes = lines.map(line => {
    const s = line.sundae;
    const product = byId.get(line.productId);
    const combination = s && product ? quoteSundae(product, s, byId) : null;
    const components = ingredientsFor(line.productId, s);
    const portions = new Map<number, number>();
    for (const id of components) {
      portions.set(id, (portions.get(id) || 0) + 1);
      demand.set(id, (demand.get(id) || 0) + line.quantity);
    }
    // The base price covers the first scoop. Extra scoops and toppings are charged individually.
    const billable = s ? [line.productId, ...s.extraFlavorIds, ...s.toppingIds] : [line.productId];
    return {
      line, key: pickupLineKey(line), product, portions,
      valid: !!product && (s ? !!combination : isMenuProduct(product) && !coneScoops(product)),
      details: components.slice(1).map(id => byId.get(id)?.name.replace(/^porción\s+/i, "")).filter(Boolean).join(" · "),
      unit: s ? combination?.unitPriceCents ?? 0 : product ? saleUnitPrice(product) : 0,
      listUnit: billable.reduce((sum, id) => sum + (byId.get(id)?.priceCents ?? 0), 0),
    };
  });
  return quotes.map(quote => {
    const remaining = [...quote.portions].map(([id, portions]) =>
      Math.floor(((byId.get(id)?.maxProducible ?? 0) - (demand.get(id) || 0)) / portions));
    return { ...quote, available: quote.valid && remaining.every(n => n >= 0), canAdd: quote.valid && remaining.every(n => n >= 1) };
  });
}

export function PickupCheckout({ products, taxRateBps, english }: {
  products: GalleryProduct[]; taxRateBps: number; english: boolean;
}) {
  const cart = usePickupCart();
  const qty = pickupCount(cart.lines);
  const quoted = quoteCart(cart.lines, products);
  const totals = computeOrderTotals({ lines: quoted.map(q => ({ quantity: q.line.quantity, unitPriceCents: q.unit })), taxRateBps });
  const saving = quoted.reduce((sum, q) => sum + (q.listUnit - q.unit) * q.line.quantity, 0);
  const [alias, setAlias] = useState("Mora");
  const [scenario, setScenario] = useState("approved");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const sending = useRef(false);
  const receiptHeading = useRef<HTMLHeadingElement>(null);
  const focusReceipt = useRef(false);
  const router = useRouter();
  const [refreshing, refreshCatalog] = useTransition();
  const t = (es: string, en: string) => english ? en : es;
  const locked = Boolean(cart.attempt) || busy;
  const unavailable = quoted.some(q => !q.available);

  useEffect(() => {
    if (cart.receipt && focusReceipt.current) {
      receiptHeading.current?.focus({ preventScroll: true });
      focusReceipt.current = false;
    }
  }, [cart.receipt]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sending.current || refreshing || (!cart.attempt && (!qty || unavailable))) return;
    const payment: PickupPayment = scenario === "transfer"
      ? { method: "transfer", reference: "DEMO-" + crypto.randomUUID().slice(0, 8).toUpperCase() }
      : { method: "card", testCard: scenario === "rejected" ? "0002" : "4242" };
    sending.current = true;
    setBusy(true);
    setMessage("");
    try {
      const attempt = cart.attempt ?? await beginPickup({
        customerName: alias, payment, expectedTaxRateBps: taxRateBps,
        expectedTotalCents: totals.totalCents,
        items: quoted.map(q => ({ ...q.line, expectedUnitPriceCents: q.unit })),
      }, cart.revision);
      if (!attempt) {
        setMessage(t("Tu pedido cambió. Revisa el total y vuelve a confirmar.", "Your order changed. Check the total and confirm again."));
        return;
      }
      const res = await fetch("/api/pickup", {
        method: "POST", headers: { "Content-Type": "application/json", "Idempotency-Key": attempt.key },
        body: JSON.stringify(attempt.body), signal: AbortSignal.timeout(20000),
      });
      const result = await res.json();
      if (res.ok && result.ok && typeof result.pickupCode === "string" && typeof result.invoiceNumber === "string" && Number.isSafeInteger(result.totalCents)) {
        focusReceipt.current = true;
        finishPickup(attempt.key, { pickupCode: result.pickupCode, invoiceNumber: result.invoiceNumber,
          totalCents: result.totalCents, trackingToken: result.trackingToken });
        refreshCatalog(() => router.refresh());
      } else if ([400, 402, 409].includes(res.status)) {
        finishPickup(attempt.key);
        if (result.code === "payment_rejected" || res.status === 402) {
          setMessage(t("La tarjeta de prueba fue rechazada. Elige la tarjeta aprobada o la transferencia para reintentar.",
            "The test card was declined. Choose the approved card or transfer and try again."));
        } else if (result.code === "stock_changed") {
          setMessage(t("Cambió la disponibilidad. Reduce las cantidades o retira un producto antes de confirmar.",
            "Availability changed. Reduce a quantity or remove an item before confirming."));
          refreshCatalog(() => router.refresh());
        } else if (result.code === "price_changed") {
          setMessage(t("Cambió el precio. Revisa los importes actualizados antes de confirmar.",
            "A price changed. Review the updated amounts before confirming."));
          refreshCatalog(() => router.refresh());
        } else {
          setMessage(t("Revisa las cantidades y los productos de tu pedido.", "Check the items and quantities in your order."));
        }
      } else throw new Error("Unconfirmed response");
    } catch {
      setMessage(t("Aún no pudimos confirmar el resultado. Reintenta con el mismo pedido para recuperar tu comprobante.",
        "We haven't received confirmation yet. Retry the same order to retrieve your receipt."));
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  const cartLabel = t("Tu pedido", "Your order");
  return <aside id="pedido" className={styles.checkout} aria-label={cartLabel} tabIndex={-1}>
    <div className={styles.receiptHead}><ShoppingBag size={23} aria-hidden="true" /><h2>{cartLabel}</h2></div>
    {cart.receipt ? <div className={styles.done}>
      <div className={styles.confirmIcon}><Check aria-hidden="true" /></div>
      <h3 ref={receiptHeading} tabIndex={-1}>{t("Pedido de prueba confirmado", "Demo order confirmed")}</h3>
      <p>{t("Código de recogida", "Pickup code")}</p><strong className={styles.pickupCode}>{cart.receipt.pickupCode}</strong>
      <p>{t("Comprobante", "Receipt")} {cart.receipt.invoiceNumber} · {formatUsd(cart.receipt.totalCents)}</p>
      {cart.receipt.trackingToken && <ReceiptTracking key={cart.receipt.trackingToken} token={cart.receipt.trackingToken}
        code={cart.receipt.pickupCode} english={english} />}
      <a href="#categorias" className={styles.more} onClick={() => { dismissPickupReceipt(); setMessage(""); }}>{t("Hacer otro pedido", "Start another order")} <ArrowRight size={16} /></a>
    </div> : !qty ? <div className={styles.empty}>
      <p>{t("¿Qué se te antoja?", "What are you craving?")}</p>
      <span>{t("Añade algo de la carta para empezar.", "Add something from the menu to get started.")}</span>
      <a className={styles.more} href="#categorias">{t("Explorar la carta", "Explore the menu")} <ArrowRight size={16} /></a>
    </div> : <form onSubmit={submit} className={styles.orderForm}>
      <ul className={styles.cartLines}>
        {quoted.map(q => {
          const title = q.product?.name ?? t("Producto retirado", "Discontinued item");
          return <li key={q.key}>
            <div className={styles.lineHead}><strong>{title}</strong><b>{formatUsd(q.unit * q.line.quantity)}</b></div>
            {q.details && <p className={styles.details}>{q.details}</p>}
            {!q.valid && <p className={styles.availability}>{q.product && coneScoops(q.product)
              ? t("Quita este cono y elige sus sabores en la carta.", "Remove this cone and choose its flavors on the menu.")
              : t("Quita este artículo y vuelve a elegir en la carta o en el armador.", "Remove this item and choose again from the menu or builder.")}</p>}
            {q.valid && !q.available && <p className={styles.availability}>{t("Revisa la cantidad disponible", "Check available quantity")}</p>}
            <div className={styles.lineActions}>
              <div className={styles.quantity}>
                <button type="button" disabled={locked || q.line.quantity <= 1} aria-label={t("Quitar una unidad de ", "Remove one ") + title}
                  onClick={() => changePickupQuantity(q.key, q.line.quantity - 1)}><Minus size={15} /></button>
                <output aria-label={t("Cantidad de ", "Quantity of ") + title}>{q.line.quantity}</output>
                <button type="button" disabled={locked || !q.canAdd || q.line.quantity >= 12 || qty >= 24} aria-label={t("Añadir una unidad de ", "Add one ") + title}
                  onClick={() => changePickupQuantity(q.key, q.line.quantity + 1)}><Plus size={15} /></button>
              </div>
              <button type="button" className={styles.remove} disabled={locked} aria-label={t("Eliminar ", "Remove ") + title}
                onClick={() => changePickupQuantity(q.key, 0)}><Trash2 size={15} /></button>
            </div>
          </li>;
        })}
      </ul>
      <dl className={styles.totals}>
        <div><dt>Subtotal</dt><dd>{formatUsd(totals.subtotalCents + saving)}</dd></div>
        {saving > 0 && <div><dt>{t("Promociones", "Offers")}</dt><dd>−{formatUsd(saving)}</dd></div>}
        <div><dt>{t("IVA", "VAT")} ({taxRateBps / 100}%)</dt><dd>{formatUsd(totals.taxCents)}</dd></div>
        <div><dt>Total</dt><dd>{formatUsd(totals.totalCents)}</dd></div>
      </dl>
      <fieldset className={styles.fields} disabled={locked}>
        <legend>{t("Recogida de demostración", "Demo pickup")}</legend>
        <label>{t("Alias de recogida", "Pickup alias")}<select value={cart.attempt?.body.customerName ?? alias} onChange={e => setAlias(e.target.value)}>
          <option value="Mora">{t("Mora", "Blackberry")}</option><option value="Mango">Mango</option><option value="Fresa">{t("Fresa", "Strawberry")}</option>
        </select></label>
        <label>{t("Pago simulado", "Simulated payment")}<select value={cart.attempt ? (cart.attempt.body.payment.method === "transfer" ? "transfer" : cart.attempt.body.payment.testCard === "0002" ? "rejected" : "approved") : scenario} onChange={e => setScenario(e.target.value)}>
          <option value="approved">{t("Tarjeta de prueba · aprobada", "Test card · approved")}</option>
          <option value="transfer">{t("Transferencia de prueba", "Test transfer")}</option>
          <option value="rejected">{t("Tarjeta de prueba · rechazada", "Test card · declined")}</option>
        </select></label>
      </fieldset>
      {message && <p role="alert" className={styles.notice}>{message}</p>}
      {cart.attempt && !busy && !message && <p className={styles.notice}>{t("Tu confirmación está pendiente. Puedes recuperar el resultado de este pedido.", "Confirmation is pending. You can retrieve the result of this order.")}</p>}
      <button type="submit" className={styles.pay} disabled={busy || refreshing || (!cart.attempt && unavailable)}>
        {busy || refreshing ? t("Un momento…", "One moment…") : cart.attempt ? t("Reintentar confirmación", "Retry confirmation") : t("Confirmar pedido de prueba", "Confirm demo order")}
        <ArrowRight size={17} aria-hidden="true" />
      </button>
      <a className={styles.more} href="#categorias">{t("Seguir eligiendo", "Keep browsing")}</a>
    </form>}
  </aside>;
}
