import { StorefrontPage } from "@/components/StorefrontPage";

export const dynamic = "force-dynamic";
export const metadata = { alternates: { canonical: "/", languages: { es: "/", en: "/en" } } };

export default function HomePage() {
  return <StorefrontPage />;
}
