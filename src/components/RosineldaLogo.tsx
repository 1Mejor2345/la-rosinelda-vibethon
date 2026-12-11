import "./rosinelda-logo.css";

interface LogoProps {
  variant?: "auto" | "reverse";
  size?: "sm" | "md" | "lg";
  className?: string;
  alt?: string;
}

export function RosineldaLogo({ variant = "auto", size = "md", className = "", alt = "La Rosinelda" }: LogoProps) {
  return (
    <svg
      viewBox="0 0 270 76"
      width="154"
      height="43"
      role={alt ? "img" : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
      focusable="false"
      className={`rosinelda-signature rosinelda-signature--${variant} rosinelda-signature--${size} ${className}`.trim()}
    >
      <use href="/brand/rosinelda-firma.svg#firma" />
    </svg>
  );
}
