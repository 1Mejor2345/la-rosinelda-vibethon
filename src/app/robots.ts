import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/login"],
        disallow: ["/api/", "/admin/", "/pos", "/facturacion", "/cocina"],
      },
    ],
    sitemap: "https://la-rosinelda.vercel.app/sitemap.xml",
  };
}
