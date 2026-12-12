import { headers } from "next/headers";
import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { SITE_ORIGIN, SITE_NAME } from "@/lib/public-seo";
import { RouteProgressBar } from "@/components/RouteProgressBar";

const displayFont = localFont({
  src: "../../public/fonts/MyriadPro-Bold.woff2",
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
