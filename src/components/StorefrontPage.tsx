import { getPublicCatalogData } from "@/lib/catalog";
import { PublicStorefront } from "@/components/PublicStorefront";
import { englishCatalog } from "@/lib/english-catalog";
import { SITE_NAME, SITE_ORIGIN, SUNDAE_IMAGE, publicPages } from "@/lib/public-seo";

export async function StorefrontPage({ english = false }: { english?: boolean }) {
  const catalog = await getPublicCatalogData();
  const data = english ? await englishCatalog(catalog) : catalog;

  const { store } = catalog;
  const ibarraAddress = store.address.match(/^(.+),\s*Ibarra,\s*Imbabura(?:,\s*Ecuador)?$/i);
  const daily = store.hours.match(/^lunes\s+a\s+domingo\s*·\s*((?:[01]\d|2[0-3]):[0-5]\d)\s*[–—-]\s*((?:[01]\d|2[0-3]):[0-5]\d)$/i);
  const phone = store.phone.replace(/[\s().-]/g, "");
  const business = {
    "@id": SITE_ORIGIN + "/#heladeria",
    "@type": "IceCreamShop",
    name: store.name,
    description: english ? "Ice cream, fresh fruit and coffee in Ibarra since 1988." :
      "Heladería, frutería y cafetería de Ibarra desde 1988.",
    url: SITE_ORIGIN + "/",
    image: SUNDAE_IMAGE,
    logo: SITE_ORIGIN + "/brand/rosinelda_logo_Color.svg",
    foundingDate: "1988",
    telephone: /^\+?\d{7,15}$/.test(phone) ? phone : undefined,
    email: store.contactEmail || undefined,
    sameAs: [store.facebookUrl, store.instagramUrl].filter(url => url.startsWith("https://")),
    hasMenu: SITE_ORIGIN + publicPages.menu[english ? "en" : "es"],
    servesCuisine: english ? ["Ice cream", "Fruit salads", "Coffee"] : ["Helados artesanales", "Ensaladas de frutas", "Cafetería"],
    address: {
      "@type": "PostalAddress",
      streetAddress: ibarraAddress?.[1] ?? store.address,
      ...(ibarraAddress && { addressLocality: "Ibarra", addressRegion: "Imbabura", addressCountry: "EC" }),
    },
    openingHoursSpecification: daily ? [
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
        opens: daily[1],
        closes: daily[2],
      },
    ] : undefined,
  };
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "@id": SITE_ORIGIN + "/#website", url: SITE_ORIGIN + "/", name: SITE_NAME, publisher: { "@id": business["@id"] } },
      business,
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <PublicStorefront
        english={english}
        store={data.store}
        products={data.products}
        promotions={data.promotions}
        iceCreamOfTheDay={data.iceCreamOfTheDay}
      />
    </>
  );
}
