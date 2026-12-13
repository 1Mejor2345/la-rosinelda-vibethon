import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const width of [390, 1440]) {
  test(`el barquillo se descarga al acercarse al armador a ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    const texture = "/images/products/armado-cono.webp";
    const requests: string[] = [];
    page.on("request", request => {
      if (new URL(request.url()).pathname === texture) requests.push(request.url());
    });
    await page.goto("/");
    const preview = page.locator(".studio-dessert");
    const vessel = preview.locator(".studio-vessel");
    await expect(vessel).toHaveCSS("background-image", "none");
    expect(requests).toHaveLength(0);
    const loaded = page.waitForResponse(response => new URL(response.url()).pathname === texture && response.ok());
    await page.goto("/?base=cono#arma-tu-helado");
    await loaded;
    await expect(vessel).toBeInViewport();
    await expect(vessel).toHaveCSS("background-image", /armado-cono\.webp/);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await expect(preview).toHaveAttribute("data-ready", "");
  });
}

for (const { path, width, height, colorScheme } of [
  { path: "/", width: 320, height: 568, colorScheme: "light" },
  { path: "/en", width: 1440, height: 900, colorScheme: "dark" },
] as const) {
  test(`una bola incluida y extras se guardan en el pedido desde ${path}`, async ({ page }) => {
    const english = path === "/en";
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ colorScheme });
    await page.goto(path + "#arma-tu-helado");
    const studio = page.locator("#arma-tu-helado");
    const model = studio.locator(".studio-model");
    const price = studio.locator("output");
    await expect(model).toHaveAttribute("data-scoops", "0");
    await expect(studio.locator(".studio-formats [aria-pressed=true]")).toContainText("$2.01");
    await expect(studio.locator(".studio-note")).toContainText(english ? "Prices include VAT" : "Precios con IVA");
    await expect(studio.locator(".studio-steps button").last()).toBeDisabled();
    await studio.getByRole("button", { name: english ? "Choose flavor" : "Elegir sabor" }).click();
    const next = studio.getByRole("button", { name: english ? "Continue" : "Continuar" });
    await expect(next).toBeDisabled();
    await studio.getByRole("radio", { name: english ? "Andean Blackberry" : "Mora Andina" }).check();
    await expect(model).toHaveAttribute("data-scoops", "1");
    await expect(price).toHaveText("$2.01");
    await next.click();
    const add = studio.getByRole("button", { name: english ? "Add one scoop of Vanilla" : "Añadir una bola de Vainilla" });
    const vanillaPrice = studio.locator(".studio-flavor-label").filter({ hasText: english ? "Vanilla" : "Vainilla" });
    await expect(vanillaPrice).toContainText("+$1.73");
    await add.click();
    await expect(price).toHaveText("$3.74");
    await expect(vanillaPrice).toContainText("+$1.72");
    await add.click();
    await expect(price).toHaveText("$5.46");
    await expect(add).toBeDisabled();
    await expect(model).toHaveAttribute("data-scoops", "3");
    await studio.getByRole("button", { name: english ? "Remove one scoop of Vanilla" : "Quitar una bola de Vainilla" }).click();
    await expect(model).toHaveAttribute("data-scoops", "2");
    await studio.getByRole("button", { name: english ? "Choose toppings" : "Elegir toppings" }).click();
    await studio.getByRole("checkbox", { name: english ? /Whipped Cream/ : /Chantilly/ }).check();
    await expect(model.locator(".studio-garnish")).toHaveCount(1);
    await expect(price).toHaveText("$4.72"); // (1.75 + 1.50 + 0.85) × 1.15
    const audit = await new AxeBuilder({ page }).include("#arma-tu-helado").analyze();
    expect(audit.violations.map(issue => issue.id)).toEqual([]);
    await studio.getByRole("button", { name: english ? "Add to order" : "Añadir al pedido" }).click();
    await studio.getByRole("link", { name: english ? "View order" : "Ver pedido" }).click();
    await expect(page).toHaveURL(english ? /\/en\/menu#pedido$/ : /\/carta#pedido$/);
    await expect(page.locator("#pedido")).toContainText(english ? "Vanilla" : "Vainilla");
  });
}

test("entrar desde una copa permite vestir todas las bolas con fruta y chocolate", async ({ page }) => {
  await page.goto("/?base=copa#arma-tu-helado");
  const studio = page.locator("#arma-tu-helado");
  await expect(studio.locator(".studio-model")).toHaveAttribute("data-vessel", "cup");
  await expect(studio.getByRole("heading", { name: "Elige tu bola incluida" })).toBeVisible();
  await studio.getByRole("radio", { name: /Vainilla/ }).check();
  await studio.getByRole("button", { name: "Continuar" }).click();
  await studio.getByRole("button", { name: /Añadir una bola de Chocolate/ }).click();
  await studio.getByRole("button", { name: /Añadir una bola de Mora/ }).click();
  await studio.getByRole("button", { name: "Elegir toppings" }).click();
  for (const topping of [/Fresas/, /Banano/, /Cacao/]) {
    await studio.getByRole("checkbox", { name: topping }).check();
  }
  const scoops = studio.locator(".studio-ball-slot");
  await expect(scoops).toHaveCount(3);
  for (const scoop of await scoops.all()) {
    await expect(scoop.locator('.studio-garnish[data-garnish="topping-fresa"] i').first()).toBeVisible();
    await expect(scoop.locator('.studio-garnish[data-garnish="topping-banano"] i').first()).toBeVisible();
    expect(await scoop.locator('.studio-garnish[data-garnish="topping-chispas-cacao"] i').count()).toBeGreaterThan(2);
  }
  await studio.getByRole("checkbox", { name: /Banano/ }).uncheck();
  await expect(studio.locator('.studio-model [data-garnish="topping-banano"]')).toHaveCount(0);
  await studio.locator(".studio-steps button").first().click();
  await studio.getByRole("button", { name: /^Cono/ }).click();
  const menu = page.locator("#catalogo");
  await menu.getByRole("button", { name: "Copas", exact: true }).click();
  await menu.getByRole("link", { name: "Arma tu propia copa" }).click();
  await expect(studio.locator(".studio-model")).toHaveAttribute("data-vessel", "cup");
  await expect(studio.locator(".studio-model")).toHaveAttribute("data-scoops", "0");
  await expect(studio.getByRole("heading", { name: "Elige tu bola incluida" })).toBeVisible();
  await page.goto("/en?base=cono#arma-tu-helado");
  await expect(studio.locator(".studio-model")).toHaveAttribute("data-vessel", "cone");
  await expect(studio.getByRole("heading", { name: "Pick your included scoop" })).toBeVisible();
});

test("el split coloca las bolas en fila y el vaso conserva sabores y toppings al cambiar de base", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#arma-tu-helado");
  const studio = page.locator("#arma-tu-helado");
  const model = studio.locator(".studio-model");
  const button = (name: RegExp) => studio.getByRole("button", { name });
  await button(/^Banana split/).click();
  await button(/Elegir sabor/).click();
  await studio.getByRole("radio", { name: /Vainilla/ }).check();
  await button(/Continuar/).click();
  await button(/Añadir una bola de Chocolate/).click();
  await button(/Añadir una bola de Mora/).click();
  await button(/Elegir toppings/).click();
  await studio.getByRole("checkbox", { name: /Queso/ }).check();
  await studio.getByRole("checkbox", { name: /Barquillo/ }).check();
  await expect(model).toHaveAttribute("data-vessel", "split");
  const [first, middle, last] = await model.locator(".studio-ball-slot").evaluateAll(balls =>
    balls.map(ball => ball.getBoundingClientRect().x));
  expect(first).toBeLessThan(middle);
  expect(middle).toBeLessThan(last);
  await expect(studio.locator("output")).toHaveText("$8.05");
  await studio.locator(".studio-steps button").first().click();
  await button(/^Vaso/).click();
  await expect(model).toHaveAttribute("data-vessel", "tub");
  await expect(model.locator(".studio-wafer")).toBeVisible();
  await expect(model.locator('[data-garnish="topping-queso"]')).toHaveCount(3);
  await expect(studio.locator("output")).toHaveText("$6.67");
});

test("el detalle permite revisar el precio y editar la combinación con teclado sin perder ingredientes", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?base=copa#arma-tu-helado");
  const studio = page.locator("#arma-tu-helado");
  const button = (name: RegExp) => studio.getByRole("button", { name });
  await studio.getByRole("radio", { name: /Mora/ }).check();
  await button(/Continuar/).click();
  await button(/Añadir una bola de Chocolate/).press("Space");
  await button(/Añadir una bola de Vainilla/).press("Space");
  await expect(button(/Quitar una bola de Vainilla/)).toBeFocused();
  await button(/Elegir toppings/).press("Enter");
  for (const topping of [/Chantilly/, /Fresas/, /Barquillo/, /Queso/]) {
    await studio.getByRole("checkbox", { name: topping }).press("Space");
  }
  const price = await studio.locator("output").innerText();
  const details = button(/Ver detalle/);
  await details.press("Enter");
  const receipt = page.getByRole("dialog", { name: "Tu combinación" });
  await expect(receipt).toBeVisible();
  await expect(receipt).toContainText("Incluida");
  await expect(receipt).toContainText("IVA (15 %)");
  await expect(receipt.locator(".studio-bill > p").last()).toContainText(price);
  await expect(receipt.locator(".studio-ball-slot")).toHaveCount(3);
  await page.keyboard.press("Escape");
  await expect(details).toBeFocused();
  await details.press("Enter");
  await button(/Cambiar extras/).press("Enter");
  await expect(receipt).not.toBeVisible();
  await expect(studio.getByRole("heading", { name: "¿Otra bola?" })).toBeFocused();
  await button(/Paso anterior/).click();
  await expect(studio.getByRole("radio", { name: /Mora/ })).toBeChecked();
  await studio.locator(".studio-steps button").last().click();
  await expect(studio.getByRole("checkbox", { checked: true })).toHaveCount(4);
  await expect(studio.locator("output")).toHaveText(price);
});

test("tres bolas y todos los toppings caben en cada base de móvil sin ocultar el precio", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?base=copa#arma-tu-helado");
  const studio = page.locator("#arma-tu-helado");
  const steps = studio.locator(".studio-steps button");
  const button = (name: RegExp) => studio.getByRole("button", { name });
  await studio.getByRole("radio", { name: /Vainilla/ }).check();
  await button(/Continuar/).click();
  await button(/Añadir una bola de Chocolate/).click();
  await button(/Añadir una bola de Mora/).click();
  await button(/Elegir toppings/).click();
  for (const topping of await studio.getByRole("checkbox").all()) await topping.check();
  await expect(studio.locator(".studio-model .studio-wafer")).toBeVisible();
  for (const base of [/^Cono/, /^Vaso/, /^Banana split/, /^Copa/]) {
    await steps.first().click();
    await button(base).click();
    await steps.last().click();
    await expect(studio.locator("output")).toBeInViewport({ ratio: 1 });
    const clipped = await studio.locator(".studio-stage").evaluate(stage => {
      const area = stage.getBoundingClientRect();
      return Array.from(stage.querySelectorAll(".studio-garnish-piece, .studio-wafer, .studio-front")).some(piece => {
        const box = piece.getBoundingClientRect();
        return box.left < area.left - 1 || box.right > area.right + 1 || box.top < area.top - 1 || box.bottom > area.bottom + 1;
      });
    });
    expect(clipped).toBe(false);
  }
});
