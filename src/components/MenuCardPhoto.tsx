import type { ReactNode } from "react";
import { Play } from "lucide-react";
import type { GalleryProduct } from "./ProductDialog";
import { CatalogPhoto } from "./CatalogPhoto";
import styles from "./menu-preview.module.css";

export function productVideo(product: GalleryProduct) {
  return product.videoUrl || product.galleryMedia.find(item => item.kind === "video")?.url;
}

export function MenuVideoNote({ english }: { english: boolean }) {
  return <span hidden id="menu-video-note">{english ? "Includes video" : "Incluye video"}</span>;
}

export function MenuCardPhoto({ product, className, sizes, children }: {
  product: GalleryProduct; className: string; sizes: string; children?: ReactNode;
}) {
  return (
    <span className={className} aria-hidden="true">
      <CatalogPhoto src={product.imageUrl} alt={product.name} sizes={sizes} />
      {children}
      {productVideo(product) && <span className={styles.videoMark}>
        <Play size={12} fill="currentColor" strokeWidth={1.5} />
      </span>}
    </span>
  );
}
