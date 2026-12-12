import { expect, test, type Locator, type Page } from "@playwright/test";

async function expectSpotlight(page: Page, target: Locator) {
  await expect(target).toBeVisible();
  await expect(target).toBeInViewport();
  const spot = page.locator(".rosi-tour-spot");
  await expect(spot).toBeInViewport({ ratio: .99 });
  await expect(page.locator(".rosi-tour-next")).toBeInViewport({ ratio: .99 });
  // The gallery and offers can be taller than the space left by the guide.
  // In that case Rosi highlights a scrollable slice of the real section.
  await expect.poll(async () => {
    const [element, halo, panel] = await Promise.all([
      target.boundingBox(), spot.boundingBox(), page.locator(".rosi-tour-card").boundingBox(),
    ]);
    if (!element || !halo || !panel) return false;
    const x = halo.x + halo.width / 2, y = halo.y + halo.height / 2;
    return x >= element.x && x < element.x + element.width && y >= element.y && y < element.y + element.height &&
      (halo.y + halo.height <= panel.y || halo.y >= panel.y + panel.height ||
        halo.x + halo.width <= panel.x || halo.x >= panel.x + panel.width);
  }, { message: "La zona iluminada debe señalar el elemento real y dejar la tarjeta de Rosi fuera" }).toBe(true);
}

for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 810 }]) {
  for (const english of [false, true]) {
    test.describe(`Guías públicas · ${english ? "EN" : "ES"} · ${viewport.width}px`, () => {
      const mobile = viewport.width < 600;
      test.use({ viewport, hasTouch: mobile, isMobile: mobile });
      const press = (target: Locator) => mobile ? target.tap() : target.click();

      test("la portada ilumina productos disponibles y secciones reales hasta regresar al chat", async ({ page }) => {
        await page.goto(english ? "/en" : "/");
        const chat = page.locator(".help-launcher");
        await expect(page.locator(".footer-layout")).toBeVisible();
        await press(chat);
        await press(page.locator("#rosi-chat .rosi-chat-guide"));
        const guide = page.locator('.rosi-tour-dialog[data-area="public"]');
        await expect(guide).toBeVisible();
        const selectors = [
          ".scoop-button", ".menu-filters", ".product-tile:not(:has([data-sold-out]))", ".studio-mix",
          ...(await page.locator(".offer-arrow").count() ? [".offer-inner"] : []),
          "#galeria", ".parlor-visit-link", ".footer-layout", ".help-launcher",
        ];
        for (const selector of selectors) {
          await expectSpotlight(page, page.locator(selector).first());
          await press(guide.locator(".rosi-tour-next"));
        }
        await expect(guide).not.toBeVisible();
        await expect(chat).toBeFocused();
      });

      test("el carrito vacío ofrece un ejemplo, permite ensayar y vuelve a quedar vacío", async ({ page }) => {
        const attempts: string[] = [];
        await page.route("**/api/pickup", route => {
          attempts.push(route.request().method());
          return route.abort();
        });
        await page.goto((english ? "/en/menu" : "/carta") + "#pedido");
        const guide = page.locator('.rosi-tour-dialog[data-area="pickup"]');
        const empty = page.locator("#pedido").getByText(english ? "What are you craving?" : "¿Qué se te antoja?");
        await expect(empty).toBeVisible();
        await press(page.locator("#pickup-guide"));
        await expect(guide).toBeVisible();
        for (const stage of ["categories", "add", "quantity", "total", "alias", "payment", "confirm"]) {
          const target = page.locator(stage === "categories" ? "#categorias" : `[data-tour="pickup-${stage}"]`).first();
          await expectSpotlight(page, target);
          if (stage === "add") await expect(target).toBeEnabled();
          if (stage === "alias") {
            const field = target.locator("input");
            await press(field);
            await page.keyboard.type("Chispa07");
            await expect(field).toHaveValue("Chispa07");
          }
          if (stage === "payment") {
            await target.locator("select").selectOption("transfer");
            await expect(target.locator("select")).toHaveValue("transfer");
          }
          if (stage === "confirm") await expect(target).toBeDisabled();
          await press(guide.locator(stage === "add" ? ".rosi-tour-spot" : ".rosi-tour-next"));
        }
        await expect(guide).not.toBeVisible();
        await expect(empty).toBeVisible();
        await expect(page.locator("#pickup-guide")).toBeFocused();
        expect(await page.evaluate(() => localStorage.getItem("rosinelda.pickup.v1"))).toBeNull();
        expect(attempts).toEqual([]);
      });
    });
  }
}

test("si se alcanza el límite de un producto, la práctica señala el siguiente botón habilitado", async ({ page }) => {
  await page.goto("/carta");
  const firstDish = page.locator('li:has([data-tour="pickup-add"])').first();
  const id = await firstDish.getAttribute("id");
  const add = page.locator(`[id="${id}"] button`).last();
  for (let qty = 0; qty < 12 && await add.isEnabled(); qty++) await add.click();
  await expect(add).toBeDisabled();
  const saved = await page.evaluate(() => localStorage.getItem("rosinelda.pickup.v1"));
  await page.locator("#pickup-guide").click();
  await page.locator(".rosi-tour-next").click();
  await expectSpotlight(page, page.locator('[data-tour="pickup-add"]:enabled').first());
  await page.keyboard.press("Escape");
  await expect(page.locator(".rosi-tour-dialog")).not.toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("rosinelda.pickup.v1"))).toEqual(saved);
});
