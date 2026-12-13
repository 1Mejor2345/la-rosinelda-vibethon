"use client";

import { useEffect, useState } from "react";
import { CalendarClock } from "lucide-react";
import { formatPickupAt, pickupSlots } from "@/lib/pickup-schedule";
import styles from "./pickup-options.module.css";

export function PickupSchedule({ english, hours, value, onChange }: {
  english: boolean; hours: string; value: string | null; onChange: (at: string | null) => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const timer = window.setInterval(tick, 30_000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  const options = pickupSlots(hours, now);
  if (!options.length && !value) return null;
  const expired = !!value && !options.some(slot => slot.iso === value);
  return <div className={styles.schedule}>
    <label htmlFor="pickup-time">
      <span><CalendarClock aria-hidden="true" size={16} />{english ? "Pickup time in Ibarra" : "Hora de retiro en Ibarra"}</span>
    </label>
    <select id="pickup-time" required value={expired ? "" : value ?? "next"}
      aria-invalid={expired} aria-describedby={expired ? "pickup-expired" : undefined}
      onChange={event => onChange(event.target.value === "next" ? null : event.target.value)}>
      {expired && <option value="" disabled>{formatPickupAt(value, english)}</option>}
      <option value="next">{english ? "As soon as possible" : "Lo antes posible"}</option>
      {options.map(slot => <option key={slot.iso} value={slot.iso}>
        {slot.tomorrow ? (english ? "Tomorrow" : "Mañana") : (english ? "Today" : "Hoy")} · {slot.clock}
      </option>)}
    </select>
    {expired && <small id="pickup-expired" role="alert">
      {english ? "This time is no longer available. Choose another." : "Esta hora ya no está disponible. Elige otra."}
    </small>}
  </div>;
}
