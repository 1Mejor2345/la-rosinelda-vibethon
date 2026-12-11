import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: "https://la-rosinelda.vercel.app",
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: "https://la-rosinelda.vercel.app/en",
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: "https://la-rosinelda.vercel.app/login",
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.4,
    },
  ];
}
