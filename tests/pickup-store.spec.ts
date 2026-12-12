import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function chooseDoubleCone(page: Page) {
  await page.getByRole("button", { name: "Elegir sabor Cono Artesanal Doble", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Cono Artesanal Doble" });
  const add = dialog.getByRole("button", { name: "Añadir al pedido" });
  await expect(add).toBeDisabled();
  await dialog.getByLabel("Primera bola").selectOption({ label: "Vainilla" });
  await expect(add).toBeDisabled();
  await dialog.getByLabel("Segunda bola").selectOption({ label: "Mora Andina" });
  await add.click();
  await dialog.getByRole("button", { name: "Cerrar ficha" }).click();
}

test("el cono sencillo permite elegir una sola bola sin cobrarla como extra", async ({ page }) => {
  await page.goto("/en/menu#conos");
  await page.getByRole("button", { name: "Choose flavor Single Scoop Cone", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Single Scoop Cone", exact: true });
  await expect(dialog.getByRole("combobox")).toHaveCount(1);
  const add = dialog.getByRole("button", { name: "Add to order" });
  await expect(add).toBeDisabled();
  await dialog.getByLabel("First scoop").selectOption({ label: "Chocolate" });
  await add.click();
  await dialog.getByRole("link", { name: "View order" }).click();
  const order = page.getByRole("complementary", { name: "Your order" });
  await expect(order).toContainText("Chocolate");
  await expect(order).toContainText("$2.01");
});

test("comprar en móvil guarda el carrito, permite corregir un rechazo y recuperar el comprobante", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/carta");
  const product = "Cono Artesanal Doble";
  const ticket = page.getByRole("complementary", { name: "Tu pedido" });
  await chooseDoubleCone(page);
  await page.getByRole("button", { name: "Menú", exact: true }).click();
  await page.getByRole("link", { name: "Tu pedido, 1 artículo" }).click();
  await ticket.getByRole("button", { name: "Añadir una unidad de " + product }).click();
  await expect(ticket).toContainText("$5.06");
  await page.reload();
  await expect(ticket).toContainText("$5.06");
  await ticket.getByRole("button", { name: "Quitar una unidad de " + product }).click();
  await expect(ticket).toContainText("$2.53");
  await expect(ticket).toContainText("−$0.55");
  await ticket.getByLabel("Pago simulado").selectOption("rejected");
  await ticket.getByRole("button", { name: "Confirmar pedido de prueba" }).click();
  await expect(ticket.getByRole("alert")).toContainText("tarjeta de prueba fue rechazada");
  await ticket.getByLabel("Pago simulado").selectOption("approved");
  const keys: string[] = [];
  // Drop the first response after the server has committed the order.
  await page.route("**/api/pickup", async route => {
    keys.push(route.request().headers()["idempotency-key"]);
    if (keys.length === 1) {
      const response = await route.fetch();
      expect(response.status()).toBe(201);
      return route.abort("failed");
    }
    return route.continue();
  });
  await ticket.getByRole("button", { name: "Confirmar pedido de prueba" }).click();
  await expect(ticket.getByRole("alert")).toContainText("confirmar el resultado");
  await page.reload();
  await ticket.getByRole("button", { name: "Reintentar confirmación" }).click();
  await expect(ticket.getByRole("heading", { name: "Pedido de prueba confirmado" })).toBeVisible();
  expect(keys).toHaveLength(2);
  expect(keys[1]).toBe(keys[0]);
  const code = await ticket.getByText(/^R-[A-F0-9]+$/).innerText();
  await page.reload();
  await expect(ticket).toContainText(code);
  await page.getByRole("button", { name: "Menú", exact: true }).click();
  await expect(page.getByRole("link", { name: "Tu pedido, 0 artículos" })).toBeVisible();
});

test("la tienda inglesa conserva el carrito español, permite quitar artículos y presenta las categorías en dos filas", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/carta");
  await chooseDoubleCone(page);
  await page.getByRole("button", { name: "Menú", exact: true }).click();
  await page.getByRole("link", { name: "English", exact: true }).click();
  await expect(page).toHaveURL(/\/en\/menu$/);
  const menu = page.getByRole("navigation", { name: "Menu categories" });
  const rows = await menu.locator("a").evaluateAll(links => [...new Set(links.map(a => Math.round(a.getBoundingClientRect().top)))]);
  expect(rows).toHaveLength(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  const ticket = page.getByRole("complementary", { name: "Your order" });
  await expect(ticket).toContainText("Vanilla · Andean Blackberry");
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await page.getByRole("link", { name: "Your order, 1 item", exact: true }).click();
  const audit = await new AxeBuilder({ page }).include("#pedido").withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(audit.violations.map(issue => ({ id: issue.id, target: issue.nodes.map(node => node.target) }))).toEqual([]);
  await ticket.getByRole("button", { name: "Remove Double Scoop Cone", exact: true }).click();
  await expect(ticket).toContainText("Add something from the menu");
});

test("el enlace de la ficha de la propia tienda abre el carrito aunque la URL ya incluya #pedido", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/carta#pedido");
  await page.getByRole("button", { name: "Copa Tropical", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Copa Tropical" });
  await dialog.getByRole("button", { name: "Añadir al pedido" }).click();
  await dialog.getByRole("link", { name: "Ver pedido" }).click();
  await expect(dialog).toHaveCount(0);
  const ticket = page.getByRole("complementary", { name: "Tu pedido" });
  await expect(ticket).toBeInViewport();
  await expect(ticket).toContainText("Copa Tropical");
});
