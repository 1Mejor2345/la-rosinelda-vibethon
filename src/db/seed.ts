import fs from "node:fs";
import path from "node:path";
import { seedDatabase } from "./seed-core";
import { ensureDb } from "./client";
import { seedGalleryPhotos, seedProductVideos } from "./product-videos";
import { seedPickupMenu } from "./pickup-menu";
import { migrateConeRecipes } from "./cone-recipes";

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
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

async function main() {
  loadLocalEnv();
  if (process.argv.includes("--cone-flavors")) {
    const [updated] = await migrateConeRecipes(await ensureDb());
    console.log("Recetas base de conos actualizadas:", updated.rowsAffected);
    return;
  }
  if (process.argv.includes("--pickup-menu")) {
    await seedPickupMenu(await ensureDb());
    console.log("Catálogo para recoger actualizado.");
    return;
  }
  if (process.argv.includes("--sundae-options")) {
    await seedPickupMenu(await ensureDb(), "sundae-options");
    console.log("Opciones del armador actualizadas.");
    return;
  }
  if (process.argv.includes("--gallery-photos")) {
    const results = await seedGalleryPhotos(await ensureDb());
    console.log("Fotos adicionales vinculadas:", results.reduce((sum, result) => sum + result.rowsAffected, 0));
    return;
  }
  if (process.argv.includes("--product-videos")) {
    const results = await seedProductVideos(await ensureDb());
    console.log("Videos vinculados:", results.reduce((sum, result) => sum + result.rowsAffected, 0));
    return;
  }
  const res = await seedDatabase();
  console.log("Seed de La Rosinelda completado:", res);
}

main().catch((err) => {
  console.error("Error ejecutando seed:", err);
  process.exit(1);
});
