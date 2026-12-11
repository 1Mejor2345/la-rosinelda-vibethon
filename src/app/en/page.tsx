import type { Metadata } from "next";
import { StorefrontPage } from "@/components/StorefrontPage";
import images from "@/db/blob-urls.json";

export const dynamic = "force-dynamic";
const title = "La Rosinelda · Ice cream, fresh fruit and coffee in Ibarra";
const description = "Explore the menu at La Rosinelda, Ibarra’s ice cream parlour since 1988. Build a sundae, discover our specials and find the shop.";
const image = images["copa_rosinelda.webp"];

export const metadata: Metadata = {
  title: { absolute: title }, description,
  keywords: ["La Rosinelda", "Ice cream in Ibarra", "Ecuador", "Sundaes", "Coffee"],
  alternates: { canonical: "/en", languages: { es: "/", en: "/en" } },
  openGraph: { type: "website", title, description, url: "/en", locale: "en_US", siteName: "La Rosinelda", images: [{ url: image, alt: "The Rosinelda sundae with ice cream and fresh fruit" }] },
  twitter: { card: "summary_large_image", title, description, images: [image] },
};

export default function EnglishPage() {
  return <StorefrontPage english />;
}
