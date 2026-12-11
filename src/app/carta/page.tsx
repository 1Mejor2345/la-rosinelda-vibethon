import { FullMenu } from "@/components/FullMenu";
import { publicMetadata } from "@/lib/public-seo";

export const dynamic = "force-dynamic";
export const metadata = publicMetadata("menu", "es");

export default function MenuPage() {
  return <FullMenu />;
}
