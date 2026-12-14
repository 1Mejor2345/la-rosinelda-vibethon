"use client";

import { useSearchParams } from "next/navigation";
import type { GalleryProduct } from "./ProductDialog";

export function useProductLink(products: GalleryProduct[]) {
  const params = useSearchParams();
  const slug = params.get("producto") ?? params.get("product");
  const linkedProduct = slug ? products.find(p => p.slug === slug) : undefined;
  function clearProductLink() {
    const url = new URL(window.location.href);
    url.searchParams.delete("producto");
    url.searchParams.delete("product");
    window.history.replaceState(null, "", url);
  }
  return { linkedProduct, clearProductLink, invalidLink: slug !== null && !linkedProduct };
}
