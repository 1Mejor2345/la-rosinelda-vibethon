import { expect, test } from "@playwright/test";

test("Rosi muestra escritura y responde por separado sobre recogida y teléfono", async ({ page }) => {
  await page.goto("/#catalogo");
  await page.getByRole("button", { name: "Chat con Rosi" }).click();
  const chat = page.getByRole("dialog", { name: "Rosi" });
  let release: () => void = () => {};
  const waiting = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/api/assistant", async route => { await waiting; await route.continue(); });
  await chat.getByRole("button", { name: "¿Cómo pido para recoger?" }).click();
  try {
    await expect(chat.getByRole("status")).toHaveText("Rosi está escribiendo");
  } finally { release(); }
  await expect(chat.getByRole("link", { name: "Pedir para recoger" })).toHaveAttribute("href", "/carta");
  const question = chat.getByRole("textbox");
  await question.fill("¿Cuál es el teléfono?");
  await question.press("Enter");
  await expect(chat.getByRole("log")).toContainText(/Llámanos al \+/);
});
