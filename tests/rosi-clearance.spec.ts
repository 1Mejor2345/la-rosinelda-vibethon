import { expect, test } from "@playwright/test";

for (const [width, height] of [[390, 844], [768, 1024], [1024, 768], [1440, 900]]) {
  test(`Rosi deja libres Ideas y los controles de navegación a ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/#catalogo");
    const launcher = page.locator(".help-launcher");
    const ideas = page.locator(".studio-topline button");
    await expect(ideas).toBeVisible();
    await page.evaluate(() => document.fonts.ready);

    const checkClearance = () => expect.poll(() => launcher.evaluate(chat => {
      const box = chat.getBoundingClientRect();
      const visible = box.width >= 44 && box.height >= 44 &&
        chat.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2));
      const targets = document.querySelectorAll(".studio-topline button, .parlor-brand, .nav-trigger, #parlor-main-nav, .menu-next, .full-menu-link");
      return visible && Array.from(targets).every(target => {
        const rect = target.getBoundingClientRect();
        return !rect.width || rect.top >= box.bottom || rect.bottom <= box.top ||
          rect.left >= box.right || rect.right <= box.left;
      });
    })).toBe(true);

    await checkClearance();
    await launcher.click();
    await expect(page.locator("#rosi-chat")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(launcher).toBeFocused();
    // Reproduce a manual scroll that puts each action under the usual chat corner.
    for (const control of [page.locator(".full-menu-link"), page.locator(".menu-next"), ideas]) {
      await control.evaluate(button => {
        const nav = document.querySelector("#parlor-main-nav")!;
        const bottom = getComputedStyle(nav).position === "fixed" ? nav.getBoundingClientRect().top : innerHeight;
        window.scrollBy({ top: button.getBoundingClientRect().bottom - bottom + 20, behavior: "instant" });
      });
      await expect(control).toBeInViewport({ ratio: 1 });
      await checkClearance();
    }
    await ideas.click();
    await expect(page.locator(".studio-ideas")).toBeVisible();
  });
}
