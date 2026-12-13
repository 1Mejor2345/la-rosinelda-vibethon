import { expect, test } from "@playwright/test";

for (const viewport of [{ width: 412, height: 823 }, { width: 1350, height: 940 }]) {
  test(`la portada mantiene la proporción de las cuatro fotografías a ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/");
    const gallery = page.locator("#portada .specialties");
    await expect(gallery.locator(".feature-slide")).toHaveCount(4);
    const photos = new Set<string>();
    for (let i = 0; i < 4; i++) {
      const img = gallery.locator('.feature-slide[aria-hidden="false"] img');
      await expect(img).toBeVisible();
      const shot = await img.evaluate(async (photo: HTMLImageElement) => {
        await photo.decode();
        const { width, height } = photo.getBoundingClientRect();
        return { src: photo.currentSrc, error: Math.abs(width - height * photo.naturalWidth / photo.naturalHeight) };
      });
      expect(shot.error, shot.src).toBeLessThan(1);
      photos.add(shot.src);
      await gallery.locator(".feature-next").click();
    }
    expect(photos.size).toBe(4);
    await expect(gallery).toHaveAttribute("data-feature", "rosinelda");
    await expect(gallery.locator("video")).toHaveCount(0);
  });
}
