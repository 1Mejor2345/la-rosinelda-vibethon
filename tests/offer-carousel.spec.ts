import { expect, test } from "@playwright/test";

test("recorrer y abrir las promociones con flechas, teclado y tacto", async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#promociones");
  const offers = page.locator("#promociones");
  const slide = offers.locator("article:not([inert])");
  const previous = offers.getByRole("button", { name: "Promoción anterior" });
  const next = offers.getByRole("button", { name: "Siguiente promoción" });
  await expect(slide).toContainText("15% de descuento");
  await previous.click();
  await expect(slide).toContainText("20% de descuento");
  await next.click();
  await expect(slide).toContainText("15% de descuento");
  await next.click();
  await expect(slide).toContainText("10% de descuento");
  await next.press("End");
  await expect(slide).toContainText("20% de descuento");
  await previous.click();
  await expect(slide).toContainText("10% de descuento");

  const surface = offers.locator(".offer-scene");
  const box = await surface.boundingBox();
  if (!box) throw new Error("No se encontró la imagen de la promoción.");
  const cdp = await context.newCDPSession(page);
  const y = box.y + box.height / 2;
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: box.x + 60, y }] });
  for (let delta = 0; delta <= 220; delta += 22) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: box.x + 60 + delta, y }] });
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect(slide).toContainText("15% de descuento");
  await slide.getByRole("button").click();
  await expect(page.getByRole("dialog")).toContainText("Waffle con Helado");
});
