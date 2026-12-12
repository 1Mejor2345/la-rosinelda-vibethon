"use client";

import Image from "next/image";
import portraits from "@/db/rosi-images.json";
import avatar from "@/assets/rosi-avatar.webp";

export type RosiPose = keyof typeof portraits;

export function RosiPortrait({ pose, width, height, className, alt = "" }: {
  pose: RosiPose;
  width: number;
  height: number;
  className?: string;
  alt?: string;
}) {
  const local = `/brand/rosi-${pose}.webp`;
  const source = pose === "gatita" && width <= 44
    ? avatar.src
    : process.env.NODE_ENV === "production" ? portraits[pose] : local;
  return (
    <Image
      src={source}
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
