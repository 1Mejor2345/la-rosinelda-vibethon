import type { Transaction } from "@libsql/client";

const ibarraOffset = 5 * 60 * 60_000;
const dayMs = 24 * 60 * 60_000;
const intervalMinutes = 15;

// store_hours is editable prose. Only offer timed pickup for a recognised daily
// range. Keep the existing next-available option for irregular opening hours.
function dailyRange(hours: string) {
  const match = /^(?:(?:lunes\s*(?:a|[-–—])\s*domingo|todos los días|diario)\s*[·,:]?\s*)?([01]?\d|2[0-3]):([0-5]\d)\s*(?:a|[-–—])\s*([01]?\d|2[0-3]):([0-5]\d)$/i.exec(hours.trim());
  if (!match) return null;
  const open = Number(match[1]) * 60 + Number(match[2]);
  const close = Number(match[3]) * 60 + Number(match[4]);
  return open < close ? { open, close } : null;
}

/** Build the same UTC instants in Ibarra regardless of the customer's timezone. */
export function pickupSlots(hours: string, now: number) {
  const range = dailyRange(hours);
  if (!range) return [];
  const today = Math.floor((now - ibarraOffset) / dayMs) * dayMs + ibarraOffset;
  const earliest = now + intervalMinutes * 60_000;
  const slots: { iso: string; tomorrow: boolean; clock: string }[] = [];
  for (const day of [today, today + dayMs]) {
    for (let minute = range.open; minute < range.close; minute += intervalMinutes) {
      const at = day + minute * 60_000;
      if (at < earliest) continue;
      const clock = String(Math.floor(minute / 60)).padStart(2, "0") + ":" + String(minute % 60).padStart(2, "0");
      slots.push({ iso: new Date(at).toISOString(), tomorrow: day !== today, clock });
    }
  }
  return slots;
}

// Call inside the checkout transaction, after recovering any previously completed request.
export async function validPickupAt(db: Pick<Transaction, "execute">, at: unknown) {
  if (at == null) return true;
  if (typeof at !== "string" || at.length !== 24) return false;
  const { rows } = await db.execute("SELECT value FROM settings WHERE key = 'store_hours'");
  const hours = String(rows[0]?.value || "Lunes a Domingo · 09:30 – 19:30");
  return pickupSlots(hours, Date.now()).some(slot => slot.iso === at);
}

export function formatPickupAt(iso: string, english = false) {
  return new Intl.DateTimeFormat(english ? "en-GB" : "es-EC", {
    timeZone: "America/Guayaquil", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).format(new Date(iso));
}
