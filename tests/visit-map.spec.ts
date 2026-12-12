import { expect, test } from "@playwright/test";

test("el mapa carga cartografía propia al abrirlo y permite explorar y regresar al local", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const requests: string[] = [];
  page.on("request", request => requests.push(request.url()));
  await page.goto("/#contacto");
  const visit = page.locator("#contacto");
  const explore = visit.getByRole("button", { name: "Explorar mapa" });
  await expect(explore).toBeVisible();
  expect(requests.filter(url => url.includes("/cartografia/"))).toHaveLength(0);
  await explore.click();
  const map = visit.getByRole("region", { name: "Mapa interactivo" });
  const shop = map.locator(".atlas-shop");
  await expect(map).toBeFocused();
  await expect(visit.getByRole("button", { name: "Local", exact: true })).toHaveAttribute("aria-pressed", "true");
  const pin = await shop.boundingBox();
  await map.press("ArrowLeft");
  await expect.poll(async () => Math.abs((await shop.boundingBox())!.x - pin!.x)).toBeGreaterThan(20);
  await map.press("Home");
  await expect.poll(async () => Math.abs((await shop.boundingBox())!.x - pin!.x)).toBeLessThan(3);
  await visit.getByRole("button", { name: "Acercar" }).click();
  await expect(visit.getByRole("button", { name: "Acercar" })).toBeDisabled();
  await visit.getByRole("button", { name: "Alejar" }).click();
  await expect(visit.getByRole("button", { name: "Acercar" })).toBeEnabled();
  for (const name of ["Ibarra", "Imbabura", "Ecuador"]) {
    const button = visit.getByRole("button", { name, exact: true });
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");
  }
  await expect(map.locator(".atlas-country-name span").filter({ hasText: "Ecuador" })).toBeVisible();
  await expect(map.locator(".atlas-shop-name")).toHaveText("Ibarra");
  await visit.getByRole("button", { name: "Volver al local" }).click();
  await expect(visit.getByRole("button", { name: "Local", exact: true })).toHaveAttribute("aria-pressed", "true");
  await shop.click();
  await expect(map.getByRole("link", { name: "Fotos e indicaciones" })).toHaveAttribute("href", /maps\.app\.goo\.gl/);
  await map.press("Escape");
  await expect(explore).toBeFocused();
  expect(new Set(requests.filter(url => url.endsWith(".geojson")).map(url => new URL(url).origin))).toEqual(new Set([new URL(page.url()).origin]));
  expect(requests.filter(url => /^https:\/\/[^/]*(googleapis\.com|tile\.openstreetmap\.org|geoboundaries\.org)/.test(url))).toHaveLength(0);
});

test("el plano, la ficha y el reintento siguen disponibles si falla una capa", async ({ page }) => {
  await page.goto("/en#contacto");
  await page.route("**/cartografia/ibarra.geojson", route => route.abort(), { times: 1 });
  const visit = page.locator("#contacto");
  await visit.getByRole("button", { name: "Explore map" }).click();
  await expect(visit.getByRole("status")).toHaveText("The interactive map could not load.");
  await expect(visit.locator(".visit-map-preview")).toBeVisible();
  await expect(visit.getByRole("link", { name: "View on Google Maps" })).toHaveAttribute("href", /maps\.app\.goo\.gl/);
  await visit.getByRole("button", { name: "Try again" }).click();
  await expect(visit.getByRole("button", { name: "Shop", exact: true })).toHaveAttribute("aria-pressed", "true");
});

test("la rueda desplaza la página en el plano y cambia el zoom en el mapa abierto", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/#contacto");
  const visit = page.locator("#contacto");
  const preview = visit.locator(".visit-map-preview");
  async function scrollOverPreview() {
    await preview.hover();
    const before = await page.evaluate(() => scrollY);
    await page.mouse.wheel(0, -140);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(before - 20);
  }
  await scrollOverPreview();
  await visit.getByRole("button", { name: "Explorar mapa" }).click();
  const zoomIn = visit.getByRole("button", { name: "Acercar" });
  await expect(zoomIn).toBeEnabled();
  await visit.getByRole("region", { name: "Mapa interactivo" }).hover();
  const scrollAtMap = await page.evaluate(() => scrollY);
  await page.mouse.wheel(0, -140);
  await expect(zoomIn).toBeDisabled();
  await page.mouse.wheel(0, 140);
  await expect(zoomIn).toBeEnabled();
  expect(await page.evaluate(() => scrollY)).toBe(scrollAtMap);
  await visit.getByRole("button", { name: "Cerrar mapa" }).click();
  await scrollOverPreview();
});
