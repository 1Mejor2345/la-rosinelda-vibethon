import fs from "node:fs";
import path from "node:path";
import { put } from "@vercel/blob";

function loadLocalEnv() {
  for (const filename of [".env.local", ".env"]) {
    const filePath = path.join(process.cwd(), filename);
    if (!fs.existsSync(filePath)) continue;
    const content = fs.readFileSync(filePath, "utf8");
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const idx = line.indexOf("=");
      if (idx <= 0) continue;
      const key = line.slice(0, idx).trim();
      let val = line.slice(idx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) process.env[key] = val;
    }
  }
}

async function main() {
  loadLocalEnv();
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    throw new Error("Falta BLOB_READ_WRITE_TOKEN en .env.local o variables de entorno.");
  }

  const productsDir = path.join(process.cwd(), "public", "images", "products");
  const files = fs.readdirSync(productsDir).filter((f) => f.endsWith(".webp")).sort();
  const mapOut = path.join(process.cwd(), "src", "db", "blob-urls.json");
  const missingOnly = process.argv.includes("--missing");
  const outMap: Record<string, string> = missingOnly && fs.existsSync(mapOut)
    ? JSON.parse(fs.readFileSync(mapOut, "utf8")) : {};

  for (const file of files) {
    if (missingOnly && outMap[file]) continue;
    const fullPath = path.join(productsDir, file);
    const buffer = fs.readFileSync(fullPath);
    const blob = await put(`rosinelda/products/${file}`, buffer, {
      access: "public",
      contentType: "image/webp",
      addRandomSuffix: false,
      allowOverwrite: true,
    });
    outMap[file] = blob.url;
    console.log(`Uploaded ${file} -> ${blob.url}`);
  }

  fs.writeFileSync(mapOut, JSON.stringify(outMap, null, 2) + "\n", "utf8");
  console.log(`Saved ${Object.keys(outMap).length} Vercel Blob URLs to src/db/blob-urls.json`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
