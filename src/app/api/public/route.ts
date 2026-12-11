import { NextResponse } from "next/server";
import { getPublicCatalogData } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getPublicCatalogData();
    return NextResponse.json(data);
  } catch (err) {
    console.error("GET /api/public error:", err);
    return NextResponse.json({ error: "Error cargando sitio público." }, { status: 500 });
  }
}
