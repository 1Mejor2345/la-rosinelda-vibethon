import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const directory = process.argv[2];
const categories = ["performance", "accessibility", "best-practices", "seo"];
console.log("## Lighthouse en producción\n");
console.log("| Visita | Perfil | Rendimiento | Accesibilidad | Buenas prácticas | SEO | LCP (s) | TBT (ms) | CLS | Fecha UTC | URL visitada |");
console.log("|---:|---|---:|---:|---:|---:|---:|---:|---:|---|---|");

const runs = process.argv[3] ? [Number(process.argv[3])] : [1, 2, 3];
for (const run of runs) {
  for (const device of ["mobile", "desktop"]) {
    const file = join(directory, `${device}-${run}.report.json`);
    const report = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : null;
    const score = id => report?.categories?.[id]?.score;
    const metric = id => report?.audits?.[id]?.numericValue;
    const format = (value, divisor, decimals) => Number.isFinite(value) ? (value / divisor).toFixed(decimals) : "—";
    const cells = [
      run, device,
      ...categories.map(id => Number.isFinite(score(id)) ? Math.round(score(id) * 100) : "—"),
      format(metric("largest-contentful-paint"), 1000, 2),
      format(metric("total-blocking-time"), 1, 0),
      format(metric("cumulative-layout-shift"), 1, 3),
      report?.fetchTime ?? "—", report?.finalDisplayedUrl ?? "—",
    ];
    console.log(`| ${cells.join(" | ")} |`);
    if (!report || report.runtimeError) {
      console.error(`${device}-${run}: ${report?.runtimeError?.code ?? "informe ausente"}`);
      process.exitCode = 1;
    }
  }
}
