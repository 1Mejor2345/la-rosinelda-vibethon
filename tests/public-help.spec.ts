import { expect, test } from "@playwright/test";

for (const [route, language] of [["/carta", "es"], ["/en/gallery", "en"]] as const) {
  test(`Rosi sigue accesible al recorrer ${route} desde un teléfono`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto(route);
    const english = language === "en";
    const help = page.getByRole("button", { name: english ? "Chat with Rosi" : "Chat con Rosi" });
    await expect(help).toBeInViewport({ ratio: 1 });
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
    await expect(help).toBeInViewport({ ratio: 1 });
    await help.click();
    const chat = page.getByRole("dialog", { name: "Rosi", exact: true });
    const input = chat.getByRole("textbox");
    await input.fill(english ? "Opening hours" : "Horarios");
    await input.press("Enter");
    await expect(chat).toContainText(/\b0?9:30\b/);
    await chat.getByRole("button", { name: english ? "Close help" : "Cerrar ayuda" }).click();
    await expect(help).toBeFocused();
  });
}
