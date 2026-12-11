import { StorefrontPage } from "@/components/StorefrontPage";
import { publicMetadata } from "@/lib/public-seo";

export const dynamic = "force-dynamic";
export const metadata = publicMetadata("home", "en");

export default function EnglishPage() {
  return <StorefrontPage english />;
}
