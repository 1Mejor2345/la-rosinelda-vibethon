import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { test } from "@playwright/test";

test("venta, factura, inventario, permisos y promociones contra la base de pruebas", async ({ baseURL }) => {
  const run = promisify(execFile);
  const result = await run(process.execPath, ["--import", "tsx", "scripts/verify-all.ts"], {
    env: { ...process.env, VERIFY_URL: baseURL },
  });
  console.log(result.stdout);
});
