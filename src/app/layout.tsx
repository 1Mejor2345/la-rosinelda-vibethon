import { headers } from "next/headers";
import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { SITE_ORIGIN, SITE_NAME } from "@/lib/public-seo";
import { RouteProgressBar } from "@/components/RouteProgressBar";

const displayFontLatin = localFont({
  src: "../../public/fonts/MyriadPro-Bold-latin.woff2",
  variable: "--font-brand-latin",
  weight: "700",
  display: "swap",
  adjustFontFallback: false,
});

const displayFontFull = localFont({
  src: "../../public/fonts/MyriadPro-Bold.woff2",
  variable: "--font-brand-full",
  preload: false,
  // The common Latin glyphs have a smaller face. Reserve the full font for other scripts.
  declarations: [{
    prop: "unicode-range",
    value: "U+0100-024F,U+02C7-02DD,U+0370-052F,U+1E00-1EFF,U+2070-20BA,U+2113-212E,U+2202-2265,U+25CA,U+E000-F8FF,U+FB00-FB04",
  }],
  weight: "700",
  display: "swap",
});

const uiFont = localFont({
  src: "../../public/fonts/open-sans-latin.woff2",
  variable: "--font-ui",
  weight: "300 800",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: SITE_NAME,
  robots: { index: false, follow: false },
  verification: { google: "NgY2w5T5cLm4TEURpKKPyZ8PPSrtzCEAKfYOYKd-7tc" },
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
      className={`${displayFontLatin.variable} ${displayFontFull.variable} ${uiFont.variable} h-full antialiased`}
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
