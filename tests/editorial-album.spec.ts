import { expect, test } from "@playwright/test";

test("el tema del álbum cabe en una pantalla estrecha con carrito e idioma", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/galeria");
  const theme = page.getByRole("banner").getByRole("button", { name: /Cambiar a modo/ });
  await expect(theme).toBeInViewport({ ratio: 1 });
});

test("el álbum abre las portadas completas y devuelve el foco a la pieza de entrada", async ({ page }) => {
  await page.goto("/galeria?pieza=cover-portada-1-06");
  const viewer = page.getByRole("dialog");
  await expect(viewer.getByRole("img")).toHaveJSProperty("naturalHeight", 1440);
  const title = await viewer.getByRole("heading").textContent();
  await page.keyboard.press("ArrowRight");
  await expect(viewer.getByRole("heading")).not.toHaveText(title!);
  await page.keyboard.press("ArrowLeft");
  await expect(viewer.getByRole("heading")).toHaveText(title!);
  await page.keyboard.press("Escape");
  await expect(viewer).toHaveCount(0);
  await expect(page.locator("#cover-portada-1-06")).toBeFocused();
  await expect(page).not.toHaveURL(/pieza=/);
  for (const [group, count] of [["portadas", 21], ["fotografias", 24], ["videos", 22]] as const) {
    const section = page.locator("#" + group);
    await section.locator("summary").click();
    await expect(section.getByRole("button")).toHaveCount(count);
  }
});

test("el montaje vertical espera a que abras el visor y reproduce su respaldo en el formato original", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", request => { if (request.url().includes(".mp4")) requests.push(request.url()); });
  await page.route("https://**/*.mp4", route => route.abort());
  await page.goto("/en/gallery#videos");
  const portrait = page.locator("#film-coleccion-vertical");
  await expect(portrait).toBeVisible();
  expect(requests).toEqual([]);
  await portrait.click();
  const video = page.getByRole("dialog").locator("video");
  await expect(video).toHaveJSProperty("videoHeight", 960);
  await expect(video).toHaveJSProperty("videoWidth", 540);
  await expect(video).toHaveJSProperty("controls", true);
  await expect.poll(() => video.evaluate(el => (el as HTMLVideoElement).currentTime)).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Close viewer" }).click();
  await expect(video).toHaveCount(0);
  await expect(portrait).toBeFocused();
});

test("cada encuadre ocupa su espacio en el mosaico y el visor", async ({ page }) => {
  await page.route("**/*.mp4", route => route.abort());
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 800 });
    await page.goto("/galeria#videos");
    const feature = page.locator("#videos button:visible").first();
    const portrait = page.locator("#film-coleccion-vertical");
    for (const [card, ratio] of [[feature, 16 / 9], [portrait, 9 / 16]] as const) {
      const image = card.locator("img");
      await image.scrollIntoViewIfNeeded();
      await image.evaluate(el => (el as HTMLImageElement).decode());
      for (const element of [image, image.locator("..")]) {
        const box = await element.boundingBox();
        expect(box!.width / box!.height).toBeCloseTo(ratio, 2);
      }
    }
    const cover = page.locator("#cover-portada-1-01");
    await cover.click();
    const enlarged = page.getByRole("dialog").getByRole("img");
    const screen = await enlarged.locator("..").boundingBox();
    expect(screen!.width / screen!.height).toBeCloseTo(4 / 5, 2);
    await page.keyboard.press("Escape");
  }
});
