"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, ChevronRight, IceCreamBowl, Minus, Pencil, Plus, ReceiptText, ShoppingBag, Star, X } from "lucide-react";
import type { getPublicCatalogData } from "@/lib/catalog";
import { computeOrderTotals, formatUsd, salePriceWithTax, saleUnitPrice, taxIncludedLines, withTax } from "@/lib/money";
import { addPickupSundae } from "@/lib/pickup-cart";
import { isSundaeFlavor, quoteSundae } from "@/lib/sundae-order";
import { sundaePresets } from "@/lib/sundae-presets";
import "./sundae-studio.css";

type Product = Awaited<ReturnType<typeof getPublicCatalogData>>["products"][number];
const labels = { es: ["Base", "Sabor", "Extras", "Toppings"], en: ["Base", "Flavor", "Extras", "Toppings"] };
const nameOf = (p: Product) => p.name.replace(/^(porción|topping)\s+/i, "");
const formats = [
  { slug: "armado-cono", vessel: "cone", es: "Cono", en: "Cone" },
  { slug: "armado-copa", vessel: "cup", es: "Copa", en: "Sundae" },
  { slug: "armado-vaso", vessel: "tub", es: "Vaso", en: "Cup" },
  { slug: "armado-split", vessel: "split", es: "Banana split", en: "Banana split" },
] as const;

type StudioBase = Product & { format: typeof formats[number] };

// Centers and widths are percentages of a scoop, so the fruit stays on the ice
// cream when switching vessels, resizing, or adding another scoop.
type GarnishPiece = readonly [x: number, y: number, width: number, angle: number];
const garnishPieces: Record<string, readonly GarnishPiece[]> = {
  "topping-queso": [[49, 34, 84, 4]],
  "topping-chantilly-coulis": [[49, 7, 77, -5]],
  "topping-fresa": [[72, 26, 46, 15], [32, 64, 35, -24], [42, 23, 36, -42]],
  "topping-banano": [[24, 30, 41, -20], [70, 63, 34, 20], [57, 18, 37, 8]],
  "topping-chispas-cacao": [[47, 48, 23, -22], [24, 55, 16, -36], [76, 52, 17, 32], [43, 18, 16, 13], [57, 77, 15, -9], [36, 32, 13, 47]],
};

function Garnish({ slug, crown, leftScoop, singleScoop, crowded }: {
  slug: string; crown: boolean; leftScoop: boolean; singleScoop: boolean; crowded: boolean;
}) {
  const pieces = garnishPieces[slug];
  if (!pieces || (!crown && slug === "topping-chantilly-coulis")) return null;
  const chocolate = slug === "topping-chispas-cacao";
  const crownPieces = chocolate ? (crowded ? 4 : pieces.length) : crowded ? 1 : (singleScoop ? pieces.length : 2);
  const limit = crown ? crownPieces : chocolate ? 3 : 1;
  return <span className="studio-garnish" data-garnish={slug}>
    {pieces.slice(0, limit).map(([x, y, width, angle], i) => {
      // The lower scoops remain visible at the sides. Dress their outer edges.
      const edge = leftScoop ? 33 : 67;
      const fruit = slug === "topping-fresa" || slug === "topping-banano";
      const pieceX = !crown && leftScoop ? 100 - x : x;
      const pieceY = !crown && fruit ? (slug === "topping-fresa" ? 20 : 39) : y;
      return <i key={i} className="studio-garnish-piece" style={{
        left: (crown ? x : edge + (pieceX - 50) * .48) + "%",
        top: (crown ? y : 8 + pieceY * .79) + "%",
        width: width * (crown ? 1 : .85) * (crowded && fruit ? .84 : 1) + "%",
        rotate: (leftScoop ? -angle : angle) + "deg",
        "--fall-delay": i * 24 + "ms",
      } as CSSProperties} />;
    })}
  </span>;
}

