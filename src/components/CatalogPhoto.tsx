"use client";

import Image from "next/image";
import { useState, type CSSProperties } from "react";
import blobs from "@/db/blob-urls.json";

const localPhotos = new Map(
  Object.entries(blobs).map(([name, url]) => [url, "/images/products/" + name]),
);

export function CatalogPhoto({
  src, alt = "", sizes, loading = "lazy", style,
}: {
  src: string;
  alt?: string;
  sizes: string;
  loading?: "eager" | "lazy";
  style?: CSSProperties;
}) {
  const [failedSrc, setFailedSrc] = useState<string>();
  const bundled = localPhotos.get(src);
  const useBackup = failedSrc === src;
  const canResize = src.startsWith("/images/products/") ||
    /^https:\/\/[\w-]+\.public\.blob\.vercel-storage\.com\//i.test(src);
  return (
    <Image
      src={useBackup ? bundled ?? src : src}
      alt={alt}
      width={1400}
      height={785}
      loading={loading}
      sizes={loading === "lazy" ? "auto, " + sizes : sizes}
      style={style}
      unoptimized={useBackup || !canResize}
      onError={() => setFailedSrc(src)}
    />
  );
}
