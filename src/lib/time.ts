export function nowIso(): string {
  return new Date().toISOString();
}

/**
 * Devuelve el inicio y fin del día actual en Ecuador (UTC-5) en formato ISO UTC
 * para que las consultas de "Ventas del día" en Vercel (UTC) coincidan con Ibarra.
 */
export function getEcuadorTodayBoundsIso(): { startIso: string; endIso: string; dateLabel: string } {
  const offsetMs = 5 * 60 * 60 * 1000;
  const nowEc = new Date(Date.now() - offsetMs);
  const y = nowEc.getUTCFullYear();
  const m = String(nowEc.getUTCMonth() + 1).padStart(2, "0");
  const d = String(nowEc.getUTCDate()).padStart(2, "0");
  const startUtc = new Date(Date.UTC(y, nowEc.getUTCMonth(), nowEc.getUTCDate(), 5, 0, 0, 0));
  const endUtc = new Date(startUtc.getTime() + 24 * 60 * 60 * 1000);
  return {
    startIso: startUtc.toISOString(),
    endIso: endUtc.toISOString(),
    dateLabel: `${y}-${m}-${d}`,
  };
}

export function getEcuadorHourFromIso(iso: string): number {
  const dt = new Date(iso);
  const ec = new Date(dt.getTime() - 5 * 60 * 60 * 1000);
  return ec.getUTCHours();
}

export function buildHourlySeries(
  hourlyMap: Map<number, number>
): Array<{ hour: number; label: string; totalCents: number }> {
  const active = Array.from(hourlyMap.entries())
    .filter(([, total]) => total > 0)
    .map(([hr]) => hr);

  let startHour = 10;
  if (active.length > 0) {
    const minActive = Math.min(...active);
    const maxActive = Math.max(...active);
    if (minActive < 10 || maxActive > 21) {
      startHour = Math.max(0, Math.min(12, minActive));
      if (maxActive > startHour + 11) {
        startHour = Math.max(0, maxActive - 11);
      }
    }
  }

  return Array.from({ length: 12 }, (_, idx) => {
    const hour = startHour + idx;
    return {
      hour,
      label: `${String(hour).padStart(2, "0")}h`,
      totalCents: hourlyMap.get(hour) || 0,
    };
  });
}

export function formatEcuadorDateTime(iso: string): string {
  const dt = new Date(iso);
  return new Intl.DateTimeFormat("es-EC", {
    timeZone: "America/Guayaquil",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(dt);
}