function Dessert({ base, scoops, toppings, english, onDetails }: {
  base: StudioBase; scoops: Product[]; toppings: Product[]; english: boolean; onDetails?: () => void;
}) {
  const preview = useRef<HTMLElement>(null);
  useEffect(() => {
    const figure = preview.current;
    if (!figure) return;
    if (typeof IntersectionObserver === "undefined") {
      figure.dataset.ready = "";
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        figure.dataset.ready = "";
        observer.disconnect();
      }
    }, { rootMargin: "280px 0px" });
    observer.observe(figure);
    return () => observer.disconnect();
  }, []);
  const { format } = base;
  const vessel = english ? format.en : format.es;
  const wafer = toppings.some(t => t.slug === "topping-barquillo");
  const garnish = toppings.filter(t => t.slug !== "topping-barquillo");
  const amount = english ? (scoops.length === 1 ? "scoop" : "scoops") : (scoops.length === 1 ? "bola" : "bolas");
  const split = format.vessel === "split";
  const crownIndex = split && scoops.length === 3 ? 1 : scoops.length - 1;
  return (
    <figure className="studio-dessert" ref={preview}>
      <div className="studio-stage" aria-hidden="true">
        <div className="studio-light" />
        <div key={base.slug} className="studio-model" data-vessel={format.vessel} data-scoops={scoops.length}>
          <i className="studio-shadow" />
          <div className="studio-vessel" />
          <div className="studio-filling">
            {wafer && <i className="studio-wafer" />}
            {scoops.map((scoop, index) => (
              <div className="studio-ball-slot" data-slot={index} key={index}>
                <i key={scoop.id} className="studio-ball" data-flavor={scoop.slug} />
                {garnish.map(topping => <Garnish key={topping.id} slug={topping.slug}
                  crown={index === crownIndex || (split && topping.slug !== "topping-chantilly-coulis")}
                  leftScoop={index === 0 && scoops.length > 1} singleScoop={scoops.length === 1} crowded={garnish.length > 2} />)}
              </div>
            ))}
          </div>
          <div className="studio-front" />
        </div>
      </div>
      {onDetails && <figcaption>
        <span>{vessel}{scoops.length > 0 && <> · {scoops.length} {amount}</>}</span>
        {scoops.length > 0
          ? <button type="button" aria-haspopup="dialog" onClick={onDetails}>
              <ReceiptText size={16} aria-hidden="true" />{english ? "Details" : "Ver detalle"}
            </button>
          : <small>{base.description}</small>}
      </figcaption>}
    </figure>
  );
}

type StudioProps = Pick<Awaited<ReturnType<typeof getPublicCatalogData>>, "products" | "flavorOfTheWeek" | "availablePresetIds">
  & { ivaRateBps: number; english?: boolean };
type Idea = { title: string; base: StudioBase; scoops: Product[]; toppings: Product[]; featured?: string };

function StudioIdeas({ ideas, ivaRateBps, english, onChoose, onDismiss }: {
  ideas: Idea[]; ivaRateBps: number; english: boolean; onChoose: (idea: Idea) => void; onDismiss: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog className="studio-receipt studio-ideas" ref={dialog} aria-labelledby="ideas-title"
      onClose={event => { if (!event.currentTarget.open) onDismiss(); }}
      onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
      <div>
        <header>
          <h3 id="ideas-title">{english ? "House creations" : "Ideas de la casa"}</h3>
          <button type="button" aria-label={english ? "Close" : "Cerrar"} onClick={() => dialog.current?.close()}>
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <p>{english ? "Pick one, then make it yours. Prices include VAT." : "Elige una y ajústala a tu gusto. Precios con IVA."}</p>
        {ideas.map(idea => {
          const { base, scoops, toppings, title, featured } = idea;
          const unit = [base, ...scoops.slice(1), ...toppings].reduce((sum, p) => sum + saleUnitPrice(p), 0);
          const ingredients = [english ? base.format.en : base.format.es,
            ...[...scoops, ...toppings].map(nameOf)].join(" · ");
          return <div key={title} className="studio-idea" data-featured={featured ? "" : undefined}>
            <Dessert base={base} scoops={scoops} toppings={toppings} english={english} />
            <button type="button" onClick={() => {
              dialog.current?.close();
              onChoose(idea);
            }}>
              <span>
                {featured && <small><Star size={13} fill="currentColor" aria-hidden="true" /> {featured}</small>}
                <strong>{title}</strong>
                <span>{featured ? (english ? base.format.en : base.format.es) : ingredients}</span>
                <b>{formatUsd(withTax(unit, ivaRateBps))}</b>
              </span>
              <ChevronRight size={20} aria-hidden="true" />
            </button>
          </div>;
        })}
      </div>
    </dialog>
  );
}

