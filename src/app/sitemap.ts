import type { MetadataRoute } from "next";
import { publicPages, SITE_ORIGIN } from "@/lib/public-seo";

export default function sitemap(): MetadataRoute.Sitemap {
  return Object.values(publicPages).flatMap(pair =>
    Object.values(pair).map(path => ({ url: SITE_ORIGIN + path }))
  );
}
