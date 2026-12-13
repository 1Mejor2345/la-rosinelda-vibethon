import { expect, test } from "@playwright/test";

const origin = "https://la-rosinelda.vercel.app";
const pagePairs = [["/", "/en"], ["/carta", "/en/menu"], ["/galeria", "/en/gallery"]] as const;

test("las páginas del sitemap declaran sus canónicas y entregan la carta en el HTML inicial", async ({ request, page }) => {
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.ok()).toBeTruthy();
  const urls = await page.evaluate(xml => {
    const document = new DOMParser().parseFromString(xml, "application/xml");
    return Array.from(document.querySelectorAll("url > loc"), loc => loc.textContent);
  }, await sitemap.text());
  expect(urls.sort()).toEqual(pagePairs.flat().map(path => origin + path).sort());

  const titles = new Set<string>();
  for (const pair of pagePairs) {
    for (const path of pair) {
      const url = origin + path;
      const response = await request.get(path);
      expect(response.status(), path).toBe(200);
      expect(response.headers()["x-robots-tag"] ?? "").not.toContain("noindex");
      const markup = await page.evaluate(html => {
        const document = new DOMParser().parseFromString(html, "text/html");
        const links = (selector: string) => Array.from(document.head.querySelectorAll<HTMLLinkElement>(selector), el => new URL(el.href).href);
        return {
          title: document.title,
          description: document.head.querySelector('meta[name="description"]')?.getAttribute("content"),
          robots: Array.from(document.head.querySelectorAll<HTMLMetaElement>('meta[name="robots"], meta[name="googlebot"]'), el => el.content).join(","),
          canonical: links('link[rel="canonical"]'),
          spanish: links('link[rel="alternate"][hreflang="es"]'),
          english: links('link[rel="alternate"][hreflang="en"]'),
          missingAlt: Array.from(document.images)
            .filter(image => !image.hasAttribute("alt") || !image.alt.trim())
            .map(image => image.getAttribute("src")),
          dishes: document.querySelectorAll('[itemtype="https://schema.org/MenuSection"] [itemtype="https://schema.org/MenuItem"] [itemprop="name"]').length,
        };
      }, await response.text());
      expect(markup.canonical).toEqual([url]);
      expect(markup.spanish).toEqual([origin + pair[0]]);
      expect(markup.english).toEqual([origin + pair[1]]);
      expect(markup.missingAlt, path).toEqual([]);
      expect(markup.robots).not.toMatch(/noindex|none/i);
      expect(markup.title).toContain("Ibarra");
      expect(markup.description).toBeTruthy();
      titles.add(markup.title);
      if (pair[0] === "/carta") expect(markup.dishes).toBeGreaterThan(0);
    }
  }
  expect(titles.size).toBe(pagePairs.length * 2);
});

test("los textos de las fotos no duplican el nombre accesible del producto", async ({ page }) => {
  for (const path of ["/", "/en"]) {
    await page.goto(path);
    const button = page.locator(".product-tile").first();
    await expect(button).toBeVisible();
    const name = await button.locator("strong").innerText();
    await expect(button.locator("img")).toHaveAttribute("alt", name);
    // Read each field separately. The streamed page can lay out its spans
    // inline before the final grid styles have settled.
    const fields = await button.locator(".menu-favorite, .tile-meta:visible, strong, .menu-price").allTextContents();
    await expect(button).toHaveAccessibleName(fields.join(" ").replace(/\s+/g, " ").trim());
  }
});
