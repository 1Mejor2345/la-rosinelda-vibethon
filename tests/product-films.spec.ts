import { expect, test } from "@playwright/test";

test("los clips oficiales se piden al abrir uno y hay respaldo local", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const requests: string[] = [];
  page.on("request", request => {
    if (request.url().includes(".mp4")) requests.push(request.url());
  });
  // Force the real browser to take the offline copy, independent of the Blob connection in CI.
  await page.route("https://*.public.blob.vercel-storage.com/**/*.mp4", route => route.abort());
  await page.goto("/carta");
  await expect(page.locator("video")).toHaveCount(0);
  expect(requests).toEqual([]);
  const sundae = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "Copa Rosinelda", exact: true }) });
  const waffle = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: /waffle/i }) });
  const affogato = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: /affogato/i }) });
  await expect(affogato.locator("summary")).toHaveCount(0);
  await sundae.locator("summary").click();
  const local = "/escenas/productos/copa-rosinelda.mp4";
  await expect.poll(() => requests.some(url => url.endsWith(local))).toBe(true);
  await expect(sundae.locator("video")).toHaveAttribute("controls", "");
  await waffle.locator("summary").click();
  await expect(sundae.locator("details")).not.toHaveAttribute("open");
  await expect(sundae.locator("video")).toHaveCount(0);
  await expect(waffle.locator("video")).toBeVisible();
});

test("la ficha de producto en inglés conserva la foto hasta solicitar el video", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto("/en");
  await page.locator("#promociones .promo-product").first().click();
  const dish = page.getByRole("dialog");
  await expect(dish.getByRole("img")).toBeVisible();
  await expect(dish.locator("video")).toHaveCount(0);
  const toggle = dish.locator("summary");
  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect(dish.locator("video")).toBeVisible();
  await expect(dish.getByRole("img")).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(dish).toBeHidden();
  await expect(page.locator(".dish-dialog video")).toHaveCount(0);
});
