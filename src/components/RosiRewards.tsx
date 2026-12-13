"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Copy, Gift, PawPrint } from "lucide-react";
import { cardCode, newCardCode, stampsPerTreat } from "@/lib/loyalty";
import { formatUsd } from "@/lib/money";
import Image from "next/image";
import styles from "./rosi-rewards.module.css";

const storage = "rosinelda.huellitas.v1";

export function useRosiRewards(staff = false) {
  const [code, setCode] = useState("");
  const [balance, setBalance] = useState<number | null>(null);
  const [redeem, setRedeem] = useState(false);
  const [offline, setOffline] = useState(false);
  const [temporary, setTemporary] = useState(false);
  const sequence = useRef(0);

  async function refresh(key: string) {
    if (!key) return;
    const id = ++sequence.current;
    try {
      const r = await fetch("/api/loyalty", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: key }), signal: AbortSignal.timeout(8000),
      });
      if (!r.ok) throw new Error();
      const data = await r.json();
      if (id !== sequence.current) return;
      setBalance(data.balance);
      setOffline(false);
      if (data.balance < stampsPerTreat) setRedeem(false);
    } catch {
      if (id === sequence.current) setOffline(true);
    }
  }

  function change(key: string, save = true) {
    sequence.current++;
    setCode(key);
    setBalance(null);
    setRedeem(false);
    setOffline(false);
    if (save && !staff) {
      try {
        if (key) localStorage.setItem(storage, key);
        else localStorage.removeItem(storage);
        setTemporary(false);
      } catch { setTemporary(true); }
    }
    if (key) void refresh(key);
  }

  useEffect(() => {
    if (staff) return;
    function restore() {
      try { change(cardCode(localStorage.getItem(storage)) ?? "", false); } catch { /* Storage is optional. */ }
    }
    function sync(event: StorageEvent) {
      if (event.key === storage || event.key === null) restore();
    }
    restore();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
    // Read once per checkout session. A different tab can also unlink the card.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [staff]);

  function update(key: string, value: number) {
    if (!code || code !== key) return;
    sequence.current++;
    setBalance(value);
    setOffline(false);
    setRedeem(false);
  }

  return { code, balance, redeem, setRedeem, staff, offline, temporary, change, refresh, update };
}

type Rewards = ReturnType<typeof useRosiRewards>;
export function RosiRewards({ rewards: c, english = false, rewardGross, locked = false, discount = false }: {
  rewards: Rewards; english?: boolean; rewardGross: number; locked?: boolean; discount?: boolean;
}) {
  const t = (es: string, en: string) => english ? en : es;
  const [typed, setTyped] = useState("");
  const [feedback, setFeedback] = useState("");
  const [confirmUnlink, setConfirmUnlink] = useState(false);
  const [reveal, setReveal] = useState(false);
  const n = c.balance ?? 0;
  const ready = n >= stampsPerTreat;
  const canRedeem = ready && rewardGross > 0 && !discount;
  const formatted = c.code.match(/.{4}/g)?.join(" ") ?? "";
  function link(raw: string) {
    const valid = cardCode(raw);
    if (!valid) {
      setFeedback(t("Revisa los 16 caracteres de la tarjeta.", "Check the 16 characters on your card."));
      return;
    }
    c.change(valid);
    setTyped("");
    setFeedback("");
    setConfirmUnlink(false);
    setReveal(false);
  }

  return <div className={c.staff ? styles.staff : styles.slot}>
    <details className={styles.club} onToggle={e => {
      if (e.currentTarget.open && c.code && !locked) void c.refresh(c.code);
      if (!e.currentTarget.open) { setReveal(false); setFeedback(""); setConfirmUnlink(false); }
    }}>
      <summary>
        <PawPrint size={18} aria-hidden="true" />
        <strong>{t("Huellitas de Rosi", "Rosi’s Paw Prints")}</strong>
        {c.code && <span>{c.balance == null ? "…" : ready ? <Gift size={18} aria-label={t("Premio disponible", "Reward available")} /> : n + "/10"}</span>}
        <ChevronDown size={16} aria-hidden="true" />
      </summary>
      <div className={styles.inner}>
        <div className={styles.story}>
          <Image src={ready ? "/brand/rosi-entusiasmo.webp" : "/brand/rosi-guino.webp"} width={57} height={64} unoptimized
            alt={ready ? t("Rosi celebra tu premio", "Rosi celebrates your reward") : t("Rosi te guiña un ojo", "Rosi winks at you")} />
          <p>{t("Cada compra pagada suma una huella. Con diez, disfruta un cono sencillo o un vaso de una bola gratis.", "Earn a paw print on each paid order. Ten get you a free single-scoop cone or cup.")}</p>
        </div>
        {c.code ? <>
          <div className={styles.paws} aria-hidden="true">
            {Array.from({ length: stampsPerTreat }, (_, i) =>
              <span data-earned={i < n} key={i}><PawPrint size={18} /></span>)}
          </div>
          <p role="status">{c.balance == null ? t("Consultando tarjeta…", "Checking card…")
            : n < 0 ? t(`Saldo de ${n} por compras anuladas. Las próximas huellas lo compensarán.`, `Balance of ${n} due to cancelled orders. Future paw prints will restore it.`)
            : ready ? t(`${n} huellas disponibles`, `${n} paw prints available`)
            : t(`${n} de 10 huellas`, `${n} of 10 paw prints`)}</p>
          {c.offline && <button type="button" disabled={locked} onClick={() => c.refresh(c.code)}>{t("Sin conexión. Volver a consultar", "Offline. Try again")}</button>}
          {c.temporary && <p>{t("Guarda tu código. Este navegador no puede recordar tu tarjeta.", "Save your code. This browser can’t remember your card.")}</p>}
          {c.staff ? <p>Tarjeta ···· {c.code.slice(-4)}</p> : <>
            <button type="button" aria-expanded={reveal} onClick={() => setReveal(!reveal)}>
              {reveal ? t("Ocultar código", "Hide code") : t("Mostrar código para caja", "Show code for the cashier")}
            </button>
            {reveal && <>
              <code>{formatted}</code>
              <button type="button" onClick={async () => {
                try { await navigator.clipboard.writeText(c.code); setFeedback(t("Código copiado", "Code copied")); }
                catch { setFeedback(t("Selecciona el código para copiarlo.", "Select the code to copy it.")); }
              }}><Copy size={15} aria-hidden="true" />{t("Copiar código", "Copy code")}</button>
              <p>{t("Guárdalo para usar tu tarjeta en otro dispositivo. Quien lo tenga podrá usar tus huellas.", "Keep this code for another device. Anyone with it can spend your paw prints.")}</p>
            </>}
          </>}
          {confirmUnlink && <p>{t("Antes de desvincular, guarda el código para recuperar tus huellas.", "Save the code before unlinking to keep your paw prints.")}</p>}
          <button type="button" disabled={locked} onClick={() => {
            if (!c.staff && !confirmUnlink) { setConfirmUnlink(true); setReveal(true); return; }
            c.change(""); setConfirmUnlink(false); setFeedback("");
          }}>{confirmUnlink ? t("Confirmar desvinculación", "Confirm unlink") : t("Desvincular tarjeta", "Unlink card")}</button>
          {confirmUnlink && <button type="button" onClick={() => setConfirmUnlink(false)}>{t("Cancelar", "Cancel")}</button>}
        </> : <>
          {!c.staff && <>
            <button type="button" disabled={locked} className={styles.create} onClick={() => link(newCardCode())}>{t("Crear mi tarjeta gratis", "Get my free card")}</button>
            <p>{t("Se guarda en este navegador, sin registro ni datos personales.", "Saved in this browser. No account or personal information needed.")}</p>
          </>}
          <label>{t("Código de tarjeta", "Card code")}
            <input type="text" value={typed} placeholder="XXXX XXXX XXXX XXXX" maxLength={24}
              autoComplete="off" spellCheck={false} disabled={locked}
              onChange={e => { setTyped(e.target.value); setFeedback(""); }}
              onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); link(typed); } }} />
          </label>
          <button type="button" disabled={locked || !typed.trim()} onClick={() => link(typed)}>{t("Vincular tarjeta", "Link card")}</button>
        </>}
        {feedback && <p role="status">{feedback}</p>}
      </div>
    </details>
    {ready && <div className={styles.claim}>
      {canRedeem ? <label><input type="checkbox" disabled={locked} checked={c.redeem} onChange={e => c.setRedeem(e.target.checked)} />
        <span>{t("Canjear 10 huellas", "Redeem 10 paw prints")} · −{formatUsd(rewardGross)}
          <small>{t("Una base gratis. Los extras se cobran aparte.", "One free base. Extras cost more.")}</small></span></label>
        : discount ? "Quita el descuento manual para canjear."
        : t("¡Premio listo! Añade un cono sencillo o un vaso para canjearlo.", "Reward ready! Add a single cone or a cup to redeem it.")}
    </div>}
  </div>;
}
