"use client";

import { useState, type ReactNode } from "react";
import { ChevronUp, Play } from "lucide-react";
import styles from "./product-film.module.css";

export function ProductFilm({ url, slug, name, english = false, children }: {
  url: string; slug: string; name: string; english?: boolean; children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [source, setSource] = useState<string | null>(url);
  const backup = "/escenas/productos/" + encodeURIComponent(slug) + ".mp4";
  return (
    <figure className={styles.film} data-cover={children ? "" : undefined}>
      {children}
      <details name="product-films" onToggle={event => {
        const expanded = event.currentTarget.open;
        setOpen(expanded);
        if (!expanded) setSource(url);
      }}>
        <summary>
          <Play size={15} aria-hidden="true" className={styles.closed} />
          <ChevronUp size={16} aria-hidden="true" className={styles.open} />
          <span className={styles.closed}>{english ? "Watch video" : "Ver video"}</span>
          <span className={styles.open}>{english ? "Close video" : "Cerrar video"}</span>
          <span className="sr-only">{": " + name}</span>
        </summary>
        {open && (source ? (
          <video src={source} width={800} height={450} controls autoPlay muted playsInline preload="none"
            aria-label={(english ? "Silent video of " : "Video sin sonido de ") + name}
            onError={() => setSource(source === backup ? null : backup)} />
        ) : <p role="status">{english ? "The video is unavailable." : "El video no está disponible."}</p>)}
      </details>
    </figure>
  );
}
