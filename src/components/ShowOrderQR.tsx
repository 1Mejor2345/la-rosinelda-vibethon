"use client";

import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import { QrCode, X } from "lucide-react";
import styles from "./show-order-qr.module.css";

const OrderQR = dynamic(() => import("./OrderQR"), { ssr: false });

export function ShowOrderQR({ href, code, english = false, enlarge = false }: {
  href: string; code: string; english?: boolean; enlarge?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [opened, setOpened] = useState(false);
  const label = english ? "Order tracking QR" : "QR de seguimiento del pedido";
  return <>
    <button type="button" className={styles.trigger} aria-haspopup="dialog"
      onClick={() => { setOpened(true); dialog.current?.showModal(); }}>
      <QrCode size={18} aria-hidden="true" />
      {enlarge ? "Ampliar QR" : english ? "Show pickup QR" : "Mostrar QR del pedido"}
    </button>
    <dialog className={styles.modal} aria-label={label} ref={dialog}
      onClose={event => { event.stopPropagation(); setOpened(false); }} onClick={event => {
        if (event.target === dialog.current) dialog.current?.close();
      }}>
      {opened && <div>
        <button type="button" aria-label={english ? "Close QR" : "Cerrar QR"} onClick={() => dialog.current?.close()}>
          <X size={22} aria-hidden="true" />
        </button>
        <p>{english ? "Pickup code" : "Código de recogida"}</p>
        <strong>{code}</strong>
        <OrderQR value={href} label={label} size={290} />
        <p>{english ? "Scan to track your order on another device." : "Escanea para seguir tu pedido en otro dispositivo."}</p>
      </div>}
    </dialog>
  </>;
}
