import { headers } from "next/headers";
import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import blobUrls from "@/db/blob-urls.json";
import { RouteProgressBar } from "@/components/RouteProgressBar";

const displayFont = localFont({
  src: "../../public/fonts/MyriadPro-Bold.otf",
  variable: "--font-display",
  weight: "700",
  display: "swap",
});

const uiFont = localFont({
  src: "../../public/fonts/open-sans-latin.woff2",
  variable: "--font-ui",
  weight: "300 800",
  display: "swap",
});

const heroImage =
  (blobUrls as Record<string, string>)["copa_rosinelda.webp"] ||
  "https://la-rosinelda.vercel.app/images/products/copa_rosinelda.webp";

export const metadata: Metadata = {
  metadataBase: new URL("https://la-rosinelda.vercel.app"),
  title: {
    default: "La Rosinelda · Heladería, Frutería y Cafetería en Ibarra desde 1988",
    template: "%s · La Rosinelda Ibarra",
  },
  description:
    "Heladería, frutería y cafetería tradicional de Ibarra, Ecuador desde 1988. Helados artesanales y de paila, Copa Rosinelda, ensaladas de frutas y café pasado en Calle Bartolomé García 3-45 y Av. Teodoro Gómez de la Torre.",
  keywords: [
    "La Rosinelda",
    "Heladería Ibarra",
    "Helados de paila Ibarra",
    "Frutería Ibarra",
    "Cafetería Ibarra",
    "Copa Rosinelda",
    "Ensalada de frutas Ibarra",
    "Imbabura Ecuador",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "es_EC",
    url: "https://la-rosinelda.vercel.app",
    siteName: "La Rosinelda · Ibarra",
    title: "La Rosinelda · Heladería, Frutería y Cafetería en Ibarra desde 1988",
    description:
      "Tradición heladera en Ibarra desde 1988. Copas, conos, helados artesanales, fruta fresca y cafetería en Bartolomé García 3-45 y Av. Teodoro Gómez de la Torre.",
    images: [
      {
        url: heroImage,
        width: 1400,
        height: 785,
        alt: "Copa Rosinelda con helado y fruta fresca en Ibarra",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "La Rosinelda · Heladería, Frutería y Cafetería en Ibarra desde 1988",
    description:
      "Helados artesanales, ensaladas de frutas y cafetería tradicional en el corazón de Ibarra desde 1988.",
    images: [heroImage],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const language = (await headers()).get("x-rosinelda-language") === "en" ? "en" : "es";
  return (
    <html
      lang={language}
      data-scroll-behavior="smooth"
      className={`${displayFont.variable} ${uiFont.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <meta name="color-scheme" content="light dark" />
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var m=localStorage.getItem("color-scheme");if(m==="light"||m==="dark"){document.querySelector('meta[name="color-scheme"]').content=m;}}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col">
        <RouteProgressBar />
        {children}
      </body>
    </html>
  );
}
