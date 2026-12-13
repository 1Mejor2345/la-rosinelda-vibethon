import { expect, test } from "@playwright/test";

test("an open till receives admin edits and requires review when a quoted price changes", async ({ browser, page: till, baseURL }) => {
  const adminContext = await browser.newContext({ baseURL, reducedMotion: "reduce" });
  const admin = await adminContext.newPage();
  try {
    await admin.goto("/login");
    await admin.getByRole("button", { name: "Administración" }).click();
    await admin.waitForURL("**/admin/panel");
    await admin.goto("/admin/catalogo");
    await till.goto("/login");
    await till.getByRole("button", { name: "Caja", exact: true }).click();
    await till.waitForURL("**/pos");

    const name = "Affogato de la Casa";
    const row = admin.getByRole("row").filter({ hasText: name });
    const product = till.getByRole("button").filter({ has: till.getByText(name, { exact: true }) });
    const modal = admin.getByRole("dialog", { name: "Editar Producto" });
    const priceField = modal.getByLabel("Precio USD", { exact: false });
    const savePrice = async (value: string) => {
      await priceField.fill(value);
      await modal.getByRole("button", { name: "Guardar Producto" }).click();
      await expect(modal).not.toBeVisible();
    };

    await product.click();
    await row.getByRole("button", { name: "Editar", exact: true }).click();
    const original = await priceField.inputValue();
    const next = (Number(original) + 0.4).toFixed(2);
    await savePrice(next);
    try {
      await expect(product).toContainText("$" + (Math.round(Number(next) * 115) / 100).toFixed(2));
      await expect(till.getByRole("status").filter({ hasText: name })).toContainText("cambió el precio");

      await till.getByRole("button", { name: /^Cobrar \$/ }).click();
      const checkout = till.getByRole("dialog", { name: "Cobrar pedido" });
      await expect(checkout.getByRole("button", { name: /^Cobrar \$/ })).toBeVisible();
      await row.getByRole("button", { name: "Editar", exact: true }).click();
      await savePrice(original);
      await expect(checkout.getByRole("button", { name: "Revisar pedido" })).toBeVisible();
      await expect(checkout.getByRole("button", { name: /^Cobrar \$/ })).toHaveCount(0);
      await checkout.getByRole("button", { name: "Revisar pedido" }).click();
      await expect(product).toContainText("$" + (Math.round(Number(original) * 115) / 100).toFixed(2));
    } finally {
      await row.getByRole("button", { name: "Editar", exact: true }).click();
      if (await priceField.inputValue() !== original) await savePrice(original);
    }
  } finally {
    await adminContext.close();
  }
});
