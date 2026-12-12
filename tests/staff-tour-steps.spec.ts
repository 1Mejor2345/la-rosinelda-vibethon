import { expect, test, type Page } from "@playwright/test";
import { stepsForStaff } from "../src/components/rosi-tour-steps";

type Box = { x: number; y: number; width: number; height: number };

function overlap(a: Box, b: Box) {
  const width = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const height = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  return Math.max(width, 0) * Math.max(height, 0);
}

async function checkGuide(page: Page, path: string, { builder = false, order = false } = {}) {
  // Expect each step independently of which controls Rosi actually detected.
  const steps = stepsForStaff(path).filter(({ target }) => {
    if (target.includes("checkout")) return order;
    if (target.includes("pos-base") || target.includes("pos-flavors") || target.includes("pos-toppings")) return builder;
    if (target.includes("Buscar producto") || target.includes("wr-pos-grid")) return !builder;
    return true;
  });
  const launch = page.locator(".rosi-guide-launch");
  const guide = page.locator('.rosi-tour-dialog[data-area="staff"][open]');
  const spot = guide.locator(".rosi-tour-spot");
  const card = guide.locator(".rosi-tour-card");
  for (const step of steps) {
    await expect(page.locator(step.target).filter({ visible: true }).first()).toBeVisible();
  }
  await launch.click();
  for (const [index, step] of steps.entries()) {
    await test.step(step.es, async () => {
      await expect(card.locator(".rosi-tour-top span").first()).toContainText(`${index + 1}/${steps.length}`);
      await expect(card.locator(".rosi-tour-caption p")).toContainText(step.es);
      await expect(guide).not.toHaveAttribute("data-traveling", "true");
      if (path === "/pos" && !order) await expect(page.locator('.wr-mobile-order[data-empty="true"]')).toBeHidden();
      const target = page.locator(step.target).filter({ visible: true }).first();
      await expect(target).toBeEnabled();
      // A whole kitchen column or list can be taller than the screen. Its heading must stay lit.
      const subject = step.target.includes("data-stage") || step.target.includes("support")
        ? target.locator("h2").first()
        : step.target.includes('data-tour="pos-') ? target.locator("p").first() : target;
      await expect(spot).toBeInViewport({ ratio: 0.99 });
      await expect(card).toBeInViewport({ ratio: 0.99 });
      await expect.poll(async () => {
        const [lit, coach, item] = await Promise.all([spot.boundingBox(), card.boundingBox(), subject.boundingBox()]);
        if (!lit || !coach || !item || overlap(lit, coach) > 1) return 0;
        return overlap(lit, item) / (item.width * item.height);
      }, { message: `El foco debe mostrar ${step.target} sin superponer la explicación` }).toBeGreaterThan(0.85);
      await guide.locator(".rosi-tour-next").click();
    });
  }
  await expect(guide).toHaveCount(0);
  await expect(launch).toBeFocused();
}

for (const [width, height] of [[320, 568], [1366, 768]]) {
  test(`Rosi muestra los controles reales de las seis áreas de personal a ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await expect(await page.request.post("/api/auth/login", {
      data: { email: "admin@rosinelda.ec", password: "Admin123!" },
    })).toBeOK();
    const writes: string[] = [];
    await page.route("**/api/**", route => {
      if (["GET", "HEAD"].includes(route.request().method())) return route.continue();
      writes.push(route.request().url());
      return route.abort();
    });

    await page.goto("/pos");
    await test.step("Caja sin pedido", () => checkGuide(page, "/pos"));
    await page.locator(".wr-pos-grid").getByRole("button", { name: /Affogato de la Casa/ }).click();
    const checkout = page.locator('[data-tour="checkout"]:visible');
    await expect(checkout).toBeEnabled();
    await expect(checkout).toBeInViewport({ ratio: .99 });
    const total = await checkout.innerText();
    await test.step("Caja con pedido", () => checkGuide(page, "/pos", { order: true }));
    await page.locator('[data-tour="builder"]').click();
    await test.step("Armador de Caja", () => checkGuide(page, "/pos", { builder: true, order: true }));
    await expect(checkout).toHaveText(total, { useInnerText: true });

    for (const path of ["/cocina", "/facturacion", "/admin/panel", "/admin/catalogo", "/admin/inventario"]) {
      await test.step(path, async () => {
        await page.goto(path);
        await checkGuide(page, path);
      });
    }
    expect(writes).toEqual([]);
  });
}

test("con animaciones, el foco de Rosi sigue el cobro al cambiar entre escritorio y móvil", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/login");
  await page.getByRole("button", { name: "Caja", exact: true }).click();
  await page.waitForURL("**/pos");
  await page.locator(".wr-pos-grid").getByRole("button", { name: /Affogato de la Casa/ }).click();
  await page.locator(".rosi-guide-launch").click();
  const guide = page.locator('.rosi-tour-dialog[data-area="staff"][open]');
  const settled = async () => expect(guide).not.toHaveAttribute("data-traveling", "true");
  for (let i = 0; i < 3; i++) {
    await settled();
    await guide.locator(".rosi-tour-next").click();
  }
  await expect(guide).toContainText("cómo cobrar");
  await settled();
  for (const [width, height] of [[1366, 768], [390, 844], [1280, 800]]) {
    await page.setViewportSize({ width, height });
    const checkout = page.locator('[data-tour="checkout"]:visible');
    await expect(checkout).toBeInViewport({ ratio: .99 });
    await expect.poll(async () => {
      const item = await checkout.boundingBox();
      const halo = await guide.locator(".rosi-tour-spot").boundingBox();
      return item && halo ? overlap(item, halo) / (item.width * item.height) : 0;
    }).toBeGreaterThan(.95);
  }
  await page.keyboard.press("Escape");
  await expect(guide).not.toBeVisible();
});
