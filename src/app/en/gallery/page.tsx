import { AlbumPage } from "@/components/AlbumPage";
import { publicMetadata } from "@/lib/public-seo";

export const metadata = publicMetadata("gallery", "en");

export default async function EnglishGallery({ searchParams }: { searchParams: Promise<{ pieza?: string }> }) {
  return <AlbumPage english initialId={(await searchParams).pieza} />;
}
