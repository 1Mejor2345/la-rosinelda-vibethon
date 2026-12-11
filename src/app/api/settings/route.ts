import { NextResponse } from "next/server";
import { ensureDb } from "@/db/client";
import { requireAdmin } from "@/lib/auth";
import { nowIso } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = await ensureDb();
    const res = await db.execute("SELECT key, value FROM settings");
    const map: Record<string, string> = {};
    for (const r of res.rows) {
      map[String(r.key)] = String(r.value);
    }
    return NextResponse.json({
      settings: {
        ivaRateBps: Number(map.iva_rate_bps ?? 1500),
        storeName: map.store_name ?? "La Rosinelda",
        storeTagline: map.store_tagline ?? "Heladería · Frutería · Cafetería · Desde 1988",
        storeRuc: map.store_ruc ?? "1091748800001",
        storeAddress: map.store_address ?? "Calle Bartolomé García 3-45 y Av. Teodoro Gómez de la Torre, Ibarra, Imbabura",
        storePhone: map.store_phone ?? "",
        storeHours: map.store_hours ?? "Lunes a Domingo · 09:30 – 19:30",
      },
    });
  } catch (err) {
    console.error("GET /api/settings error:", err);
    return NextResponse.json({ error: "Error leyendo configuración." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;

  try {
    const body = (await req.json()) as {
      ivaRatePercent?: number;
      storeAddress?: string;
      storePhone?: string;
      storeHours?: string;
      storeTagline?: string;
    };
    const db = await ensureDb();
    const now = nowIso();
    const updates: Array<[string, string]> = [];

    if (body.ivaRatePercent !== undefined) {
      const pct = Number(body.ivaRatePercent);
      if (!Number.isFinite(pct) || pct < 0 || pct > 30) {
        return NextResponse.json(
          { error: "El IVA debe estar entre 0 % y 30 %." },
          { status: 400 }
        );
      }
      updates.push(["iva_rate_bps", String(Math.round(pct * 100))]);
    }
    if (body.storeAddress !== undefined) updates.push(["store_address", body.storeAddress.trim()]);
    if (body.storePhone !== undefined) updates.push(["store_phone", body.storePhone.trim()]);
    if (body.storeHours !== undefined) updates.push(["store_hours", body.storeHours.trim()]);
    if (body.storeTagline !== undefined) updates.push(["store_tagline", body.storeTagline.trim()]);

    for (const [k, v] of updates) {
      await db.execute({
        sql: `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
              ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
        args: [k, v, now],
      });
    }

    return await GET();
  } catch (err) {
    console.error("PATCH /api/settings error:", err);
    return NextResponse.json({ error: "No se pudo actualizar la configuración." }, { status: 500 });
  }
}
