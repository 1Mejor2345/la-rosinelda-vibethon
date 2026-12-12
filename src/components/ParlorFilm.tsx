"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import Image from "next/image";
import seal from "@/assets/rosinelda-sello.webp";

const cover = new URL("../assets/vitrina.avif", import.meta.url).pathname;
const archive =
  "https://ksfqqygte5j5jk6b.public.blob.vercel-storage.com/rosinelda/escenas/";
const localStill = "/escenas/vitrina.webp";

export function ParlorFilm({ english = false }: { english?: boolean }) {
  const film = useRef<HTMLVideoElement>(null);
  const playbackChoice = useRef<"play" | "pause" | null>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [started, setStarted] = useState(false);
  const [still, setStill] = useState(cover);
  const checkCover = useCallback((image: HTMLImageElement | null) => {
    if (image?.currentSrc && image.complete && image.naturalWidth === 0) setStill(localStill);
  }, []);

  useEffect(() => {
    const video = film.current;
    if (!video) return;
    // Select once, so rotating a phone never restarts a running film.
    const compact = window.matchMedia("(max-width: 760px), (max-width: 1024px) and (pointer: coarse)").matches;
    const localFilm = compact ? "/escenas/vitrina-movil.mp4" : "/escenas/vitrina.mp4";
    const hostedFilm = archive + (compact ? "vitrina-movil-46eb5f0c4bc6.mp4" : "vitrina-90256d0fc883.mp4");
    video.src = process.env.NODE_ENV === "production" ? hostedFilm : localFilm;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (
      navigator as Navigator & { connection?: { saveData?: boolean } }
    ).connection;
    let visible = false;
    let coverReady = false;
    let frame = 0;
    function sync() {
      if (!video) return;
      if (
        visible &&
        !document.hidden &&
        (playbackChoice.current === "play" ||
          (playbackChoice.current === null && coverReady && !motion.matches && !connection?.saveData))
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
    // Give the eager cover a paint before the much larger film can use the network.
    function afterLoad() {
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => {
          coverReady = true;
          sync();
        });
      });
    }
    if (document.readyState === "complete") afterLoad();
    else window.addEventListener("load", afterLoad, { once: true });
    const followPreference = () => {
      playbackChoice.current = null;
      sync();
    };
    function recoverFilm() {
      if (!video) return;
      setStarted(false);
      setPlaying(false);
      if (video.getAttribute("src") === localFilm) {
        setFailed(true);
        return;
      }
      video.src = localFilm;
      sync();
    }
    video.addEventListener("error", recoverFilm);
    motion.addEventListener("change", followPreference);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      window.removeEventListener("load", afterLoad);
      cancelAnimationFrame(frame);
      video.removeEventListener("error", recoverFilm);
      motion.removeEventListener("change", followPreference);
      document.removeEventListener("visibilitychange", sync);
      video.pause();
    };
  }, []);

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
        width={1024}
        height={768}
        aria-label={english ? "Rosinelda sundae, iced latte, banana split, slush, waffle with ice cream, fruit crêpe, strawberries and cream, and Copa Amor. Silent film." : "Copa Rosinelda, latte frío, banana split, granizado, waffle con helado, crepe de frutas, fresas con crema y Copa Amor. Video sin sonido."}
        onPlaying={() => {
          setPlaying(true);
          setStarted(true);
        }}
        onPause={() => setPlaying(false)}
      />
      {!started && (
        <Image
          ref={checkCover}
          fill
          unoptimized
          preload
          fetchPriority="high"
          className="film-still"
          style={{ objectPosition: "50% 5%" }}
          src={still}
          alt={english ? "Rosinelda sundae with ice cream and fruit" : "Copa Rosinelda con helado artesanal y fruta"}
          onError={() => setStill(localStill)}
        />
      )}
      <span className="year-seal">
        <Image src={seal} width={90} height={94} unoptimized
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
