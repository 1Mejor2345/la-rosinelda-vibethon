import Image from "next/image";
import "./rosinelda-logo.css";

interface LogoProps {
  variant?: "auto" | "reverse";
  size?: "sm" | "md" | "lg";
  className?: string;
  alt?: string;
}

export function RosineldaLogo({ variant = "auto", size = "md", className = "", alt = "La Rosinelda" }: LogoProps) {
  return (
    <Image
      src="/brand/rosinelda-firma.svg"
      width={270}
      height={76}
      alt={alt}
      loading="eager"
      unoptimized
      className={`rosinelda-signature rosinelda-signature--${variant} rosinelda-signature--${size} ${className}`.trim()}
    />
  );
}
