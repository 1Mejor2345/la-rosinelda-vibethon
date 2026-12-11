"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowLeft, ArrowRight, Check, MousePointer2, Pause, Play, X } from "lucide-react";
import { stepsForStaff, storefrontSteps, type TourStep } from "./rosi-tour-steps";
import { RosiPortrait } from "./RosiPortrait";
import "./rosi-tour.css";

type Props = { area: "public" | "staff"; english?: boolean; path?: string };
type Spot = { left: number; top: number; width: number; height: number };
const subscribe = () => () => {};

function findTarget(selector: string) {
  return [...document.querySelectorAll<HTMLElement>(selector)].find(element =>
    element.getClientRects().length && getComputedStyle(element).visibility !== "hidden",
  );
}

export function RosiTour({ area, english = false, path = "" }: Props) {
  const descriptionId = useId();
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  const modal = useRef<HTMLDialogElement>(null);
  const launch = useRef<HTMLButtonElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const origin = useRef({ x: 0, y: 0, focus: null as HTMLElement | null });
  const [steps, setSteps] = useState<TourStep[]>([]);
  const [index, setIndex] = useState(0);
  const [automatic, setAutomatic] = useState(false);
  const [spot, setSpot] = useState<Spot | null>(null);
  const [placement, setPlacement] = useState({ left: 12, top: 12 });
  const step = steps[index];
  const last = index === steps.length - 1;
  const label = english ? "Rosi’s guide" : "Guía de Rosi";

  const start = useCallback(() => {
    const dialog = modal.current;
    if (!dialog || dialog.open) return;
    origin.current = { x: scrollX, y: scrollY, focus: document.activeElement as HTMLElement };
    dialog.showModal();
    const candidates = area === "public" ? storefrontSteps : stepsForStaff(path);
    const available = candidates.filter(item => findTarget(item.target));
    if (!available.length) { dialog.close(); return; }
    setIndex(0);
    setAutomatic(false);
    setSteps(available);
  }, [area, path]);

  useEffect(() => {
    if (area !== "public") return;
    window.addEventListener("rosi:tour", start);
    return () => window.removeEventListener("rosi:tour", start);
  }, [area, start]);

  useLayoutEffect(() => {
    if (!step || !card.current) return;
    const target = findTarget(step.target);
    if (!target) return;
    // Keep fixed controls in place. Center the others so the guide can sit beside them.
    if (!target.closest(".wr-sidebar, .help-launcher, [data-tour-fixed]"))
      target.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
    function track() {
      const element = findTarget(step.target);
      if (!element || !card.current) return;
      const rect = element.getBoundingClientRect();
      const width = document.documentElement.clientWidth;
      const height = modal.current?.clientHeight ?? window.innerHeight;
      const left = Math.max(5, Math.min(width - 25, rect.left - 4));
      const top = Math.max(5, Math.min(height - 25, rect.top - 4));
      const right = Math.min(width - 5, Math.max(left + 20, rect.right + 4));
      const bottom = Math.min(height - 5, Math.max(top + 20, rect.bottom + 4));
      setSpot({ left, top, width: right - left, height: bottom - top });
      const panel = card.current.getBoundingClientRect();
      const fitsBelow = height - bottom >= panel.height + 24;
      const alignBelow = fitsBelow || top < height - bottom;
      setPlacement({
        left: Math.max(8, Math.min(width - panel.width - 8, left + (right - left - panel.width) / 2)),
        top: Math.max(8, Math.min(height - panel.height - 8, alignBelow ? bottom + 16 : top - panel.height - 16)),
      });
    }
    track();
    const observer = new ResizeObserver(track);
    observer.observe(target);
    observer.observe(card.current);
    window.addEventListener("resize", track);
    window.addEventListener("scroll", track, true);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", track);
      window.removeEventListener("scroll", track, true);
    };
  }, [step]);

  const active = steps.length > 0;
  useEffect(() => {
    if (active) nextButton.current?.focus({ preventScroll: true });
  }, [active]);

  useEffect(() => {
    if (!automatic || !active) return;
    const stopWhenHidden = () => { if (document.hidden) setAutomatic(false); };
    document.addEventListener("visibilitychange", stopWhenHidden);
    const timer = window.setTimeout(() => {
      if (index + 1 < steps.length) setIndex(index + 1);
      if (index + 2 >= steps.length) setAutomatic(false);
    }, 5200);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", stopWhenHidden);
    };
  }, [automatic, active, index, steps.length]);

  function restore() {
    setSteps([]);
    setAutomatic(false);
    setSpot(null);
    const previous = origin.current;
    const focus = previous.focus?.getClientRects().length && previous.focus !== document.body
      ? previous.focus : launch.current;
    focus?.focus({ preventScroll: true });
    window.scrollTo({ left: previous.x, top: previous.y, behavior: "instant" });
  }

  function advance() {
    setAutomatic(false);
    if (last) modal.current?.close();
    else setIndex(index + 1);
  }

  return (
    <>
      <button type="button" className="rosi-guide-launch" ref={launch} disabled={!hydrated} aria-haspopup="dialog" onClick={start}>
        <RosiPortrait pose="gatita" width={32} height={32} alt="" />
        {label}
      </button>
      <dialog ref={modal} className="rosi-tour-dialog" aria-label={label} aria-describedby={step ? descriptionId : undefined} onClose={restore}
        onKeyDown={event => {
          if (event.key === "ArrowRight" && !last) { event.preventDefault(); advance(); }
          if (event.key === "ArrowLeft" && index > 0) { event.preventDefault(); setAutomatic(false); setIndex(index - 1); }
        }}>
        {step && (
          <>
            {spot && <button type="button" className="rosi-tour-spot" style={spot}
              aria-label={english ? "Advance at the highlighted spot" : "Avanzar desde la zona iluminada"}
              onClick={advance}>
              <MousePointer2 className="rosi-tour-pointer" size={27} aria-hidden="true" />
            </button>}
            <div ref={card} className="rosi-tour-card" style={placement}>
              <div className="rosi-tour-top">
                <span>{label} <b aria-hidden="true">·</b> {index + 1}/{steps.length}</span>
                <button type="button" onClick={() => modal.current?.close()}>
                  {english ? "Skip" : "Saltar"} <X size={14} aria-hidden="true" />
                </button>
              </div>
              <div className="rosi-tour-caption" aria-live="polite" aria-atomic="true">
                <RosiPortrait key={step.face} pose={step.face} alt="" width={80} height={88} />
                <p id={descriptionId}><span className="sr-only">{english ? "Step" : "Paso"} {index + 1}. </span>{english ? step.en ?? step.es : step.es}</p>
              </div>
              <div className="rosi-tour-actions">
                <button type="button" disabled={last} aria-pressed={automatic} className="rosi-tour-auto"
                  aria-label={english ? "Automatic tour" : "Guía automática"} onClick={() => setAutomatic(!automatic)}>
                  {automatic ? <Pause size={15} /> : <Play size={15} />}
                  {automatic ? (english ? "Pause" : "Pausar") : "Auto"}
                </button>
                <button type="button" disabled={!index} aria-label={english ? "Previous step" : "Paso anterior"}
                  onClick={() => { setAutomatic(false); setIndex(index - 1); }}><ArrowLeft size={18} /></button>
                <button ref={nextButton} type="button" className="rosi-tour-next" onClick={advance}>
                  {last ? (english ? "Finish" : "Terminar") : (english ? "Next" : "Siguiente")}
                  {last ? <Check size={16} /> : <ArrowRight size={16} />}
                </button>
              </div>
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
