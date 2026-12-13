import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("la estrella del favorito queda dentro de la foto y permite abrir la tarjeta en todos los tamaños", async ({ page }) => {
  await page.goto("/#catalogo");
  const catalog = page.locator("#catalogo");
  const pick = catalog.locator(".product-tile[data-pick]");
  const next = catalog.getByRole("button", { name: "Productos siguientes" });
  await expect(next).toBeEnabled();
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [[320, 568], [320, 715], [390, 568], [390, 844], [550, 568], [560, 715], [690, 910], [1280, 720]]) {
    await page.setViewportSize({ width, height });
    await catalog.getByRole("button", { name: "Todo", exact: true }).click();
    await expect(catalog.locator(".product-tile")).toHaveCount(width < 560 ? 4 : width < 700 ? 6 : 8);
    // When the favorite has no video it leads the photo-only group.
    while (!(await pick.count()) && await next.getAttribute("aria-disabled") === "false") {
      await next.click();
    }
    await expect(pick).toHaveCount(1);
    await catalog.evaluate(section => section.scrollIntoView({ block: "start", behavior: "instant" }));
    await expect(pick.locator(".menu-favorite")).toBeInViewport({ ratio: 1 });
    await expect.poll(() => pick.evaluate(card => {
      const star = card.querySelector(".menu-favorite")!.getBoundingClientRect();
      const photo = card.querySelector(".menu-thumb")!.getBoundingClientRect();
      return star.left >= photo.left && star.right <= photo.right &&
        star.top >= photo.top && star.bottom <= photo.bottom &&
        [.25, .5, .75].every(fraction =>
          document.elementFromPoint(star.left + star.width * fraction, star.top + star.height / 2)?.closest("button") === card
        );
    }), { message: `La estrella debe quedar libre a ${width} × ${height}` }).toBe(true);
  }
});

