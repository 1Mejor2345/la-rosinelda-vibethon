"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import { ArrowUpRight, CalendarClock, Check, ChefHat, ChevronDown, CircleCheck, Globe2, MapPin, RefreshCw, ShoppingBag, Star } from "lucide-react";
import { formatPickupAt } from "@/lib/pickup-schedule";
import { usePickupCart } from "@/lib/pickup-cart";
import { isTrackingToken, trackingPath } from "@/lib/tracking-link";
import { orderLabels, stages, useOrderStatus, type TrackedOrder } from "./use-order-status";
import { RosineldaLogo } from "./RosineldaLogo";
import { ThemeToggle } from "./ThemeToggle";
import { RosiPortrait, type RosiPose } from "./RosiPortrait";
import styles from "./order-tracker.module.css";

function onFragmentChange(callback: () => void) {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
}

const poses: Record<TrackedOrder["status"], RosiPose> = {
  preparing: "guino", ready: "entusiasmo", delivered: "contenta", voided: "pensativa",
};

function WindowDisplay({ pose }: { pose: RosiPose }) {
  return <div className={styles.window} aria-hidden="true">
    <div className={styles.awning} />
    <div className={styles.arch}>
      <RosiPortrait key={pose} pose={pose} width={250} height={300} className={styles.rosi} />
    </div>
    <div className={styles.ledge} />
  </div>;
}

function Progress({ status, english }: { status: TrackedOrder["status"]; english: boolean }) {
  const labels = english ? ["Preparing", "Ready", "Picked up"] : ["Preparando", "Listo", "Entregado"];
  const icons = [ChefHat, ShoppingBag, CircleCheck];
  return <ol className={styles.steps} aria-label={english ? "Order progress" : "Progreso del pedido"}>
    {stages.map((step, i) => {
      const passed = stages.slice(i + 1).some(later => later === status);
      const Icon = passed ? Check : icons[i];
      return <li key={step} data-done={passed || undefined} aria-current={status === step ? "step" : undefined}>
        <span><Icon size={21} aria-hidden="true" /></span>{labels[i]}
      </li>;
    })}
  </ol>;
}

