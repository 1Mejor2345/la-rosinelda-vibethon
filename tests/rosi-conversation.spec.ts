import { expect, test } from "@playwright/test";

test("Rosi abre el panel completo y conserva la conversación al ver fotos y videos", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.route("https://*.public.blob.vercel-storage.com/**/*.mp4", route => route.abort());
  await page.goto("/carta");
  const launcher = page.getByRole("button", { name: "Chat con Rosi" });
  await launcher.click();
  const chat = page.getByRole("dialog", { name: "Rosi", exact: true });
  const log = chat.getByRole("log");
  const input = chat.getByRole("textbox");
  await expect(chat.getByRole("toolbar").getByRole("button", { name: /menos de/ })).toHaveCount(1);
  await expect(log.getByRole("button")).toHaveCount(0);
  expect((await chat.boundingBox())!.height).toBeGreaterThan(675);
  await input.fill("Foto de la Copa Rosinelda");
  await input.press("Enter");
  await log.getByRole("button", { name: /Foto de Copa Rosinelda/i }).click();
  await expect(log.getByRole("img", { name: /Copa Rosinelda/ })).toBeVisible();
  await expect(chat.locator("video")).toHaveCount(0);

  await input.fill("¿Y un video?");
  await input.press("Enter");
  const clip = log.getByRole("button", { name: /Video de Copa Rosinelda/i });
  await expect(clip).toHaveCount(2);
  await clip.last().click();
  const video = log.locator("video");
  await expect(video).toHaveAttribute("src", "/escenas/productos/copa-rosinelda.mp4");
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.muted && v.controls && v.currentTime > 0)).toBe(true);
  await expect(video).toBeInViewport({ ratio: 0.98 });
  expect(await chat.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);
  await chat.getByRole("button", { name: "Cerrar ayuda" }).click();
  await launcher.click();
  await expect(log.locator("video")).toHaveCount(0);
  await expect(log).toContainText("¿Y un video?");
  await page.setViewportSize({ width: 320, height: 340 });
  await expect(input).toBeInViewport({ ratio: 1 });
  await expect(chat.getByRole("button", { name: "Dejar consulta" })).toBeInViewport({ ratio: 1 });
});

test("el chat de escritorio ofrece acciones de seguimiento y abre la guía local", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/en");
  await page.getByRole("button", { name: "Chat with Rosi" }).click();
  const chat = page.getByRole("dialog", { name: "Rosi", exact: true });
  const log = chat.getByRole("log");
  await chat.getByRole("toolbar").getByRole("button", { name: "Opening hours" }).click();
  expect((await chat.boundingBox())!.width).toBeGreaterThan(560);
  await log.getByRole("button", { name: "Get directions" }).click();
  await expect(log.getByRole("link", { name: "Get directions" })).toHaveAttribute("href", /^https:\/\/www\.google\.com\/maps\//);
  await chat.getByRole("textbox").fill("Help me");
  await chat.getByRole("textbox").press("Enter");
  await log.getByRole("button", { name: "Start tour" }).click();
  await expect(chat).toBeHidden();
  await expect(page.locator('.rosi-tour-dialog[data-area="public"]')).toBeVisible();
});
