import { expect, test } from "@playwright/test";

test("el enlace directo y el cambio de idioma conservan la promoción visible con movimiento", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 1520, height: 729 });
  await page.goto("/#promociones");
  const section = page.locator("#promociones");
  const expectAligned = async () => {
    await expect.poll(() => section.evaluate(el =>
      Math.abs(el.getBoundingClientRect().top - parseFloat(getComputedStyle(el).scrollMarginTop)),
    )).toBeLessThan(1);
    await expect(page.locator('#parlor-main-nav [href="#promociones"]')).toHaveAttribute("aria-current", "location");
  };
  await expectAligned();
  await section.locator(".offer-prev").click();
  await expect(section.locator(".offer-position")).toHaveText("3 / 3");
  await page.locator(".nav-language").click();
  await expect(page).toHaveURL(/\/en\?oferta=\d+#promociones$/);
  await expectAligned();
  await expect(section.locator("article:not([inert])")).toContainText("Double Scoop Cone");
});

test("Promociones se alinea con el armador y queda libre de las barras y del chat", async ({ page }) => {
  await page.goto("/");
  const nav = page.locator("#parlor-main-nav");
  const offers = nav.locator('[href="#promociones"]');
  await expect(page.locator(".offer-counter")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [[1520, 729], [1440, 900], [911, 512], [768, 1024], [620, 590], [640, 360], [390, 844], [320, 568]]) {
    await page.setViewportSize({ width, height });
    await nav.locator('[href="#arma-tu-helado"]').click();
    const studioTop = await page.locator("#arma-tu-helado").evaluate(el => el.getBoundingClientRect().top);
    await offers.click();
    await expect(offers).toHaveAttribute("aria-current", "location");
    await page.locator(".offer-prev").click();
    const layout = await page.evaluate(() => {
      const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
      const header = rect(".parlor-header").bottom;
      const dock = document.querySelector("#parlor-main-nav")!;
      const bottom = getComputedStyle(dock).position === "fixed" ? dock.getBoundingClientRect().top : innerHeight;
      const chat = rect(".help-launcher");
      const cta = rect(".offer-slide:not([inert]) button");
      return {
        top: rect("#promociones").top,
        header,
        title: rect("#promos-title").top,
        space: bottom - rect(".offer-counter").bottom,
        overlap: cta.right > chat.left && cta.bottom > chat.top && cta.top < chat.bottom,
      };
    });
    expect(Math.abs(layout.top - studioTop), `${width}×${height}`).toBeLessThanOrEqual(1);
    expect(layout.top).toBeLessThanOrEqual(layout.header + 1);
    expect(layout.title).toBeGreaterThan(layout.header);
    expect(layout.space).toBeGreaterThanOrEqual(-1);
    expect(layout.overlap).toBe(false);
  }
});

test("recorrer y abrir las promociones con flechas, teclado y tacto", async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#promociones");
  const offers = page.locator("#promociones");
  const slide = offers.locator("article:not([inert])");
  const previous = offers.getByRole("button", { name: "Promoción anterior" });
  const next = offers.getByRole("button", { name: "Siguiente promoción" });
  await expect(slide).toContainText("15% de descuento");
  await expect(offers.locator(".offer-seal")).toHaveText("−15%");
  await expect(slide.locator(".offer-prices del")).toHaveText("Antes $5.52");
  await expect(slide.locator(".offer-prices strong")).toHaveText("Ahora $4.69");
  await expect(slide.locator(".offer-saving")).toHaveText("Ahorras $0.83");
  await previous.click();
  await expect(slide).toContainText("20% de descuento");
  await expect(offers.locator(".offer-seal")).toHaveText("−20%");
  await expect(slide.locator(".offer-saving")).toHaveText("Ahorras $0.63");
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
  const trigger = slide.getByRole("button");
  const position = await page.evaluate(() => window.scrollY);
  await trigger.click();
  await expect(page.getByRole("dialog")).toContainText("Waffle con Helado");
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  expect(await page.evaluate(() => window.scrollY)).toBe(position);
});
