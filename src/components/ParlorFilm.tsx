"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import Image from "next/image";

const archive =
  "https://ksfqqygte5j5jk6b.public.blob.vercel-storage.com/rosinelda/escenas/";
const localFilm = "/escenas/vitrina.mp4";
const localStill = "/escenas/vitrina.webp";

export function ParlorFilm({ english = false }: { english?: boolean }) {
  const film = useRef<HTMLVideoElement>(null);
  const playbackChoice = useRef<"play" | "pause" | null>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [started, setStarted] = useState(false);
  const [source, setSource] = useState(
    process.env.NODE_ENV === "production"
      ? archive + "vitrina-42f6bc56996f.mp4"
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
        (playbackChoice.current === "play" ||
          (playbackChoice.current === null && !motion.matches && !connection?.saveData))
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
    const followPreference = () => {
      playbackChoice.current = null;
      sync();
    };
    motion.addEventListener("change", followPreference);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", followPreference);
      document.removeEventListener("visibilitychange", sync);
      video.pause();
    };
  }, [source]);

  function toggle() {
    const video = film.current;
    if (!video) return;
    playbackChoice.current = video.paused ? "play" : "pause";
    if (video.paused) void video.play().catch(() => {});
    else video.pause();
  }

  const playLabel = playing
    ? (english ? "Pause video" : "Pausar video")
    : (english ? "Play video" : "Reproducir video");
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
        aria-label={english ? "Rosinelda sundae, affogato, banana split, slush, waffle, fruit crepe, strawberries and cream, and Copa Amor. Silent film." : "Copa Rosinelda, affogato, banana split, granizado, waffle, crepe de frutas, fresas con crema y Copa Amor. Video sin sonido."}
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
      />
      {!started && (
        <Image
          fill
          unoptimized
          loading="eager"
          fetchPriority="high"
          className="film-still"
          src={still}
          alt={english ? "Rosinelda sundae with ice cream and fruit" : "Copa Rosinelda con helado artesanal y fruta"}
          onError={() => setStill(localStill)}
        />
      )}
      <span className="year-seal">
        <Image src="/brand/rosinelda_logo_Color.svg" width={90} height={94} unoptimized
          alt={english ? "La Rosinelda, since 1988" : "La Rosinelda, desde 1988"} />
      </span>
      {!failed && (
        <button
          type="button"
          className="film-control"
          aria-label={playLabel}
          data-paused={started && !playing}
          data-playing={playing}
          onClick={toggle}
        >
          <span className="film-control-label" aria-hidden="true">
            {playing ? <Pause size={14} /> : <Play size={14} />}
            {playLabel}
          </span>
        </button>
      )}
    </div>
  );
}
