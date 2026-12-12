import { expect, test } from "@playwright/test";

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
