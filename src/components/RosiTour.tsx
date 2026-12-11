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

function measureSpot(rect: DOMRect, width: number, height: number): Spot {
  const left = Math.max(5, Math.min(width - 25, rect.left - 4));
  const top = Math.max(5, Math.min(height - 25, rect.top - 4));
  const right = Math.min(width - 5, Math.max(left + 20, rect.right + 4));
  const bottom = Math.min(height - 5, Math.max(top + 20, rect.bottom + 4));
  return { left, top, width: right - left, height: bottom - top };
}

function renderSpot(element: HTMLElement, spot: Spot) {
  element.style.transform = `translate3d(${spot.left}px, ${spot.top}px, 0)`;
  element.style.width = `${spot.width}px`;
  element.style.height = `${spot.height}px`;
}

function scrollContainers(target: HTMLElement) {
  const containers = [];
  for (let el: HTMLElement | null = target.parentElement; el; el = el.parentElement) {
    if (el === document.scrollingElement || el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight) {
      containers.push({ el, x: el.scrollLeft, y: el.scrollTop });
    }
  }
  return containers;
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
  const halo = useRef<HTMLButtonElement>(null);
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
    const highlight = halo.current;
    const panel = card.current;
    const dialog = modal.current;
    if (!step || !highlight || !panel || !dialog) return;
    const target = findTarget(step.target);
    if (!target) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const viewport = () => ({ width: dialog.clientWidth, height: dialog.clientHeight });
    const getSpot = () => {
      const { width, height } = viewport();
      return measureSpot(target.getBoundingClientRect(), width, height);
    };
    const placePanel = (at: Spot) => {
      const { width, height } = viewport();
      const left = width < 761 ? (width - panel.offsetWidth) / 2 : width - panel.offsetWidth - 20;
      const low = height - panel.offsetHeight - 12;
      const overlaps = left < at.left + at.width + 10 && left + panel.offsetWidth > at.left - 10;
      const above = overlaps && low < at.top + at.height + 10 && at.top > height - at.top - at.height;
      panel.style.transform = `translate3d(${left}px, ${above ? 12 : low}px, 0)`;
    };

    // Measure the browser's destination, including nested scroll panes, before paint.
    // Moving the page and aperture on the same clock keeps the pointer on course.
    const scrollers = scrollContainers(target);
    const start = highlight.style.width ? highlight.getBoundingClientRect() : origin.current.focus?.getBoundingClientRect();
    const fixed = target.closest(".wr-sidebar, .help-launcher, [data-tour-fixed]");
    const rect = target.getBoundingClientRect();
    if (!fixed && (rect.top < 90 || rect.bottom > dialog.clientHeight * .66 || rect.left < 0 || rect.right > dialog.clientWidth)) {
      target.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
    }
    const destination = getSpot();
    const scrolls = scrollers.map(({ el, x, y }) => ({ el, x, y, dx: el.scrollLeft - x, dy: el.scrollTop - y }))
      .filter(({ dx, dy }) => dx || dy);
    const from = start?.width && start.height < dialog.clientHeight ? start : destination;
    const distance = Math.max(Math.hypot(destination.top - from.top, destination.left - from.left),
      ...scrolls.map(({ dx, dy }) => Math.hypot(dx, dy)));
    const duration = motion.matches ? 0 : Math.min(920, 320 + Math.sqrt(distance) * 12);
    placePanel(destination);
    let traveling = duration > 0;
    let frame = 0;
    const settle = () => {
      traveling = false;
      delete dialog.dataset.traveling;
      const at = getSpot();
      renderSpot(highlight, at);
      placePanel(at);
    };
    const move = (progress: number) => {
      for (const { el, x, y, dx, dy } of scrolls) {
        el.scrollTo({ left: x + dx * progress, top: y + dy * progress, behavior: "instant" });
      }
      renderSpot(highlight, {
        left: from.left + (destination.left - from.left) * progress,
        top: from.top + (destination.top - from.top) * progress,
        width: from.width + (destination.width - from.width) * progress,
        height: from.height + (destination.height - from.height) * progress,
      });
    };
    if (traveling) {
      dialog.dataset.traveling = "true";
      move(0);
      const began = performance.now();
      const animate = (now: number) => {
        if (!dialog.open) return;
        const t = motion.matches ? 1 : Math.min(1, (now - began) / duration);
        move(t * t * (3 - 2 * t));
        if (t < 1) frame = requestAnimationFrame(animate);
        else settle();
      };
      frame = requestAnimationFrame(animate);
    } else settle();
    const track = () => { if (!traveling && dialog.open) settle(); };
    const observer = new ResizeObserver(track);
    observer.observe(target);
    observer.observe(panel);
    observer.observe(document.body);
    window.addEventListener("resize", track);
    window.addEventListener("scroll", track, true);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", track);
      window.removeEventListener("scroll", track, true);
      delete dialog.dataset.traveling;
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
    const previous = origin.current;
    const focus = previous.focus?.getClientRects().length && previous.focus !== document.body
      ? previous.focus : launch.current;
    focus?.focus({ preventScroll: true });
    window.scrollTo({ left: previous.x, top: previous.y, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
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
            <button ref={halo} type="button" className="rosi-tour-spot"
              aria-label={english ? "Advance at the highlighted spot" : "Avanzar desde la zona iluminada"}
              onClick={advance}>
              <MousePointer2 className="rosi-tour-pointer" size={27} aria-hidden="true" />
            </button>
            <div ref={card} className="rosi-tour-card">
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
