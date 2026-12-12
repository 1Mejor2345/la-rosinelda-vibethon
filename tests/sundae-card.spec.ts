import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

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
    await expect(studio.locator(".studio-steps button").last()).toBeDisabled();
    await studio.getByRole("button", { name: english ? "Choose flavor" : "Elegir sabor" }).click();
    const next = studio.getByRole("button", { name: english ? "Continue" : "Continuar" });
    await expect(next).toBeDisabled();
    await studio.getByRole("radio", { name: english ? "Andean Blackberry" : "Mora Andina" }).check();
    await expect(model).toHaveAttribute("data-scoops", "1");
    await expect(price).toHaveText("$2.01");
    await next.click();
    const add = studio.getByRole("button", { name: english ? "Add one scoop of Vanilla" : "Añadir una bola de Vainilla" });
    await add.click();
    await add.click();
    await expect(add).toBeDisabled();
    await expect(model).toHaveAttribute("data-scoops", "3");
    await studio.getByRole("button", { name: english ? "Remove one scoop of Vanilla" : "Quitar una bola de Vainilla" }).click();
    await expect(model).toHaveAttribute("data-scoops", "2");
    await studio.getByRole("button", { name: english ? "Choose toppings" : "Elegir toppings" }).click();
    await studio.getByRole("checkbox", { name: english ? /Whipped Cream/ : /Chantilly/ }).check();
    await expect(studio.locator(".studio-garnish")).toHaveCount(1);
    await expect(price).toHaveText("$4.72"); // (1.75 + 1.50 + 0.85) × 1.15
    const audit = await new AxeBuilder({ page }).include("#arma-tu-helado").analyze();
    expect(audit.violations.map(issue => issue.id)).toEqual([]);
    await studio.getByRole("button", { name: english ? "Add to order" : "Añadir al pedido" }).click();
    await studio.getByRole("link", { name: english ? "View order" : "Ver pedido" }).click();
    await expect(page).toHaveURL(english ? /\/en\/menu#pedido$/ : /\/carta#pedido$/);
    await expect(page.locator("#pedido")).toContainText(english ? "Vanilla" : "Vainilla");
  });
}
