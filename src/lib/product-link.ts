import { publicPages } from "./public-seo";

// Share only the public product slug, never the visitor's cart or tracking URL.
export function productPath(slug: string, english: boolean) {
  const menu = publicPages.menu[english ? "en" : "es"];
  return menu + "?" + new URLSearchParams({ [english ? "product" : "producto"]: slug });
}