export function SundaeStudio(props: StudioProps) {
  const format = useSearchParams().get("base");
  const requested = formats.find(item => item.slug === "armado-" + format)?.slug;
  const [visit, setVisit] = useState(0);
  useEffect(() => {
    function revisit(event: MouseEvent) {
      if (!requested || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return;
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (link?.getAttribute("href")?.includes("?base=") && link.origin === location.origin &&
          link.pathname === location.pathname && link.search === location.search && link.hash === "#arma-tu-helado") {
        setVisit(n => n + 1);
      }
    }
    document.addEventListener("click", revisit);
    return () => document.removeEventListener("click", revisit);
  }, [requested]);
  return <SundaeRecipe key={String(requested) + visit} {...props} requested={requested} />;
}

function SundaeRecipe({ products, ivaRateBps, english = false, requested, flavorOfTheWeek, availablePresetIds }: StudioProps & { requested?: string }) {
  const available = products.filter(p => p.maxProducible > 0);
  const bases = formats.flatMap(format => {
    const product = available.find(p => p.slug === format.slug);
    return product ? [{ ...product, format }] : [];
  });
  const flavors = available.filter(isSundaeFlavor);
  const toppings = available.filter(p => p.category === "toppings");
  const byId = new Map(available.map(p => [p.id, p]));
  const requestedBase = bases.find(p => p.slug === requested);
  const [baseId, setBase] = useState<number | undefined>(requestedBase?.id);
  const [flavorId, setFlavor] = useState<number>();
  const [extraIds, setExtras] = useState<number[]>([]);
  const [toppingIds, setToppings] = useState<number[]>([]);
  const [step, setStep] = useState(requestedBase ? 1 : 0);
  const [cartResult, setCartResult] = useState<"added" | "error" | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const receipt = useRef<HTMLDialogElement>(null);
  const [reviewing, setReviewing] = useState(false);
  const [showIdeas, setShowIdeas] = useState(false);
  const moved = useRef(false);
  const base = bases.find(p => p.id === baseId) ?? bases[0];
  const favorite = flavors.find(p => p.id === flavorOfTheWeek?.id);
  const favoriteBase = bases.find(p => p.id === flavorOfTheWeek?.baseId);
  const hasSales = !!flavorOfTheWeek?.unitsSold;
  const highlight = hasSales ? (english ? "Flavor of the week" : "Sabor de la semana")
    : (english ? "House pick" : "Sugerencia de la casa");
  const ideas: Idea[] = [];
  if (favorite && favoriteBase) {
    ideas.push({ title: nameOf(favorite), base: favoriteBase, scoops: [favorite], toppings: [],
      featured: hasSales ? (english ? "Most ordered in the last 7 days" : "Más pedido en los últimos 7 días") : highlight });
  }
  for (const preset of sundaePresets) {
    if (!availablePresetIds.includes(preset.id)) continue;
    const vessel = bases.find(p => p.slug === preset.base);
    const scoops = preset.flavors.flatMap(slug => flavors.find(p => p.slug === slug) ?? []);
    const garnishes = preset.toppings.flatMap(slug => toppings.find(p => p.slug === slug) ?? []);
    if (vessel && scoops.length === preset.flavors.length && garnishes.length === preset.toppings.length) {
      ideas.push({ title: english ? preset.en : preset.es, base: vessel, scoops, toppings: garnishes });
    }
  }
  const included = flavors.find(p => p.id === flavorId);
  const extras = extraIds.flatMap(id => byId.get(id) ?? []);
  const selectedToppings = toppings.filter(p => toppingIds.includes(p.id));
  const scoops = included ? [included, ...extras] : [];
  const quote = base && included ? quoteSundae(base, {
    flavorId: included.id, extraFlavorIds: extras.map(p => p.id), toppingIds: selectedToppings.map(p => p.id),
  }, byId) : null;
  const unit = quote?.unitPriceCents ?? (base ? saleUnitPrice(base) : 0);
  const { taxCents, totalCents: total } = computeOrderTotals({ lines: [{ unitPriceCents: unit, quantity: 1 }], taxRateBps: ivaRateBps });
  // Show exactly what the next click adds or removes, even across a rounding boundary.
  function extraPrice(p: Product, selected = false) {
    const nextUnit = unit + (selected ? -1 : 1) * saleUnitPrice(p);
    return formatUsd(Math.abs(withTax(nextUnit, ivaRateBps) - total));
  }
  const receiptGroups = reviewing && base && included ? [[base], [included], extras, selectedToppings] : [];
  const receiptAmounts = taxIncludedLines(
    receiptGroups.flatMap((items, step) => items.map(p => step === 1 ? 0 : saleUnitPrice(p))), ivaRateBps,
  );
  const steps = english ? labels.en : labels.es;
  const headings = english
    ? ["Choose your base", "Pick your included scoop", "An extra scoop?", "Finish with toppings"]
    : ["Elige tu base", "Elige tu bola incluida", "¿Otra bola?", "Dale el toque final"];
  const actions = english ? ["Choose flavor", "Continue", "Choose toppings", "Add to order"] : ["Elegir sabor", "Continuar", "Elegir toppings", "Añadir al pedido"];
  const cartPath = english ? "/en/menu#pedido" : "/carta#pedido";

  useEffect(() => {
    if (!moved.current) return;
    heading.current?.closest(".studio-step-body")?.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
  }, [step]);

  function go(next: number) {
    if (receipt.current?.open) {
      receipt.current.close();
      if (next === step) heading.current?.focus({ preventScroll: true });
    }
    moved.current = true;
    setCartResult(null);
    setStep(next);
  }
  function changeExtra(product: Product, count: number, add: boolean, trigger: HTMLButtonElement) {
    const next = add ? [...extraIds, product.id] : extraIds.filter((_, i) => i !== extraIds.lastIndexOf(product.id));
    setExtras(next);
    const atLimit = add ? next.length === 2 || count + 1 + Number(included?.id === product.id) >= product.maxProducible : count === 1;
    if (atLimit && trigger.matches(":focus-visible")) {
      const buttons = trigger.parentElement?.querySelectorAll("button");
      requestAnimationFrame(() => buttons?.[add ? 0 : 1]?.focus({ preventScroll: true }));
    }
  }
  function applyIdea(idea: Idea) {
    setBase(idea.base.id);
    setFlavor(idea.scoops[0].id);
    setExtras(idea.scoops.slice(1).map(p => p.id));
    setToppings(idea.toppings.map(p => p.id));
    go(idea.featured ? 2 : 3);
    requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
  }
  function finish() {
    if (!base || !included || !quote) return;
    const added = addPickupSundae({ baseProductId: base.id, flavorIds: scoops.map(p => p.id), toppingIds: selectedToppings.map(p => p.id) });
    setCartResult(added ? "added" : "error");
  }

  return (
    <section id="arma-tu-helado" className="sundae-studio" aria-labelledby="studio-title">
      <div className="studio-wrap">
        <div className="studio-topline">
          <h2 id="studio-title" className="shop-heading">{english ? "Build your sundae" : "Arma tu helado"}</h2>
          {ideas.length > 0 && <button type="button" aria-haspopup="dialog" onClick={() => setShowIdeas(true)}>
            <IceCreamBowl size={19} aria-hidden="true" />
            {english ? <span>Ideas<span> to try</span></span> : <span>Ideas<span> de la casa</span></span>}
          </button>}
        </div>
        {base && flavors.length > 0 ? (
          <div className="studio-board">
            <Dessert base={base} scoops={scoops} toppings={selectedToppings} english={english}
              onDetails={() => { setReviewing(true); receipt.current?.showModal(); }} />
            <div className="studio-mix">
              <nav className="studio-steps" aria-label={english ? "Sundae builder steps" : "Pasos para armar tu helado"}>
                {steps.map((label, i) => (
                  <button key={label} type="button" onClick={() => go(i)} disabled={i > 1 && !included} aria-current={step === i ? "step" : undefined}>
                    <span>{i < step ? <Check size={14} aria-hidden="true" /> : i + 1}</span>{label}
                  </button>
                ))}
              </nav>
              <div className="studio-step-body" role="region" aria-labelledby="studio-step-heading" tabIndex={0}>
                <div className="studio-heading">
                  {step > 0 && <button type="button" onClick={() => go(step - 1)} aria-label={english ? "Previous step" : "Paso anterior"}>
                    <ArrowLeft size={19} aria-hidden="true" />
                  </button>}
                  <h3 ref={heading} tabIndex={-1} id="studio-step-heading">{headings[step]}</h3>
                  {step === 2 && <span className="studio-optional">
                    <span>{english ? "Up to two extra scoops" : "Hasta dos bolas extra"} · </span>{extraIds.length}/2
                  </span>}
                  {step === 3 && <span className="studio-optional">
                    <span>{english ? "Optional toppings" : "Toppings opcionales"} · </span>
                    {selectedToppings.length} {english ? "selected" : selectedToppings.length === 1 ? "elegido" : "elegidos"}
                  </span>}
                </div>
                {step === 0 && <>
                  <p className="studio-note">{english ? "One scoop included · Prices include VAT" : "Una bola incluida · Precios con IVA"}</p>
                  <div className="studio-formats">
                    {bases.map(p => (
                      <button type="button" key={p.id} aria-pressed={base.id === p.id} onClick={() => setBase(p.id)}>
                        <i className="studio-mini" data-vessel={p.format.vessel} aria-hidden="true" />
                        <span>{english ? p.format.en : p.format.es}<small>{formatUsd(salePriceWithTax(p, ivaRateBps))}</small></span>
                        <Check className="studio-tick" size={15} aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                </>}
                {step === 1 && (
                  <div className="studio-options" role="radiogroup" aria-label={headings[step]}>
                    {flavors.map(p => <label key={p.id}>
                      <input type="radio" name="sundae-flavor" checked={included?.id === p.id}
                        disabled={extras.filter(extra => extra.id === p.id).length >= p.maxProducible} onChange={() => setFlavor(p.id)} />
                      <i className="studio-mini" data-flavor={p.slug} aria-hidden="true" />
                      <span>{nameOf(p)}{p.id === favorite?.id && <small className="studio-favorite">
                        <Star aria-hidden="true" size={12} fill="currentColor" />{highlight}
                      </small>}</span>
                      <Check className="studio-tick" size={15} aria-hidden="true" />
                    </label>)}
                  </div>
                )}
                {step === 2 && <>
                  <div className="studio-quantities">
                    {flavors.map(p => {
                      const count = extraIds.filter(id => id === p.id).length;
                      return <div key={p.id}>
                        <span className="studio-flavor-label">
                          <i className="studio-mini" data-flavor={p.slug} aria-hidden="true" />
                          <span>{nameOf(p)}</span> <small>+{extraPrice(p, count > 0 && extras.length >= 2)}</small>
                        </span>
                        <button type="button" disabled={!count} aria-label={(english ? "Remove one scoop of " : "Quitar una bola de ") + nameOf(p)}
                          onClick={event => changeExtra(p, count, false, event.currentTarget)}><Minus size={16} aria-hidden="true" /></button>
                        <span className="studio-count">{count}</span>
                        <button type="button" disabled={extras.length >= 2 || count + Number(included?.id === p.id) >= p.maxProducible}
                          aria-label={(english ? "Add one scoop of " : "Añadir una bola de ") + nameOf(p)}
                          onClick={event => changeExtra(p, count, true, event.currentTarget)}><Plus size={16} aria-hidden="true" /></button>
                      </div>;
                    })}
                  </div>
                </>}
                {step === 3 && <>
                  <div className="studio-options">
                    {toppings.map(p => <label key={p.id}>
                      <input type="checkbox" checked={toppingIds.includes(p.id)} disabled={toppingIds.length >= 8 && !toppingIds.includes(p.id)}
                        onChange={e => { setCartResult(null); setToppings(e.target.checked ? [...toppingIds, p.id] : toppingIds.filter(id => id !== p.id)); }} />
                      {p.slug in garnishPieces || p.slug === "topping-barquillo" ? (
                        <i className="studio-sample studio-garnish" data-garnish={p.slug} aria-hidden="true">
                          <i className="studio-garnish-piece" />
                        </i>
                      ) : null}
                      <span>{nameOf(p)} <small>+{extraPrice(p, toppingIds.includes(p.id))}</small></span>
                      <Check className="studio-tick" size={15} aria-hidden="true" />
                    </label>)}
                    {toppings.length === 0 && <p>{english ? "Toppings are sold out today." : "Hoy se agotaron los toppings."}</p>}
                  </div>
                </>}
              </div>
              <div className="studio-action">
                <div><small>{english ? "Demo · incl. VAT" : "Demo · con IVA"}</small>
                  <output aria-label={english ? "Total including VAT" : "Total con IVA"} aria-live="polite">{formatUsd(total)}</output>
                </div>
                {cartResult ? <div className="studio-added">
                  <span role="status">{cartResult === "added"
                    ? <><Check size={14} aria-hidden="true" />{english ? "Added" : "Añadido"}</>
                    : (english ? "Check your order" : "Revisa tu pedido")}</span>
                  <a href={cartPath}>{english ? "View order" : "Ver pedido"} <ArrowRight size={15} aria-hidden="true" /></a>
                </div> :
                  <button type="button" disabled={step > 0 && !included} onClick={() => step === 3 ? finish() : go(step + 1)}>
                    {actions[step]}{step === 3 ? <ShoppingBag size={17} aria-hidden="true" /> : <ArrowRight size={17} aria-hidden="true" />}
                  </button>}
              </div>
            </div>
            {showIdeas && <StudioIdeas ideas={ideas} ivaRateBps={ivaRateBps} english={english}
              onChoose={applyIdea} onDismiss={() => setShowIdeas(false)} />}
            <dialog className="studio-receipt" ref={receipt} aria-labelledby="studio-receipt-title"
              onClose={() => setReviewing(false)} onClick={event => { if (event.target === receipt.current) receipt.current?.close(); }}>
              {reviewing && included && <div>
                <header>
                  <h3 id="studio-receipt-title">{english ? "Your sundae" : "Tu combinación"}</h3>
                  <button type="button" aria-label={english ? "Close details" : "Cerrar detalle"} onClick={() => receipt.current?.close()}>
                    <X size={20} aria-hidden="true" />
                  </button>
                </header>
                <Dessert base={base} scoops={scoops} toppings={selectedToppings} english={english} />
                <div className="studio-bill">
                  {receiptGroups.map((items, i) => (
                    <div key={steps[i]}>
                      <button type="button" onClick={() => go(i)} aria-label={(english ? "Edit " : "Cambiar ") + steps[i].toLowerCase()}>
                        {steps[i]} <Pencil size={14} aria-hidden="true" />
                      </button>
                      <div>{items.length ? items.map((p, j) => <p key={j}>
                        <span>{i === 0 ? (english ? base.format.en : base.format.es) : nameOf(p)}</span>
                        <span>{i === 1 ? (english ? "Included" : "Incluida") : formatUsd(receiptAmounts[receiptGroups.slice(0, i).flat().length + j])}</span>
                      </p>) : <p>{english ? "None" : "Ninguno"}</p>}</div>
                    </div>
                  ))}
                  <p><span>{english ? "Subtotal before VAT" : "Subtotal sin IVA"}</span>{formatUsd(unit)}</p>
                  <p><span>{english ? "VAT" : "IVA"} ({ivaRateBps / 100} %)</span>{formatUsd(taxCents)}</p>
                  <p><strong>Total</strong><strong>{formatUsd(total)}</strong></p>
                </div>
              </div>}
            </dialog>
          </div>
        ) : <p>{english ? "Custom sundaes are sold out today." : "Hoy se agotaron las combinaciones."} <a href="#catalogo">{english ? "Explore the menu" : "Explora la carta"}</a>.</p>}
      </div>
    </section>
  );
}
