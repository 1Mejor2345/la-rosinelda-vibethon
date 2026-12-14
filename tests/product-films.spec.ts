import { expect, test } from "@playwright/test";
import { isMenuProduct } from "../src/lib/menu-products";

test("el cono doble muestra ambas bolas y la acción de pedido al abrir la ficha", async ({ page }) => {
  await page.goto("/carta#conos");
  await page.getByRole("button", { name: "Elegir sabor Cono Artesanal Doble" }).click();
  const dialog = page.getByRole("dialog", { name: "Cono Artesanal Doble" });
  for (const [width, height] of [[1024, 640], [320, 568], [668, 375]]) {
    await page.setViewportSize({ width, height });
    await expect(dialog.getByLabel("Primera bola")).toBeInViewport({ ratio: 1 });
    await expect(dialog.getByLabel("Segunda bola")).toBeInViewport({ ratio: 1 });
    await expect(dialog.getByRole("button", { name: "Añadir al pedido" })).toBeInViewport({ ratio: 1 });
  }
});

test("la carta completa abre el video en bucle y permite recorrer dos fotos del producto", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const requests: string[] = [];
  page.on("request", request => { if (request.url().includes(".mp4")) requests.push(request.url()); });
  // Exercise the same backup used in the venue if its Blob connection fails.
  await page.route("https://*.public.blob.vercel-storage.com/**/*.mp4", route => route.abort());
  await page.goto("/carta");
  await expect(page.locator("video")).toHaveCount(0);
  expect(requests).toEqual([]);
  const opener = page.getByRole("button", { name: "Copa Tropical", exact: true });
  await opener.click();
  const modal = page.getByRole("dialog", { name: "Copa Tropical" });
  const clip = modal.locator("video");
  await expect.poll(() => requests.some(url => url.endsWith("/escenas/productos/copa-tropical.mp4"))).toBe(true);
  await expect.poll(() => clip.evaluate((v: HTMLVideoElement) => !v.paused && v.currentTime > 0 && v.loop && v.muted && v.playsInline && !v.controls)).toBe(true);
  await expect(modal.getByRole("button", { name: "Vista anterior" })).toHaveCount(0);
  await modal.getByRole("button", { name: "Pausar video" }).click();
  await expect.poll(() => clip.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
  await modal.getByRole("button", { name: "Vista siguiente" }).click();
  await expect(clip).toHaveCount(0);
  await expect(modal.locator("figcaption")).toHaveText("Foto · 2/3");
  await page.keyboard.press("ArrowRight");
  await expect(modal.locator("figcaption")).toHaveText("Foto · 3/3");
  await expect(modal.getByRole("img")).toHaveAttribute("src", /copa-tropical-detalle/);
  await expect(modal.getByRole("button", { name: "Vista siguiente" })).toHaveCount(0);
  await page.keyboard.press("ArrowLeft");
  await expect(modal.locator("figcaption")).toHaveText("Foto · 2/3");
  await page.keyboard.press("Escape");
  await expect(modal).toHaveCount(0);
  await expect(opener).toBeFocused();
  await page.getByRole("button", { name: "Affogato de la Casa", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("img")).toBeVisible();
  await expect(page.getByRole("dialog").locator("video")).toHaveCount(0);
});

test("una ficha compartida cambia a fotos si fallan tanto el video remoto como el local", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const requests: string[] = [];
  await page.route("**/*.mp4", route => {
    requests.push(route.request().url());
    return route.abort();
  });
  await page.goto("/carta?producto=copa-tropical");
  const modal = page.getByRole("dialog", { name: "Copa Tropical" });
  await expect(modal.getByRole("img")).toBeVisible();
  await expect(modal.locator("video")).toHaveCount(0);
  expect(requests.some(url => url.startsWith("https://"))).toBe(true);
  expect(requests.some(url => url.endsWith("/escenas/productos/copa-tropical.mp4"))).toBe(true);
  await expect(modal.locator("figcaption")).toHaveText("Foto · 1/2");
  await modal.getByRole("button", { name: "Vista siguiente" }).click();
  await expect(modal.locator("figcaption")).toHaveText("Foto · 2/2");
});

test("las tarjetas abren su galería en inglés y respetan la preferencia de movimiento", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto("/en");
  const opener = page.locator("#menu-products .product-tile").first();
  await opener.click();
  const modal = page.getByRole("dialog");
  const video = modal.locator("video");
  await expect(video).toBeVisible();
  expect(await video.evaluate((v: HTMLVideoElement) => !v.autoplay && v.paused && !v.controls)).toBe(true);
  await expect(modal.getByRole("button", { name: "Play video" })).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(modal.getByRole("img")).toBeVisible();
  await expect(video).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(modal).toHaveCount(0);
  await expect(opener).toBeFocused();
});

test("Todo prioriza los videos sin cambiar el orden de las categorías", async ({ page, request }) => {
  const response = await request.get("/api/public");
  const catalog: { products: { slug: string; name: string; category: string; videoUrl: string | null }[] } = await response.json();
  const videos = new Set(catalog.products.filter(p => p.videoUrl).map(p => p.name));
  await page.goto("/");
  await page.locator("#catalogo").scrollIntoViewIfNeeded();
  const titles = page.locator(".product-tile strong");
  const next = page.getByRole("button", { name: "Productos siguientes" });
  await expect(next).toBeVisible();
  async function visibleSequence() {
    const names = await titles.allTextContents();
    while (await next.count() && await next.getAttribute("aria-disabled") !== "true") {
      const first = await titles.first().textContent();
      await next.click();
      await expect(titles.first()).not.toHaveText(first!);
      names.push(...await titles.allTextContents());
    }
    return names;
  }
  const all = await visibleSequence();
  expect([...all].sort()).toEqual(catalog.products.filter(isMenuProduct).map(p => p.name).sort());
  expect(all.slice(0, videos.size).every(name => videos.has(name))).toBe(true);
  await page.locator(".menu-filters").getByRole("button", { name: "Bebidas" }).click();
  expect(await visibleSequence()).toEqual(catalog.products.filter(p => p.category === "bebidas").map(p => p.name));
});
