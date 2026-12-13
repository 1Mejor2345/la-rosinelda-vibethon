"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight, History, Trash2 } from "lucide-react";
import { formatUsd } from "@/lib/money";
import { clearPickupHistory, usePickupCart } from "@/lib/pickup-cart";
import { formatPickupAt } from "@/lib/pickup-schedule";
import { trackingPath } from "@/lib/tracking-link";
import styles from "./pickup-options.module.css";

export function PickupHistory({ english }: { english: boolean }) {
  const { history } = usePickupCart();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const t = (es: string, en: string) => english ? en : es;
  if (!history?.length) return null;
  return <div className={styles.history}>
    <button type="button" className={styles.toggle} aria-expanded={open} aria-controls="pickup-history"
      onClick={() => { setConfirm(false); setOpen(!open); }}>
      <History size={18} aria-hidden="true" />
      {t("Mis pedidos", "My orders")}
      <span>{history.length}</span>
      <ChevronDown size={17} aria-hidden="true" />
    </button>
    <div id="pickup-history" hidden={!open}>
      {open && <>
        <p>{t("Últimos 10 pedidos web en este navegador. Toca uno para ver su estado.",
          "Last 10 online orders in this browser. Select an order to check its status.")}</p>
        <ol>
          {history.map(order => {
            const when = order.pickupAt || order.savedAt;
            return <li key={order.trackingToken}>
              <a href={trackingPath(order.trackingToken, english)}>
                <strong>{t("Pedido", "Order")} #{order.invoiceNumber.slice(-6)}</strong>
                <b>{formatUsd(order.totalCents)}</b>
                <ChevronRight size={17} aria-hidden="true" />
                {when && <time dateTime={when}>
                  {order.pickupAt ? t("Retiro", "Pickup") : t("Compra", "Ordered")} · {formatPickupAt(when, english)}
                </time>}
              </a>
            </li>;
          })}
        </ol>
        {confirm ? <div className={styles.confirm}>
          <p role="alert">{t("Perderás los enlaces y el último comprobante guardado aquí. Tus pedidos seguirán vigentes.",
            "This will remove the links and latest receipt from this browser. Your orders won’t be cancelled.")}</p>
          <button type="button" onClick={() => setConfirm(false)}>{t("Cancelar", "Cancel")}</button>
          <button type="button" onClick={() => {
            setConfirm(false);
            setOpen(false);
            clearPickupHistory();
            document.getElementById("pedido")?.focus({ preventScroll: true });
          }}>{t("Borrar historial", "Clear history")}</button>
        </div> : <button type="button" onClick={() => setConfirm(true)}>
          <Trash2 size={15} aria-hidden="true" />{t("Borrar de este navegador", "Clear from this browser")}
        </button>}
      </>}
    </div>
  </div>;
}
