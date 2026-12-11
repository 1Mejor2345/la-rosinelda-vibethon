import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No se envió ninguna imagen." }, { status: 400 });
    }
    if (!file.type.startsWith("image/")) {
      return NextResponse.json({ error: "El archivo debe ser una imagen válida." }, { status: 400 });
    }
    if (file.size > 4.5 * 1024 * 1024) {
      return NextResponse.json({ error: "La imagen supera el límite de 4.5 MB." }, { status: 400 });
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const blob = await put(`rosinelda/uploads/${Date.now()}-${safeName}`, file, {
        access: "public",
      });
      return NextResponse.json({ url: blob.url, storage: "vercel-blob" });
    }

    if (process.env.VERCEL) {
      return NextResponse.json(
        { error: "Falta configurar BLOB_READ_WRITE_TOKEN en Vercel." },
        { status: 500 }
      );
    }

    const uploadsDir = path.join(process.cwd(), "public", "images", "uploads");
    fs.mkdirSync(uploadsDir, { recursive: true });
    const filename = `${Date.now()}-${safeName}`;
    const bytes = Buffer.from(await file.arrayBuffer());
    fs.writeFileSync(path.join(uploadsDir, filename), bytes);
    return NextResponse.json({ url: `/images/uploads/${filename}`, storage: "local" });
  } catch (err) {
    console.error("POST /api/upload error:", err);
    return NextResponse.json({ error: "Error subiendo imagen." }, { status: 500 });
  }
}
