"use client";

import { useEffect, useEffectEvent, useRef } from "react";

interface FilmProps {
  product: string;
  label: string;
  playing: boolean;
  shown: boolean;
  outgoing: boolean;
  onReady: () => void;
  onEnded: () => void;
  onFailed: () => void;
}

// A queued film can buffer while hidden. Only reveal it once playback actually starts.
export function ParlorFilm({product, label, playing, shown, outgoing, onReady, onEnded, onFailed}: FilmProps) {
  const film = useRef<HTMLVideoElement>(null);
  const fail = useEffectEvent(onFailed);
  useEffect(() => {
    const video = film.current;
    if (!video || !playing) return;
    let live = true;
    video.play().catch(() => { if (live) fail(); });
    return () => { live = false; video.pause(); };
  }, [playing]);

  return (
    <div className="house-shot" data-product={product} data-outgoing={outgoing || undefined} aria-hidden={!shown}>
      <video ref={film} muted playsInline preload="auto" width={960} height={960}
        className="house-clip" data-product={product} data-ready={shown || undefined}
        aria-label={label} src={"/escenas/primer-plano/" + product + ".mp4"}
        onPlaying={onReady} onEnded={onEnded} onError={onFailed} />
    </div>
  );
}
