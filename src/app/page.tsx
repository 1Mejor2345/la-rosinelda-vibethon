import React from "react";
import { getPublicCatalogData } from "@/lib/catalog";
import { PublicStorefront } from "@/components/PublicStorefront";
import blobUrls from "@/db/blob-urls.json";

export const dynamic = "force-dynamic";

const HERO_IMAGE =
  (blobUrls as Record<string, string>)["copa_rosinelda.webp"] ||
  "https://la-rosinelda.vercel.app/images/products/copa_rosinelda.webp";

export default async function HomePage() {
  const data = await getPublicCatalogData();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "IceCreamShop",
    name: "Heladería La Rosinelda",
    description:
      "Heladería, frutería y cafetería tradicional de Ibarra desde 1988. Copas heladas, helados artesanales, ensaladas de frutas y café pasado.",
    url: "https://la-rosinelda.vercel.app",
    image: HERO_IMAGE,
    foundingDate: "1988",
    priceRange: "$$",
    servesCuisine: ["Helados artesanales", "Ensaladas de frutas", "Cafetería"],
    address: {
      "@type": "PostalAddress",
      streetAddress: "Calle Bartolomé García 3-45 y Av. Teodoro Gómez de la Torre",
      addressLocality: "Ibarra",
      addressRegion: "Imbabura",
      addressCountry: "EC",
    },
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: [
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
          "Sunday",
        ],
        opens: "09:30",
        closes: "19:30",
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PublicStorefront
        store={data.store}
        products={data.products}
        promotions={data.promotions}
        iceCreamOfTheDay={data.iceCreamOfTheDay}
      />
    </>
  );
}
