import { FullMenu } from "@/components/FullMenu";
import { publicMetadata } from "@/lib/public-seo";

export const dynamic = "force-dynamic";
export const metadata = publicMetadata("menu", "en");

export default function EnglishMenuPage() {
  return <FullMenu english />;
}
