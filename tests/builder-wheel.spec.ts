import { expect, test } from "@playwright/test";

for (const height of [900, 480]) {
  test(`la rueda permite salir del armador en ambos sentidos con ${height}px de alto`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height });
    await page.goto("/#arma-tu-helado");
    const options = page.locator("#arma-tu-helado .studio-step-body");
    await expect(options).toBeInViewport();
    await page.evaluate(() => document.fonts.ready);

    for (const direction of [-1, 1]) {
      await options.evaluate((el, direction) => {
        el.scrollIntoView({ block: "center", behavior: "instant" });
        el.scrollTop = direction < 0 ? 0 : el.scrollHeight;
      }, direction);
      await options.hover();
      const before = await page.evaluate(() => window.scrollY);
      await page.mouse.wheel(0, direction * 140);
      await expect.poll(async () => direction * (await page.evaluate(() => window.scrollY) - before))
        .toBeGreaterThan(20);
    }
  });
}
