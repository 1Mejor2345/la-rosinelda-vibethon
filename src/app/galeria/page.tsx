import { AlbumPage } from "@/components/AlbumPage";
import { publicMetadata } from "@/lib/public-seo";

export const metadata = publicMetadata("gallery", "es");

export default async function Gallery({ searchParams }: { searchParams: Promise<{ pieza?: string }> }) {
  return <AlbumPage initialId={(await searchParams).pieza} />;
}
