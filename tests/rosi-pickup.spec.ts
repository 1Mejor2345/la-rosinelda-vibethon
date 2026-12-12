import { expect, test } from "@playwright/test";

test("Las preguntas de Rosi se recorren con ratón y teclado sin enviar mensajes por accidente", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Chat con Rosi" }).click();
  const chat = page.getByRole("dialog", { name: "Rosi" });
  const row = chat.getByRole("toolbar", { name: "Preguntas rápidas" });
  const chips = row.getByRole("button");
  const previous = chat.getByRole("button", { name: "Preguntas anteriores" });
  const next = chat.getByRole("button", { name: "Preguntas siguientes" });
  await expect(previous).toBeDisabled();
  await expect(chips).toHaveCount(13);
  const prompts = await chips.allTextContents();
  expect(new Set(prompts).size).toBe(prompts.length);
  const box = await row.boundingBox();
  const x = box!.x + box!.width * .7;
  const y = box!.y + box!.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 160, y, { steps: 12 });
  await page.mouse.up();
  await expect(previous).toBeEnabled();
  await expect(chat.getByRole("log")).toContainText("¿Qué te gustaría saber");
  await previous.click();
  await expect(previous).toBeDisabled();
  await next.click();
  await expect(previous).toBeEnabled();
  await chips.first().focus();
  await page.keyboard.press("End");
  await expect(chips.last()).toBeFocused();
  await expect(chips.last()).toBeInViewport({ ratio: .99 });
  await expect(next).toBeDisabled();
  await page.keyboard.press("Home");
  await page.keyboard.press("ArrowRight");
  await expect(chips.nth(1)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(chat.getByRole("log")).toContainText(/09:30/);
});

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
