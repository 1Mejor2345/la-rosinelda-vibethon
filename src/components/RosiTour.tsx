"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowLeft, ArrowRight, Check, MousePointer2, MoveVertical, Pause, Play, X } from "lucide-react";
import { pickupSteps, stepsForStaff, storefrontSteps, type TourStep } from "./rosi-tour-steps";
import { RosiPortrait } from "./RosiPortrait";
import "./rosi-tour.css";

type Props = { area: "public" | "staff" | "pickup"; english?: boolean; path?: string; onFinish?: () => void };
type Spot = { left: number; top: number; width: number; height: number };
const subscribe = () => () => {};

function findTarget(selector: string) {
  return [...document.querySelectorAll<HTMLElement>(selector)].find(element =>
    element.getClientRects().length && getComputedStyle(element).visibility !== "hidden",
  );
}

function measureSpot(rect: DOMRect, width: number, minY: number, maxY: number): Spot {
  const left = Math.max(5, Math.min(width - 25, rect.left - 4));
  const top = Math.max(minY, Math.min(maxY - 20, rect.top - 4));
  const right = Math.min(width - 5, Math.max(left + 20, rect.right + 4));
  const bottom = Math.min(maxY, Math.max(top + 20, rect.bottom + 4));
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

export function RosiTour({ area, english = false, path = "", onFinish }: Props) {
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
    // A native modal would make the real checkout fields inert, even inside the spotlight.
    if (area === "pickup") dialog.show();
    else dialog.showModal();
    const candidates = area === "pickup" ? pickupSteps : area === "public" ? storefrontSteps : stepsForStaff(path);
    const available = candidates.filter(item => findTarget(item.target));
    if (!available.length) { dialog.close(); return; }
    setIndex(0);
    setAutomatic(false);
    setSteps(available);
  }, [area, path]);

  const attachDialog = useCallback((element: HTMLDialogElement | null) => {
    modal.current = element;
    if (element && area !== "staff") start();
  }, [area, start]);

  useLayoutEffect(() => {
    const dialog = modal.current;
    if (area !== "pickup" || !step || !dialog) return;
    const field = step.editable ? findTarget(step.target) : undefined;
    // Leave only the coach and the current editable control reachable by touch or Tab.
    const muted: HTMLElement[] = [];
    function lockSiblings(root: HTMLElement) {
      for (const child of root.children) {
        if (!(child instanceof HTMLElement) || child.inert || child === field || child === dialog) continue;
        if (child.contains(dialog) || (field && child.contains(field))) lockSiblings(child);
        else { child.inert = true; muted.push(child); }
      }
    }
    lockSiblings(document.body);
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); dialog.close(); }
    };
    const pause = () => setAutomatic(false);
    field?.addEventListener("focusin", pause);
    document.addEventListener("keydown", escape);
    return () => {
      for (const element of muted) element.inert = false;
      field?.removeEventListener("focusin", pause);
      document.removeEventListener("keydown", escape);
    };
  }, [area, step]);

  useLayoutEffect(() => {
    const highlight = halo.current;
    const panel = card.current;
    const dialog = modal.current;
    if (!step || !highlight || !panel || !dialog) return;
    const initialTarget = findTarget(step.target);
    if (!initialTarget) return;
    let target = initialTarget;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const contents = target.matches("section") ? document.createRange() : null;
    contents?.selectNodeContents(target);
    const bounds = () => contents?.getBoundingClientRect() ?? target.getBoundingClientRect();
    const isFixed = () => target.closest(".wr-sidebar, .help-launcher, [data-tour-fixed]");
    let minY = 5, maxY = dialog.clientHeight - 5, readFrom = 0;
    const getSpot = () => measureSpot(bounds(), dialog.clientWidth, minY, maxY);

    // Leave space for the coach and the shop's sticky navigation. At the end of
    // the page the coach goes above the footer, which cannot scroll any higher.
    const frameTarget = () => {
      const fixed = isFixed();
      const rect = bounds();
      const viewport = area === "pickup" && window.visualViewport?.scale === 1 ? window.visualViewport : null;
      const offset = viewport?.offsetTop ?? 0;
      const width = dialog.clientWidth, height = viewport?.height ?? dialog.clientHeight;
      if (viewport) panel.style.maxHeight = Math.max(96, height * .54) + "px";
      const left = width < 761 ? (width - panel.offsetWidth) / 2 :
        area === "pickup" && rect.left > panel.offsetWidth + 36 ? 20 : width - panel.offsetWidth - 20;
      const overlaps = left < rect.right + 12 && left + panel.offsetWidth > rect.left - 12;
      const header = document.querySelector(".parlor-header")?.getBoundingClientRect().height ?? 0;
      const nav = findTarget(area === "staff" ? ".wr-mobile-order" : "#parlor-main-nav");
      const bottom = nav && getComputedStyle(nav).position === "fixed" ? nav.getBoundingClientRect().top : height;
      const low = offset + height - panel.offsetHeight - 12;
      const remaining = (document.scrollingElement?.scrollHeight ?? height) - dialog.clientHeight - scrollY;
      const above = overlaps && rect.bottom + 8 > low - 12 &&
        (fixed ? rect.top > height - rect.bottom : rect.bottom - remaining + 8 > low - 12);
      minY = fixed ? 5 : Math.max(offset, header) + 8;
      maxY = fixed ? height - 5 : Math.min(offset + height, bottom - (area === "pickup" ? 14 : 0)) - 8;
      if (overlaps && above) minY = Math.max(minY, offset + panel.offsetHeight + 24);
      if (overlaps && !above) maxY = Math.min(maxY, low - 12);
      panel.style.transform = `translate3d(${left}px, ${above ? offset + 12 : low}px, 0)`;
      if (!fixed && (rect.top - 4 < minY || rect.bottom + 4 > maxY)) {
        const preferredTop = minY + Math.max(4, (maxY - minY - rect.height) / 2);
        window.scrollBy({ top: rect.top - preferredTop, behavior: "instant" });
      }
      const at = getSpot();
      readFrom = scrollY;
      const extra = fixed ? 0 : Math.max(0, bounds().bottom + 4 - at.top - at.height);
      highlight.toggleAttribute("data-scrollable", extra > 1);
      highlight.style.setProperty("--reading-overflow", `${extra}px`);
      highlight.scrollTop = 0;
    };

    // Measure the browser's destination, including nested scroll panes, before paint.
    // Moving the page and aperture on the same clock keeps the pointer on course.
    const scrollers = scrollContainers(target);
    const start = highlight.style.width ? highlight.getBoundingClientRect() : origin.current.focus?.getBoundingClientRect();
    const rect = target.getBoundingClientRect();
    if (!isFixed() && (rect.top < 90 || rect.bottom > dialog.clientHeight * .66 || rect.left < 0 || rect.right > dialog.clientWidth)) {
      target.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
    }
    frameTarget();
    const destination = getSpot();
    const scrolls = scrollers.map(({ el, x, y }) => ({ el, x, y, dx: el.scrollLeft - x, dy: el.scrollTop - y }))
      .filter(({ dx, dy }) => dx || dy);
    const from = start?.width && start.height < dialog.clientHeight ? start : destination;
    const distance = Math.max(Math.hypot(destination.top - from.top, destination.left - from.left),
      ...scrolls.map(({ dx, dy }) => Math.hypot(dx, dy)));
    const duration = motion.matches ? 0 : Math.min(920, 320 + Math.sqrt(distance) * 12);
    let traveling = duration > 0;
    let frame = 0;
    const settle = () => {
      traveling = false;
      delete dialog.dataset.traveling;
      const at = getSpot();
      renderSpot(highlight, at);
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
    const track = () => { if (!traveling && dialog.open) renderSpot(highlight, getSpot()); };
    const resize = () => {
      if (!dialog.open) return;
      // The sidebar and checkout are replaced by mobile controls at tablet width.
      const visible = findTarget(step.target);
      if (visible && visible !== target) {
        observer.unobserve(target);
        target = visible;
        observer.observe(target);
        if (contents) contents.selectNodeContents(target);
        cancelAnimationFrame(frame);
        traveling = false;
        delete dialog.dataset.traveling;
      }
      if (!traveling) { frameTarget(); track(); }
    };
    const read = () => {
      if (!traveling && highlight.hasAttribute("data-scrollable")) {
        if (highlight.scrollTop > 0) setAutomatic(false);
        window.scrollTo({ top: readFrom + highlight.scrollTop, behavior: "instant" });
      }
    };
    const observer = new ResizeObserver(resize);
    observer.observe(target);
    observer.observe(panel);
    observer.observe(document.body);
    highlight.addEventListener("scroll", read);
    window.addEventListener("resize", resize);
    window.addEventListener("scroll", track, true);
    if (area === "pickup") {
      window.visualViewport?.addEventListener("resize", resize);
      window.visualViewport?.addEventListener("scroll", resize);
    }
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      highlight.removeEventListener("scroll", read);
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", track, true);
      window.visualViewport?.removeEventListener("resize", resize);
      window.visualViewport?.removeEventListener("scroll", resize);
      delete dialog.dataset.traveling;
    };
  }, [area, step]);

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
    const focus = area === "public" ? document.querySelector<HTMLElement>(".help-launcher") :
      previous.focus?.getClientRects().length && previous.focus !== document.body ? previous.focus : launch.current;
    onFinish?.();
    const returnToOrigin = () => {
      (focus ?? document.getElementById("pickup-guide"))?.focus({ preventScroll: true });
      window.scrollTo({ left: previous.x, top: previous.y, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    };
    if (area === "pickup") requestAnimationFrame(returnToOrigin);
    else returnToOrigin();
  }

  function advance() {
    setAutomatic(false);
    if (last) modal.current?.close();
    else setIndex(index + 1);
  }

  return (
    <>
      {area === "staff" && <button type="button" className="rosi-guide-launch" ref={launch} disabled={!hydrated} aria-haspopup="dialog" aria-label={label} title={label} onClick={start}>
        <RosiPortrait pose="gatita" width={32} height={32} alt="" />
        <span>{label}</span>
      </button>}
      <dialog ref={attachDialog} className="rosi-tour-dialog" data-area={area} data-editable={step?.editable || undefined}
        aria-label={label} aria-describedby={step ? descriptionId : undefined} onClose={restore}
        onKeyDown={event => {
          if (event.key === "ArrowRight" && !last) { event.preventDefault(); advance(); }
          if (event.key === "ArrowLeft" && index > 0) { event.preventDefault(); setAutomatic(false); setIndex(index - 1); }
        }}>
        {step && (
          <>
            <button ref={halo} type="button" className="rosi-tour-spot"
              disabled={step.editable} aria-hidden={step.editable}
              aria-label={english ? "Advance at the highlighted spot" : "Avanzar desde la zona iluminada"}
              onKeyDown={event => {
                const element = event.currentTarget;
                if (!element.hasAttribute("data-scrollable")) return;
                const increments: Record<string, number> = { ArrowDown: 48, ArrowUp: -48, PageDown: element.clientHeight * .85, PageUp: -element.clientHeight * .85 };
                const offset = increments[event.key];
                if (offset !== undefined) {
                  event.preventDefault();
                  element.scrollBy({ top: offset, behavior: "instant" });
                }
              }}
              onClick={advance}>
              <MousePointer2 className="rosi-tour-pointer" size={27} aria-hidden="true" />
            </button>
            <div ref={card} className="rosi-tour-card">
              <div className="rosi-tour-top">
                <span>{label} <b aria-hidden="true">·</b> {index + 1}/{steps.length}</span>
                <span className="rosi-reading-hint"><MoveVertical size={13} aria-hidden="true" />{english ? "Scroll" : "Desplázate"}</span>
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
