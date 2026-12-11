"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import Image from "next/image";

const archive =
  "https://ksfqqygte5j5jk6b.public.blob.vercel-storage.com/rosinelda/escenas/";
const localFilm = "/escenas/vitrina.mp4";
const localStill = "/escenas/vitrina.webp";

export function ParlorFilm() {
  const film = useRef<HTMLVideoElement>(null);
  const manuallyPaused = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [started, setStarted] = useState(false);
  const [source, setSource] = useState(
    process.env.NODE_ENV === "production"
      ? archive + "vitrina-69e2c4bf9fe3.mp4"
      : localFilm,
  );
  const [still, setStill] = useState(
    process.env.NODE_ENV === "production"
      ? archive + "vitrina-3b3364c43a4e.webp"
      : localStill,
  );

  useEffect(() => {
    const video = film.current;
    if (!video) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (
      navigator as Navigator & { connection?: { saveData?: boolean } }
    ).connection;
    let visible = false;
    function sync() {
      if (!video) return;
      if (
        visible &&
        !document.hidden &&
        !motion.matches &&
        !connection?.saveData &&
        !manuallyPaused.current
      ) {
        void video.play().catch(() => {});
      } else {
        video.pause();
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(video);
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      video.pause();
    };
  }, [source]);

  function toggle() {
    const video = film.current;
    if (!video) return;
    manuallyPaused.current = !video.paused;
    if (video.paused) void video.play().catch(() => {});
    else video.pause();
  }

  return (
    <div className="counter-film">
      <video
        ref={film}
        muted
        playsInline
        loop
        preload="none"
        width={1200}
        height={1000}
        src={source}
        aria-label="Detalles de las copas y la fruta de La Rosinelda, sin sonido"
        onPlaying={() => {
          setPlaying(true);
          setStarted(true);
        }}
        onPause={() => setPlaying(false)}
        onError={() => {
          setStarted(false);
          if (source !== localFilm) setSource(localFilm);
          else setFailed(true);
        }}
        onTimeUpdate={(e) => {
          const video = e.currentTarget;
          if (video.duration)
            video.parentElement?.style.setProperty(
              "--film-position",
              String(video.currentTime / video.duration),
            );
        }}
      />
      {!started && (
        <Image
          fill
          unoptimized
          loading="eager"
          fetchPriority="high"
          className="film-still"
          src={still}
          alt="Copa Rosinelda con helado artesanal y fruta"
          onError={() => setStill(localStill)}
        />
      )}
      <span className="year-seal">
        <small>Desde</small>
        <b>1988</b>
      </span>
      {!failed && (
        <button
          type="button"
          className="film-control"
          aria-label={playing ? "Pausar video" : "Reproducir video"}
          onClick={toggle}
        >
          {playing ? (
            <Pause size={15} fill="currentColor" />
          ) : (
            <Play size={15} fill="currentColor" />
          )}
          <span>{playing ? "Pausar" : "Reproducir"}</span>
          <i aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