function Rating({ token, english, result, onRecorded, refresh }: {
  token: string; english: boolean; result: number | null; onRecorded: (rating: number) => void; refresh: () => void;
}) {
  const [score, setScore] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  function stars(n: number) {
    const unit = english ? (n === 1 ? "star" : "stars") : (n === 1 ? "estrella" : "estrellas");
    return n + " " + unit;
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!score || busy) return;
    setBusy(true);
    setError(false);
    try {
      const response = await fetch("/api/tracking", {
        method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify({ rating: score }), signal: AbortSignal.timeout(10000),
      });
      const data = await response.json();
      if ((response.ok || response.status === 409) && data.rating) {
        onRecorded(data.rating);
      } else {
        refresh();
        setError(true);
      }
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  return <div className={styles.rating}>
    <div role="status">{result && <>
      <p>{english ? "Thanks for rating your visit!" : "¡Gracias por calificarnos!"}</p>
      <span className="sr-only">{stars(result)}</span>
      <div className={styles.stars} aria-hidden="true">{[1, 2, 3, 4, 5].map(n =>
        <Star key={n} size={29} fill={n <= result ? "var(--brand-yellow)" : "none"} />)}</div>
    </>}</div>
    {!result && <form onSubmit={submit}>
      <fieldset disabled={busy}>
        <legend>{english ? "Rate your experience" : "Califica tu experiencia"}</legend>
        <div className={styles.stars}>{[1, 2, 3, 4, 5].map(n =>
          <label key={n}>
            <input type="radio" className="sr-only" name="rating" value={n} checked={score === n}
              onChange={() => setScore(n)} aria-label={stars(n)} />
            <Star aria-hidden="true" size={32} fill={n <= score ? "var(--brand-yellow)" : "none"} />
          </label>)}</div>
      </fieldset>
      <button className={styles.action} disabled={!score || busy} type="submit">
        {busy ? (english ? "Sending…" : "Enviando…") : (english ? "Send rating" : "Enviar calificación")}
      </button>
      {error && <p role="alert">{english ? "Couldn't confirm your rating. Please try again." : "No pudimos confirmar tu calificación. Vuelve a intentarlo."}</p>}
    </form>}
  </div>;
}

function Missing({ english }: { english: boolean }) {
  return <>
    <h1>{english ? "Check your link" : "Revisa tu enlace"}</h1>
    <p>{english ? "Scan the QR on your receipt or choose Track my order on your confirmation." :
      "Escanea el QR de tu comprobante o toca «Seguir mi pedido» en la confirmación de compra."}</p>
    <a className={styles.action} href={english ? "/en/menu#pedido" : "/carta#pedido"}>
      {english ? "View my order" : "Ver mi pedido"}
    </a>
  </>;
}

function LiveOrder({ token, english }: { token: string; english: boolean }) {
  const { order, error, refresh } = useOrderStatus(token);
  const { history } = usePickupCart();
  const [recorded, setRecorded] = useState<number | null>(null);
  const status = order?.status;
  const rating = order?.status === "delivered" ? order.rating ?? recorded : null;
  const pose = rating ? (rating >= 4 ? "feliz" : "pensativa") : status ? poses[status] : error ? "pensativa" : "saludo";
  const t = (es: string, en: string) => english ? en : es;
  const labels = orderLabels(english);
  const detail = {
    preparing: t("Te avisaré aquí en cuanto esté listo.", "I'll let you know here as soon as it's ready."),
    ready: t("Muestra este código en el mostrador para retirar tu pedido.", "Show this code at the counter to pick up your order."),
    delivered: rating ? t("Tu opinión nos ayuda a mejorar.", "Your feedback helps us improve.")
      : t("¡Que lo disfrutes! ¿Cómo te fue hoy?", "Enjoy! How was your visit?"),
    voided: t("Este pedido se anuló. Consulta con el equipo si necesitas ayuda.", "This order was cancelled. Please ask our team if you need help."),
  };
  return <div className={styles.ticket} data-state={status}>
    <WindowDisplay pose={pose} />
    <div className={styles.body}>
      {error === "missing" ? <Missing english={english} /> : <>
        <div role="status" aria-atomic="true">
          <h1>{status ? labels[status] : error ? t("Sin conexión", "Connection lost") : t("Buscando tu pedido…", "Checking your order…")}</h1>
          {status && <p>{detail[status]}</p>}
        </div>
        {error === "network" && <div className={styles.alert} role="alert">
          <span>{t("No se pudo actualizar. Seguimos intentando.", "Couldn't update. We're retrying.")}</span>
          <button onClick={refresh}><RefreshCw size={16} aria-hidden="true" />{t("Reintentar", "Retry")}</button>
        </div>}
        {order && order.status !== "voided" && <>
          {order.pickupAt && <time className={styles.pickupAt} dateTime={order.pickupAt}>
            <CalendarClock size={18} aria-hidden="true" />
            {t("Retiro en Ibarra", "Pickup in Ibarra")} · {formatPickupAt(order.pickupAt, english)}
          </time>}
          <Progress status={order.status} english={english} />
          {order.status === "delivered"
            ? <Rating token={token} english={english} result={rating} onRecorded={setRecorded} refresh={refresh} />
            : <div className={styles.stub}>
              <span>{t("Código de recogida", "Pickup code")}</span>
              <strong>{order.code}</strong>
            </div>}
          <details className={styles.items}>
            <summary>{t("Tu pedido", "Your order")}<ChevronDown aria-hidden="true" size={19} /></summary>
            <ul>{order.items.map((item, i) => <li key={i}>
              <b>{item.quantity} ×</b> <div>{item.name}{item.notes && <small>{item.notes}</small>}</div>
            </li>)}</ul>
          </details>
        </>}
        {status && <a className={styles.link} target={status === "preparing" || status === "ready" ? "_blank" : undefined}
          rel="noreferrer" href={(english ? "/en" : "/") + (status === "preparing" || status === "ready" ? "#contacto" : "#catalogo")}>
          {status === "preparing" || status === "ready" ?
            <><MapPin size={18} aria-hidden="true" />{t("Cómo llegar", "Get directions")}</> : t("Volver a la carta", "Back to the menu")}
          <ArrowUpRight size={16} aria-hidden="true" />
        </a>}
        {!!history?.length && <a className={styles.link} href={english ? "/en/menu#pedido" : "/carta#pedido"}>
          <ShoppingBag size={18} aria-hidden="true" />{t("Mis pedidos", "My orders")}
        </a>}
      </>}
    </div>
  </div>;
}

export function OrderTracker({ english = false }: { english?: boolean }) {
  const token = useSyncExternalStore(onFragmentChange, () => window.location.hash.slice(1), () => null);
  const valid = isTrackingToken(token);
  return <div className={styles.page}>
    <header className={styles.header}>
      <a href={english ? "/en" : "/"}><RosineldaLogo variant="reverse" size="sm" /></a>
      <a className={styles.language} href={valid ? trackingPath(token, !english) : english ? "/pedido" : "/en/pedido"}
        aria-label={english ? "Español" : "English"} lang={english ? "es" : "en"}>
        <Globe2 size={17} aria-hidden="true" />{english ? "ES" : "EN"}
      </a>
      <ThemeToggle english={english} />
    </header>
    <main>
      {valid ? <LiveOrder key={token} token={token} english={english} /> :
        <div className={styles.ticket}>
          <WindowDisplay pose={token === null ? "saludo" : "pensativa"} />
          <div className={styles.body}>{token === null
            ? <h1>{english ? "Checking your order…" : "Buscando tu pedido…"}</h1>
            : <Missing english={english} />}</div>
        </div>}
    </main>
  </div>;
}