test("la tienda y los pedidos comparten navegación, accesos de teclado y tema en móvil", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 720 });
  await page.emulateMedia({ colorScheme: "light" });
  const menu = page.getByRole("button", { name: "Menú", exact: true });
  const tools = page.locator("#parlor-tools");
  const dock = page.locator("#parlor-main-nav");
  const center = dock.getByRole("link").nth(2);
  await page.goto("/");
  await center.click();
  await expect(page).toHaveURL(/\/carta$/);
  await expect(center).toHaveAccessibleName("Volver a la tienda");
  await expect(dock.getByRole("link")).toHaveCount(5);
  const destinations = await dock.getByRole("link").evaluateAll(links => links.map(a => a.getAttribute("href")));
  expect(destinations).toEqual(["/#catalogo", "/#arma-tu-helado", "/", "/#promociones", "/#galeria"]);
  const box = await center.boundingBox();
  expect(Math.abs(box!.x + box!.width / 2 - 180)).toBeLessThan(1);
  await menu.press("Enter");
  await expect(menu).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Tab");
  await expect(tools.getByRole("link", { name: "Tu pedido, 0 artículos" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await expect(tools).toBeHidden();
  await menu.click();
  await expect(tools.getByRole("link", { name: "Acceso del personal" })).toHaveAttribute("href", "/login");
  await expect(tools.getByRole("link", { name: "Visítanos" })).toHaveAttribute("href", "/#contacto");
  await tools.getByRole("button", { name: "Cambiar a modo oscuro" }).click();
  await expect(tools.getByRole("button", { name: "Cambiar a modo claro" })).toBeVisible();
  const audit = await new AxeBuilder({ page }).include(".parlor-header").withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(audit.violations.map(issue => ({ id: issue.id, target: issue.nodes.map(node => node.target) }))).toEqual([]);
  await center.click();
  await expect(page).toHaveURL(/\/$/);
  await expect(tools).toBeHidden();
  await menu.click();
  await expect(tools.getByRole("button", { name: "Cambiar a modo claro" })).toBeVisible();
  await tools.getByRole("link", { name: "Visítanos" }).click();
  await expect(tools).toBeHidden();
  await expect(page.locator("#contacto")).toBeInViewport();
});

for (const [width, height, home, menu, helpLabel] of [
  [320, 568, "/", "/carta", "Chat con Rosi"],
  [390, 844, "/en", "/en/menu", "Chat with Rosi"],
] as const) {
  test(`el álbum está en la barra y la ayuda flota al navegar a ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto(home);

    const dock = page.locator("#parlor-main-nav");
    const help = page.getByRole("button", { name: helpLabel });
    await expect(dock.getByRole("link")).toHaveCount(5);
    await expect(dock.getByRole("link").nth(2)).toHaveAttribute("href", menu);
    await expect(dock.getByRole("button")).toHaveCount(0);
    const album = dock.getByRole("link", { name: home === "/" ? "Álbum" : "Album", exact: true });
    await album.click();
    await expect(album).toHaveAttribute("aria-current", "location");
    await expect.poll(async () => {
      const bar = await dock.boundingBox();
      const button = await help.boundingBox();
      return !!bar && !!button && button.y > 0 && button.y + button.height < bar.y && button.width >= 44 && button.height >= 44;
    }).toBe(true);
    await help.click();
    await expect(page.getByText(home === "/" ? /¿Viste algo que te gustó en el álbum/ : /Spotted something you like in the album/)).toBeVisible();
    await page.keyboard.press("Escape");
    const contact = page.locator("#contactanos");
    await expect(contact.locator('a[href*="carta"], a[href*="menu"], a[href*="galeria"], a[href*="gallery"]')).toHaveCount(0);

    await dock.locator('a[href="#catalogo"]').click();
    const catalog = page.locator("#catalogo");
    const filter = catalog.getByRole("button", { name: home === "/" ? "Bebidas" : "Drinks", exact: true });
    await filter.click();
    await expect(filter).toHaveAttribute("aria-pressed", "true");
    await help.click();
    await expect(page.getByRole("dialog", { name: "Rosi", exact: true })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(help).toBeFocused();

    const rowCount = await catalog.locator(".menu-filters button").evaluateAll(buttons =>
      new Set(buttons.map(button => Math.round(button.getBoundingClientRect().top))).size);
    expect(rowCount).toBe(2);
    await catalog.getByRole("link", { name: home === "/" ? "Pedir para recoger" : "Order for pickup" }).click();
    await expect(page).toHaveURL(new RegExp(menu + "$"));
    await expect(page.getByRole("listitem").first()).toBeVisible();
  });
}

test("al abrir el álbum en una tableta alta sigue activo aunque el pie también esté visible", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/");
  const link = page.locator('#parlor-main-nav a[href="#galeria"]');
  await link.click();
  await expect(page.locator("#contactanos")).toBeInViewport();
  await expect(link).toHaveAttribute("aria-current", "location");
  await expect(page.locator(".nav-language")).toHaveAttribute("href", "/en#galeria");
});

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
  await catalog.getByRole("button", { name: "Drinks", exact: true }).click();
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
    const category = catalog.getByRole("button", { name: "Bebidas", exact: true });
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
      await expect(list.getByRole("button")).toHaveCount(4);
      await expect.poll(() => list.evaluate(el => getComputedStyle(el).gridTemplateColumns.split(" ").length)).toBe(2);
      const [grid, left, right] = await Promise.all([list.boundingBox(), previous.boundingBox(), next.boundingBox()]);
      if (!grid || !left || !right) throw new Error("Faltan las tarjetas o sus controles");
      expect(Math.abs(left.x - grid.x)).toBeLessThan(1);
      expect(Math.abs(right.x + right.width - grid.x - grid.width)).toBeLessThan(1);
      const [firstRow, secondRow, photo] = await Promise.all([
        first.boundingBox(), list.getByRole("button").nth(2).boundingBox(), first.locator("img").boundingBox(),
      ]);
      if (!firstRow || !secondRow || !photo) throw new Error("Faltan las filas o la foto");
      expect(photo.width / photo.height).toBeCloseTo(16 / 9, 1);
      await expect(first.locator("img")).toHaveCSS("object-fit", "contain");
      for (const button of [left, right]) {
        expect(button.width).toBeGreaterThanOrEqual(44);
        expect(button.height).toBeGreaterThanOrEqual(44);
        expect(Math.abs(button.y + button.height / 2 - grid.y - grid.height / 2)).toBeLessThan(1);
        expect(button.y).toBeGreaterThanOrEqual(firstRow.y + firstRow.height - 1);
        expect(button.y + button.height).toBeLessThanOrEqual(secondRow.y + 1);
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
