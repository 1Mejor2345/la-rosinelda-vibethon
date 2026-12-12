import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("del armador al retiro, dos pantallas ven el mismo pedido y Rosi recoge la calificación", async ({ browser, page, baseURL }) => {
  const kitchen = await browser.newPage({ baseURL, viewport: { width: 1200, height: 800 } });
  try {
    await kitchen.goto("/login");
    await kitchen.getByRole("button", { name: "Caja", exact: true }).click();
    await kitchen.waitForURL("**/pos");
    await kitchen.goto("/cocina");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/#arma-tu-helado");
    const studio = page.locator("#arma-tu-helado");
    const choose = (name: RegExp) => studio.getByRole("button", { name }).click();
    await choose(/^Vaso/);
    await choose(/Elegir sabor/);
    await studio.getByRole("radio", { name: "Mora Andina" }).check();
    await choose(/Continuar/);
    await choose(/Elegir toppings/);
    await studio.getByRole("checkbox", { name: /Barquillo/ }).check();
    await choose(/^Añadir al pedido/);
    await studio.getByRole("link", { name: "Ver pedido" }).click();
    const receipt = page.locator("#pedido");
    await receipt.getByRole("button", { name: "Confirmar pedido de prueba" }).click();
    await expect(receipt).toContainText("En preparación");
    const code = await receipt.getByText(/^R-[\dA-F]{10}$/).innerText();
    await receipt.getByText("Mostrar QR del pedido").click();
    await expect(receipt.getByRole("img", { name: /QR de seguimiento/ })).toBeVisible();
    await page.getByRole("button", { name: "Cerrar QR" }).click();
    const ticket = kitchen.getByRole("article", { name: "Pedido " + code });
    await expect(ticket).toContainText("Barquillo", { timeout: 10000 });
    await expect(ticket).toContainText("Mora Andina");
    await receipt.getByRole("link", { name: "Seguir mi pedido" }).click();
    await expect(page).toHaveURL(/\/pedido#[\w-]{43}$/);
    const heading = page.getByRole("heading", { level: 1 });
    await expect(heading).toHaveText("En preparación");
    await expect(page.locator("main")).toContainText(code);
    await expect(page.getByRole("radio")).toHaveCount(0);
    await ticket.getByRole("button", { name: "Marcar listo" }).click();
    await expect(heading).toHaveText("Listo para retirar", { timeout: 10000 });
    await expect(page.getByRole("radio")).toHaveCount(0);
    await ticket.getByRole("button", { name: "Marcar entregado" }).click();
    await expect(heading).toHaveText("Entregado", { timeout: 10000 });
    await page.getByRole("radio", { name: "1 estrella", exact: true }).focus();
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByRole("radio", { name: "5 estrellas" })).toBeChecked();
    const audit = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    expect(audit.violations.map(issue => issue.id)).toEqual([]);
    await page.getByRole("button", { name: "Enviar calificación" }).click();
    await expect(page.getByText("¡Gracias por calificarnos!")).toBeVisible();
    await expect(page.getByText("Tu opinión nos ayuda a mejorar.")).toBeVisible();
    await expect(page.getByRole("radio")).toHaveCount(0);
    await page.reload();
    await expect(page.getByText("¡Gracias por calificarnos!")).toBeVisible();
    await page.getByRole("link", { name: "English" }).click();
    await expect(heading).toHaveText("Picked up");
    await expect(page.getByText("Thanks for rating your visit!")).toBeVisible();
    await expect(page.getByRole("radio")).toHaveCount(0);
  } finally {
    await kitchen.close();
  }
});

test("la pantalla de seguimiento distingue un fallo de conexión de un enlace inválido", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.route("**/api/tracking", route => route.abort());
  await page.goto("/pedido#" + "a".repeat(43));
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Seguimos intentando");
  await page.unroute("**/api/tracking");
  await page.getByRole("button", { name: "Reintentar" }).click();
  await expect(page.getByRole("heading", { name: "Revisa tu enlace" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Ver mi pedido" })).toHaveAttribute("href", "/carta#pedido");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
