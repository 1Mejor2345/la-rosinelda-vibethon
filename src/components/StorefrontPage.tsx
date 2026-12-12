import { Suspense } from "react";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { ParlorHeader } from "./ParlorHeader";
import { SupportAssistant } from "./SupportAssistant";
import { ParlorFilm } from "./ParlorFilm";
import { ParlorVisit } from "./ParlorVisit";
import { AlbumPreview } from "./AlbumPreview";
import { ParlorFooter } from "./ParlorFooter";
import { CategoryStrip } from "./CategoryStrip";
import "./storefront.css";
import { getPublicCatalogData } from "@/lib/catalog";
import { PublicStorefront } from "@/components/PublicStorefront";
import { englishCatalog } from "@/lib/english-catalog";
import { SITE_NAME, SITE_ORIGIN, SUNDAE_IMAGE, publicPages } from "@/lib/public-seo";

type Catalog = Awaited<ReturnType<typeof getPublicCatalogData>>;

export function StorefrontPage({ english = false }: { english?: boolean }) {
  const catalog = getPublicCatalogData();
  const localized = english ? catalog.then(englishCatalog) : catalog;
  return (
    <div className="parlor" id="inicio">
      <a className="parlor-skip" href="#catalogo">{english ? "Skip to menu" : "Saltar a la carta"}</a>
      <ParlorHeader english={english} />
      <main>
        <section id="portada" className="parlor-hero">
          <div className="hero-copy">
            <p className="hero-origin">
              <span aria-hidden="true" /> {english ? "Ice cream in Ibarra" : "Heladería de Ibarra"}
            </p>
            <h1>
              {english ? "The joy" : "El placer"}
              <br />
              {english ? "of a scoop" : "de saborear"}
            </h1>
            <p className="hero-intro">
              {english ? "Ice cream sundaes, fresh fruit and coffee. Get a taste of our house specialties, one spoonful at a time." : "Copas de helado, fruta fresca y café. Los sabores de nuestra casa, desde la primera cucharada."}
            </p>
            <div className="hero-actions">
              <a className="scoop-button" href="#catalogo">
                {english ? "Browse the menu" : "Ver la carta"} <ArrowDown size={18} />
              </a>
              <a className="hero-secondary" href="#arma-tu-helado">
                {english ? "Build my sundae" : "Crear mi helado"} <ArrowUpRight size={16} />
              </a>
            </div>
          </div>
          <ParlorFilm english={english} />
        </section>
        <Suspense fallback={<CategoryStrip english={english} />}>
          <CatalogSections catalog={catalog} localized={localized} english={english} />
        </Suspense>
      </main>
      <Suspense fallback={null}><Footer catalog={localized} english={english} /></Suspense>
      <SupportAssistant english={english} />
    </div>
  );
}

async function Footer({ catalog, english }: { catalog: Promise<Catalog>; english: boolean }) {
  return <ParlorFooter store={(await catalog).store} english={english} />;
}

async function CatalogSections({ catalog: source, localized, english }: {
  catalog: Promise<Catalog>; localized: Promise<Catalog>; english: boolean;
}) {
  const [catalog, data] = await Promise.all([source, localized]);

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
        ivaRateBps={data.store.ivaRateBps}
        products={data.products}
        promotions={data.promotions}
        iceCreamOfTheDay={data.iceCreamOfTheDay}
      />
      <AlbumPreview english={english} />
      <ParlorVisit english={english} store={data.store} />
    </>
  );
}
