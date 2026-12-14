import { expect, test } from "@playwright/test";

for (const english of [false, true]) {
  test("la ficha compartida admite recarga y omite datos ajenos al producto en " + (english ? "inglés" : "español"), async ({ page, baseURL }) => {
    await page.setViewportSize(english ? { width: 1440, height: 900 } : { width: 320, height: 640 });
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText: async (value: string) => { document.body.dataset.copied = value; } },
      });
    });
    const path = english ? "/en/menu?product=copa-rosinelda" : "/carta?producto=copa-rosinelda";
    const share = page.getByRole("button", { name: english ? "Share product" : "Compartir producto" });
    expect((await page.goto(path + "&ref=demo"))?.status()).toBe(200);
    await expect(share).toBeVisible();
    expect((await page.reload())?.status()).toBe(200);
    await share.click();
    const href = await page.getByRole("link", { name: "WhatsApp" }).getAttribute("href");
    const wa = new URL(href!);
    expect(wa.hostname).toBe("wa.me");
    expect(wa.searchParams.get("text")?.split("\n").at(-1)).toBe(baseURL + path);
    await page.getByRole("button", { name: english ? "Copy link" : "Copiar enlace" }).click();
    await expect(page.locator("body")).toHaveAttribute("data-copied", baseURL + path);
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL(path.split("?")[0] + "?ref=demo");
    await expect(page.locator("button[data-product-id]:focus")).toHaveCount(1);
  });
}

test("un producto inexistente deja la carta accesible", async ({ page }) => {
  await page.goto("/carta?producto=inexistente");
  await expect(page.getByText("Este producto ya no está en la carta.", { exact: false })).toBeVisible();
  await expect(page.getByRole("searchbox")).toBeEditable();
});

test("las ideas se pueden editar y se respeta el precio al llevarlas al pedido", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#arma-tu-helado");
  const studio = page.locator("#arma-tu-helado");
  const launch = studio.locator(".studio-topline button");
  const total = studio.locator(".studio-action output");
  await launch.click();
  await studio.locator(".studio-idea[data-featured] button").click();
  await expect(studio.locator(".studio-steps button").nth(2)).toHaveAttribute("aria-current", "step");
  for (const name of ["Mora de la Sierra", "Doble cacao", "Split tropical"]) {
    await launch.click();
    const choose = studio.locator(".studio-idea button").filter({ hasText: name });
    const price = await choose.locator("b").innerText();
    await choose.click();
    await expect(studio.locator(".studio-ideas")).toHaveCount(0);
    await expect(total).toHaveText(price);
  }
  await expect(studio.locator('.studio-model[data-vessel="split"][data-scoops="3"]')).toHaveCount(1);
  const before = await total.innerText();
  await studio.getByRole("checkbox", { name: /Fresa/ }).uncheck();
  await expect(total).not.toHaveText(before);
  const price = await total.innerText();
  await studio.getByRole("button", { name: "Añadir al pedido" }).click();
  await studio.getByRole("link", { name: "Ver pedido" }).click();
  const cart = page.locator("#pedido");
  await expect(cart).toContainText(/Banana split/i);
  await expect(cart).toContainText(/Mango/i);
  await expect(cart).not.toContainText(/Fresa/i);
  await expect(cart).toContainText(price);
});
