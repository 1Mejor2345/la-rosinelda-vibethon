import type { Metadata } from "next";

export const SITE_ORIGIN = "https://la-rosinelda.vercel.app";
export const SITE_NAME = "La Rosinelda";
export const SUNDAE_IMAGE = SITE_ORIGIN + "/images/products/copa_rosinelda.webp";
export const publicPages = {
  home: { es: "/", en: "/en" },
  menu: { es: "/carta", en: "/en/menu" },
  gallery: { es: "/galeria", en: "/en/gallery" },
} as const;

const copy = {
  home: {
    es: ["La Rosinelda | Heladería, frutería y cafetería en Ibarra", "Descubre las copas de helado, la fruta fresca y el café de La Rosinelda en Ibarra desde 1988. Consulta la carta, las promociones, el horario y cómo llegar."],
    en: ["La Rosinelda | Ice cream, fresh fruit and coffee in Ibarra", "Explore the sundaes, fresh fruit and coffee at La Rosinelda in Ibarra, Ecuador, since 1988. Browse the menu, check specials and opening hours, or get directions."],
  },
  menu: {
    es: ["Carta de helados y precios | La Rosinelda, Ibarra", "Consulta los precios de la Copa Rosinelda, los conos artesanales y los waffles con helado. Explora los sabores, bebidas y postres de nuestra heladería en Ibarra."],
    en: ["Ice cream menu and prices | La Rosinelda, Ibarra", "See prices for the Rosinelda sundae, waffle cones and waffles with ice cream. Explore flavors, drinks and desserts at our ice cream shop in Ibarra, Ecuador."],
  },
  gallery: {
    es: ["Entre cucharadas | El álbum de La Rosinelda en Ibarra", "Explora las portadas originales, fotografías y videos de La Rosinelda. Una mirada a las copas, postres y bebidas de la heladería de Ibarra."],
    en: ["Between scoops | The La Rosinelda album in Ibarra", "Explore the original posters, photographs and films of La Rosinelda, featuring the sundaes, desserts and drinks from our ice cream shop in Ibarra."],
  },
};

export function publicMetadata(page: keyof typeof publicPages, language: "es" | "en"): Metadata {
  const paths = publicPages[page];
  const [title, description] = copy[page][language];
  const spanish = language === "es";
  const image = {
    url: SUNDAE_IMAGE, width: 1400, height: 785,
    alt: spanish ? "Copa Rosinelda con helado y fruta fresca" : "The Rosinelda sundae with ice cream and fresh fruit",
  };
  return {
    title: { absolute: title }, description,
    robots: { index: true, follow: true, "max-image-preview": "large" },
    alternates: { canonical: paths[language], languages: { ...paths, "x-default": paths.es } },
    openGraph: {
      type: "website", siteName: SITE_NAME, url: paths[language], title, description,
      locale: spanish ? "es_EC" : "en_US", alternateLocale: spanish ? "en_US" : "es_EC", images: [image],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}
