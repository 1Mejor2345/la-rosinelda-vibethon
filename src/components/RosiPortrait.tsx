"use client";

import Image from "next/image";
import portraits from "@/db/rosi-images.json";

export type RosiPose = keyof typeof portraits;

export function RosiPortrait({ pose, width, height, className, alt = "" }: {
  pose: RosiPose;
  width: number;
  height: number;
  className?: string;
  alt?: string;
}) {
  const local = `/brand/rosi-${pose}.webp`;
  return (
    <Image
      src={process.env.NODE_ENV === "production" ? portraits[pose] : local}
      alt={alt}
      width={width}
      height={height}
      className={className}
      unoptimized
      onError={event => {
        if (event.currentTarget.getAttribute("src") !== local) event.currentTarget.src = local;
      }}
    />
  );
}
