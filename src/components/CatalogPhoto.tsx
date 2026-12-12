"use client";

import Image from "next/image";
import { useCallback, useState, type CSSProperties } from "react";
import blobs from "@/db/blob-urls.json";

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
  const archiveFile = src.split(/[?#]/, 1)[0].split("/rosinelda/products/")[1];
  const bundled = archiveFile && Object.hasOwn(blobs, archiveFile) ? "/images/products/" + archiveFile : undefined;
  const useBackup = failedSrc === src;
  const canResize = src.startsWith("/images/products/") ||
    /^https:\/\/[\w-]+\.public\.blob\.vercel-storage\.com\//i.test(src);
  const checkOnMount = useCallback((image: HTMLImageElement | null) => {
    // A responsive source may have already failed before React attached onError.
    if (image?.currentSrc && image.complete && image.naturalWidth === 0) setFailedSrc(src);
  }, [src]);
  return (
    <Image
      ref={checkOnMount}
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
