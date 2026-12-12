import { expect, test } from "@playwright/test";

for (const [width, height, home, menu, helpLabel] of [
  [320, 568, "/", "/carta", "Ayuda de Rosi"],
  [390, 844, "/en", "/en/menu", "Help from Rosi"],
] as const) {
  test(`la ayuda comparte la barra y la carta completa abre desde ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto(home);

    const dock = page.locator("#parlor-main-nav");
    const help = dock.getByRole("button", { name: helpLabel });
    await expect(help).toBeVisible();
    await expect.poll(async () => {
      const bar = await dock.boundingBox();
      const button = await help.boundingBox();
      return !!bar && !!button && button.y >= bar.y && button.y + button.height <= bar.y + bar.height + 1;
    }).toBe(true);

    await dock.locator('a[href="#catalogo"]').click();
    const catalog = page.locator("#catalogo");
    const filter = catalog.getByRole("button", { name: "Toppings", exact: true });
    await filter.click();
    await expect(filter).toHaveAttribute("aria-pressed", "true");
    await help.click();
    await expect(page.getByRole("dialog", { name: "Rosi", exact: true })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(help).toBeFocused();

    await catalog.getByRole("link", { name: home === "/" ? "Carta completa" : "Full menu" }).click();
    await expect(page).toHaveURL(new RegExp(menu + "$"));
    await expect(page.getByRole("listitem").first()).toBeVisible();
  });
}

test("las flechas de la carta conservan el foco al cambiar de página con el teclado", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/en#catalogo");
  const catalog = page.locator("#catalogo");
  const first = catalog.locator(".product-tile").first();
  const previous = catalog.getByRole("button", { name: "Previous products" });
  const next = catalog.getByRole("button", { name: "Next products" });
  await expect(previous).toHaveAttribute("aria-disabled", "true");
  await first.focus();
  const name = await first.locator("strong").innerText();
  await page.keyboard.press("ArrowRight");
  await expect(first.locator("strong")).not.toHaveText(name);
  await expect(first).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(first.locator("strong")).toHaveText(name);
  await next.focus();
  await page.keyboard.press("Enter");
  await expect(next).toBeFocused();
  await expect(previous).toHaveAttribute("aria-disabled", "false");
  await catalog.getByRole("button", { name: "Toppings", exact: true }).click();
  await expect(catalog.locator("[aria-live]")).toContainText(/^1–/);
});

test("el primer clic avanza aunque el navegador aún deba notificar un cambio de tamaño", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/#catalogo", { waitUntil: "domcontentloaded" });
  const catalog = page.locator("#catalogo");
  const next = catalog.getByRole("button", { name: "Productos siguientes" });
  const range = catalog.locator("[aria-live]");
  await next.click();
  await expect(range).not.toHaveText(/^1[– ]/);
  await catalog.getByRole("button", { name: "Productos anteriores" }).click();
  await expect(range).toHaveText(/^1–/);
  // Resize and click in one browser event, before ResizeObserver can update React.
  const newPageStart = await next.evaluate((button: HTMLButtonElement) => {
    const list = document.getElementById("menu-products")!;
    const columns = getComputedStyle(list).gridTemplateColumns.split(" ").length;
    const rows = getComputedStyle(list).gridTemplateRows.split(" ").length;
    list.style.gridTemplateColumns = "repeat(2, minmax(0, 1fr))";
    if (columns !== 4) throw new Error("Este caso requiere una carta de cuatro columnas");
    button.click();
    return 2 * rows + 1;
  });
  await expect(range).toHaveText(new RegExp(`^${newPageStart}–`));
});

test.describe("gestos táctiles en La carta", () => {
  test.use({ hasTouch: true });
  test("el enlace espera a que la carta transmitida sea visible a 320px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto("/");
    const catalog = page.locator("#catalogo");
    const category = catalog.getByRole("button", { name: "Toppings", exact: true });
    await category.click();
    await expect(category).toHaveAttribute("aria-pressed", "true");
    // After hydration, simulate the hidden boundary without moving React's DOM nodes.
    const boundary = page.locator("main");
    await boundary.evaluate((element: HTMLElement) => { element.hidden = true; });
    await expect(catalog).toBeHidden();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.locator('#parlor-main-nav a[href="#catalogo"]').press("Enter");
    await expect(page).toHaveURL(/#catalogo$/);
    await boundary.evaluate((element: HTMLElement) => { element.hidden = false; });
    await expect.poll(() => catalog.evaluate(section =>
      Math.abs(section.getBoundingClientRect().top - parseFloat(getComputedStyle(section).scrollMarginTop)),
    )).toBeLessThan(2);
  });

  for (const width of [320, 390]) {
    test(`las flechas laterales, el deslizamiento y el toque funcionan a ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: width === 320 ? 568 : 844 });
      await page.goto("/");
      await page.locator('#parlor-main-nav a[href="#catalogo"]').press("Enter");
      const catalog = page.locator("#catalogo");
      const list = catalog.locator("#menu-products");
      const first = list.getByRole("button").first();
      const previous = catalog.getByRole("button", { name: "Productos anteriores" });
      const next = catalog.getByRole("button", { name: "Productos siguientes" });
      await expect(previous).toHaveAttribute("aria-disabled", "true");
      await expect.poll(() => list.evaluate(el => getComputedStyle(el).gridTemplateColumns.split(" ").length)).toBe(width === 320 ? 1 : 2);
      const [grid, left, right] = await Promise.all([list.boundingBox(), previous.boundingBox(), next.boundingBox()]);
      if (!grid || !left || !right) throw new Error("Faltan las tarjetas o sus controles");
      expect(left.x).toBeGreaterThanOrEqual(0);
      expect(left.x + left.width).toBeLessThanOrEqual(grid.x);
      expect(right.x).toBeGreaterThanOrEqual(grid.x + grid.width - 1);
      expect(right.x + right.width).toBeLessThanOrEqual(width);
      for (const button of [left, right]) {
        expect(button.width).toBeGreaterThanOrEqual(44);
        expect(button.height).toBeGreaterThanOrEqual(44);
        expect(Math.abs(button.y + button.height / 2 - grid.y - grid.height / 2)).toBeLessThan(1);
      }

      const finger = await page.context().newCDPSession(page);
      async function swipe(dx: number, dy: number) {
        const card = await first.boundingBox();
        if (!card) throw new Error("Falta el primer producto");
        const x = Math.round(card.x + card.width / 2);
        const y = Math.round(card.y + card.height / 2);
        await finger.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
        for (let step = 1; step <= 6; step++) {
          await finger.send("Input.dispatchTouchEvent", {
            type: "touchMove", touchPoints: [{ x: x + dx * step / 6, y: y + dy * step / 6 }],
          });
        }
        await finger.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      }
      const title = await first.locator("strong").innerText();
      await first.tap();
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.keyboard.press("Escape");
      await swipe(-60, 3);
      await expect(first.locator("strong")).not.toHaveText(title);
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await swipe(60, -3);
      await expect(first.locator("strong")).toHaveText(title);
      const scrollBefore = await page.evaluate(() => scrollY);
      await swipe(2, -72);
      await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(scrollBefore + 15);
      await expect(first.locator("strong")).toHaveText(title);
      await expect(page.getByRole("dialog")).toHaveCount(0);
    });
  }
});
