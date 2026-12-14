"use client";

import { useEffect, useRef, useState } from "react";
import { Play, Pause } from "lucide-react";
import styles from "./product-film.module.css";

export function ProductFilm({ url, backup, poster, name, english, onUnavailable }: {
  url: string; backup?: string; poster: string; name: string; english: boolean; onUnavailable: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  // This player only mounts inside a product dialog that the visitor has opened.
  const [autoplay, setAutoplay] = useState(() => !matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    // A failed request can finish while React is still preparing the dialog.
    // Start the load only once the player and its error handler are mounted.
    if (video.current) video.current.src = url;
  }, [url]);
  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    function followMotion() {
      setAutoplay(!motion.matches);
      if (motion.matches) video.current?.pause();
    }
    motion.addEventListener("change", followMotion);
    return () => motion.removeEventListener("change", followMotion);
  }, []);

  function togglePlayback() {
    const player = video.current;
    if (!player) return;
    if (player.paused) {
      setAutoplay(true);
      void player.play().catch(() => setPlaying(false));
    } else {
      setAutoplay(false);
      player.pause();
    }
  }

  return (
    <>
      <video ref={video} poster={poster} width={800} height={450} autoPlay={autoplay} muted
        loop playsInline preload={autoplay ? "auto" : "none"} aria-label={(english ? "Silent video of " : "Video sin sonido de ") + name}
        onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onError={event => {
          const player = event.currentTarget;
          if (backup && player.getAttribute("src") !== backup) player.src = backup;
          else onUnavailable();
        }} />
      <button type="button" className={styles.playback} onClick={togglePlayback}
        aria-label={playing ? (english ? "Pause video" : "Pausar video") : (english ? "Play video" : "Reproducir video")}>
        {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
      </button>
    </>
  );
}
