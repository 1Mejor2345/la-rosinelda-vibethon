import { expect, test } from "@playwright/test";

test("la portada revela ingredientes y comparte precio y pedido con la carta, sin cargar video", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const movies: string[] = [];
  page.on("request", req => { if (req.url().includes(".mp4")) movies.push(req.url()); });
  await page.goto("/");
  const art = page.locator("#product-art");
  await expect(art).toHaveAccessibleName("Copa Rosinelda · ¿Qué lleva?");
  const card = page.locator('[data-product="copa-rosinelda"].product-tile');
  await expect(card).toHaveAccessibleDescription("Incluye video");
  const price = await card.locator(".menu-price").innerText();
  await art.press("Enter");
  await expect(art).toHaveAttribute("aria-expanded", "true");
  const notes = page.getByRole("region", { name: "Copa Rosinelda" });
  await expect(notes.getByRole("listitem")).toHaveText(["Fresa", "Helado de crema", "Fruta fresca"]);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(notes.locator(".tasting-order > strong")).toHaveText(price);
  await notes.getByRole("button", { name: "Añadir al pedido" }).click();
  await expect(notes.getByRole("status")).toContainText("Añadido · 1");
  await expect(notes.getByRole("link", { name: "Ver pedido" })).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Escape");
  await expect(notes).toHaveCount(0);
  await expect(art).toBeFocused();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await art.press("ArrowRight");
  await art.press("Space");
  const granita = page.getByRole("region", { name: /granizado de sabores/i });
  await expect(granita.getByRole("listitem")).toHaveText(["Hielo raspado", "Jarabe frutal"]);
  expect(movies).toEqual([]);
  await granita.getByRole("link", { name: "Ver pedido" }).click();
  await expect(page).toHaveURL(/\/carta#pedido$/);
  await expect(page.locator("#pedido")).toContainText("Copa Rosinelda");
});

test("deslizar cambia de foto y el botón Videos activa la reproducción por separado", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/en");
  const art = page.locator("#product-art");
  const box = (await art.boundingBox())!;
  await page.mouse.move(box.x + box.width * .8, box.y + 160);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * .6, box.y + 160, { steps: 6 });
  await page.mouse.up();
  await expect(art).toHaveAccessibleName(/Fruit Granita/);
  await expect(art).toHaveAttribute("aria-expanded", "false");
  await art.click({ position: { x: box.width * .73, y: 160 } });
  await expect(page.locator("#tasting-title")).toHaveText("Fruit Granita");
  await expect(page.locator("#portada video")).toHaveCount(0);
  await page.locator(".feature-next").click();
  await expect(page.locator("#tasting-title")).toHaveText("Waffle & Ice Cream");
  await expect(page.locator(".tasting-notes li")).toHaveText(["Ice cream", "Whipped cream", "Warm waffle"]);
  await page.getByRole("button", { name: "Show videos" }).click();
  await expect(page.locator("#tasting")).toHaveCount(0);
  await expect(page.locator('#portada video[data-product="waffle"]')).toHaveJSProperty("paused", false);
  await page.getByRole("button", { name: "Show photos" }).click();
  await expect(page.locator("#portada video")).toHaveCount(0);
  await expect(art).toHaveAccessibleName(/Waffle/);
});

test("las anotaciones de cada foto dejan libres los controles y la altura de la portada es estable", async ({ page }) => {
  await page.goto("/");
  const hero = page.locator("#portada");
  for (const [width, height] of [[320,568],[390,844],[650,760],[820,1024],[1440,900]]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => document.fonts.ready);
    const before = await hero.evaluate(el => el.clientHeight);
    await page.locator("#product-art").press("Enter");
    for (let i = 0; i < 4; i++) {
      await expect(hero.locator(".tasting-order button")).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const result = await hero.evaluate(el => {
        const bounds = el.getBoundingClientRect();
        const boxes = (selector: string) => Array.from(el.querySelectorAll(selector), n => n.getBoundingClientRect());
        const controls = boxes(".feature-tools button,.feature-arrow,.tasting-order button");
        const blocked = boxes(".tasting-notes span").some(r => controls.some(c =>
          Math.min(c.bottom,r.bottom) > Math.max(c.top,r.top) && Math.min(c.right,r.right) > Math.max(c.left,r.left)));
        return { blocked, height: el.clientHeight, clipped: controls.some(c => c.bottom > bounds.bottom || c.right > bounds.right) };
      });
      expect(result, `${width}px, foto ${i+1}`).toEqual({ blocked: false, height: before, clipped: false });
      await hero.locator(".feature-next").click();
    }
    await hero.getByRole("button", { name: "Volver", exact: true }).click();
    await expect(page.locator("#product-art")).toBeFocused();
  }
});
