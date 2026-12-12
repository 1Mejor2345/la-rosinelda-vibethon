"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Check, Minus, Plus, ShoppingBag } from "lucide-react";
import type { getPublicCatalogData } from "@/lib/catalog";
import { computeOrderTotals, formatUsd, saleUnitPrice } from "@/lib/money";
import { addPickupSundae } from "@/lib/pickup-cart";
import { isSundaeFlavor, quoteSundae } from "@/lib/sundae-order";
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
  "topping-queso": [[48, 27, 86, 4]],
  "topping-chantilly-coulis": [[50, 8, 80, -5]],
  "topping-fresa": [[74, 24, 48, 14], [36, 65, 34, -23], [42, 23, 37, -42]],
  "topping-banano": [[25, 30, 43, -19], [72, 62, 35, 21], [57, 18, 37, 8]],
  "topping-chispas-cacao": [[48, 39, 31, -23], [24, 61, 20, -41], [76, 43, 20, 32], [49, 14, 17, 13], [57, 77, 16, -9], [31, 34, 15, 47]],
};

function Garnish({ slug, crown, leftScoop, singleScoop, crowded }: {
  slug: string; crown: boolean; leftScoop: boolean; singleScoop: boolean; crowded: boolean;
}) {
  const pieces = garnishPieces[slug];
  if (!pieces || (!crown && slug === "topping-chantilly-coulis")) return null;
  const chocolate = slug === "topping-chispas-cacao";
  const crownPieces = chocolate ? (crowded ? 4 : pieces.length) : (singleScoop && !crowded ? pieces.length : 2);
  const limit = crown ? crownPieces : chocolate ? 3 : 1;
  return <span className="studio-garnish" data-garnish={slug}>
    {pieces.slice(0, limit).map(([x, y, width, angle], i) => {
      // The lower scoops remain visible at the sides. Dress their outer edges.
      const edge = leftScoop ? 28 : 65;
      return <i key={i} className="studio-garnish-piece" style={{
        left: (crown ? x : edge + (x - 50) * .48) + "%",
        top: (crown ? y : 12 + y * .83) + "%",
        width: width * (crown ? 1 : .87) * (crowded && !chocolate ? .92 : 1) + "%",
        rotate: (leftScoop ? -angle : angle) + "deg",
        "--fall-delay": i * 24 + "ms",
      } as CSSProperties} />;
    })}
  </span>;
}

function Dessert({ base, scoops, toppings, english }: { base: StudioBase; scoops: Product[]; toppings: Product[]; english: boolean }) {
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
                  crown={index === scoops.length - 1 || (format.vessel === "split" && topping.slug !== "topping-chantilly-coulis")}
                  leftScoop={index === 0 && scoops.length > 1} singleScoop={scoops.length === 1} crowded={garnish.length > 2} />)}
              </div>
            ))}
          </div>
          <div className="studio-front" />
        </div>
      </div>
      <figcaption>
        {vessel}{scoops.length > 0 && <> · {scoops.length} {amount}</>}
        <small>{[...scoops, ...toppings].map(nameOf).join(" · ") || base.description}</small>
      </figcaption>
    </figure>
  );
}

type StudioProps = { products: Product[]; ivaRateBps: number; english?: boolean };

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

function SundaeRecipe({ products, ivaRateBps, english = false, requested }: StudioProps & { requested?: string }) {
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
  const moved = useRef(false);
  const base = bases.find(p => p.id === baseId) ?? bases[0];
  const included = flavors.find(p => p.id === flavorId);
  const extras = extraIds.flatMap(id => byId.get(id) ?? []);
  const selectedToppings = toppings.filter(p => toppingIds.includes(p.id));
  const scoops = included ? [included, ...extras] : [];
  const quote = base && included ? quoteSundae(base, {
    flavorId: included.id, extraFlavorIds: extras.map(p => p.id), toppingIds: selectedToppings.map(p => p.id),
  }, byId) : null;
  const unit = quote?.unitPriceCents ?? (base ? saleUnitPrice(base) : 0);
  const total = computeOrderTotals({ lines: [{ unitPriceCents: unit, quantity: 1 }], taxRateBps: ivaRateBps }).totalCents;
  const steps = english ? labels.en : labels.es;
  const headings = english
    ? ["Choose your base", "Pick your included scoop", "An extra scoop?", "Finish with toppings"]
    : ["Elige tu base", "Elige tu bola incluida", "¿Otra bola?", "Dale el toque final"];
  const actions = english ? ["Choose flavor", "Continue", "Choose toppings", "Add to order"] : ["Elegir sabor", "Continuar", "Elegir toppings", "Añadir al pedido"];
  const cartPath = english ? "/en/menu#pedido" : "/carta#pedido";

  useEffect(() => {
    if (!moved.current) return;
    heading.current?.parentElement?.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
  }, [step]);

  function go(next: number) {
    moved.current = true;
    setCartResult(null);
    setStep(next);
  }
  function finish() {
    if (!base || !included || !quote) return;
    const added = addPickupSundae({ baseProductId: base.id, flavorIds: scoops.map(p => p.id), toppingIds: selectedToppings.map(p => p.id) });
    setCartResult(added ? "added" : "error");
  }

  return (
    <section id="arma-tu-helado" className="sundae-studio" aria-labelledby="studio-title">
      <div className="studio-wrap">
        <h2 id="studio-title">{english ? "Build your sundae" : "Arma tu helado"}</h2>
        {base && flavors.length > 0 ? (
          <div className="studio-board">
            <Dessert base={base} scoops={scoops} toppings={selectedToppings} english={english} />
            <div className="studio-mix">
              <nav className="studio-steps" aria-label={english ? "Sundae builder steps" : "Pasos para armar tu helado"}>
                {steps.map((label, i) => (
                  <button key={label} type="button" onClick={() => go(i)} disabled={i > 1 && !included} aria-current={step === i ? "step" : undefined}>
                    <span>{i + 1}</span>{label}
                  </button>
                ))}
              </nav>
              <div className="studio-step-body" role="region" aria-labelledby="studio-step-heading" tabIndex={0}>
                <h3 ref={heading} tabIndex={-1} id="studio-step-heading">{headings[step]}</h3>
                {step === 0 && <>
                  <p className="studio-note">{english ? "One scoop included · Prices before VAT" : "Una bola incluida · Precios sin IVA"}</p>
                  <div className="studio-formats">
                    {bases.map(p => (
                      <button type="button" key={p.id} aria-pressed={base.id === p.id} onClick={() => setBase(p.id)}>
                        <i className="studio-mini" data-vessel={p.format.vessel} aria-hidden="true" />
                        <span>{english ? p.format.en : p.format.es}<small>{formatUsd(saleUnitPrice(p))}</small></span>
                        {p.id === base.id && <Check size={16} aria-hidden="true" />}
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
                      <span>{nameOf(p)}</span>
                    </label>)}
                  </div>
                )}
                {step === 2 && <>
                  <p className="studio-note studio-optional">{english ? "Optional · Up to two extra scoops." : "Opcional · Hasta dos bolas extra."}</p>
                  <div className="studio-quantities">
                    {flavors.map(p => {
                      const count = extraIds.filter(id => id === p.id).length;
                      return <div key={p.id}>
                        <span className="studio-flavor-label">
                          <i className="studio-mini" data-flavor={p.slug} aria-hidden="true" />
                          {nameOf(p)} <small>+{formatUsd(saleUnitPrice(p))}</small>
                        </span>
                        <button type="button" disabled={!count} aria-label={(english ? "Remove one scoop of " : "Quitar una bola de ") + nameOf(p)}
                          onClick={() => setExtras(extraIds.filter((_, i) => i !== extraIds.lastIndexOf(p.id)))}><Minus size={15} aria-hidden="true" /></button>
                        <span className="studio-count">{count}</span>
                        <button type="button" disabled={extras.length >= 2 || count + Number(included?.id === p.id) >= p.maxProducible}
                          aria-label={(english ? "Add one scoop of " : "Añadir una bola de ") + nameOf(p)}
                          onClick={() => setExtras([...extraIds, p.id])}><Plus size={15} aria-hidden="true" /></button>
                      </div>;
                    })}
                  </div>
                </>}
                {step === 3 && <>
                  <p className="studio-note studio-optional">{english ? "Optional · Pick your favorites." : "Opcional · Elige tus favoritos."}</p>
                  <div className="studio-options">
                    {toppings.map(p => <label key={p.id}>
                      <input type="checkbox" checked={toppingIds.includes(p.id)} disabled={toppingIds.length >= 8 && !toppingIds.includes(p.id)}
                        onChange={e => { setCartResult(null); setToppings(e.target.checked ? [...toppingIds, p.id] : toppingIds.filter(id => id !== p.id)); }} />
                      {p.slug in garnishPieces || p.slug === "topping-barquillo" ? (
                        <i className="studio-sample studio-garnish" data-garnish={p.slug} aria-hidden="true">
                          <i className="studio-garnish-piece" />
                        </i>
                      ) : null}
                      <span>{nameOf(p)} <small>+{formatUsd(saleUnitPrice(p))}</small></span>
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
          </div>
        ) : <p>{english ? "Custom sundaes are sold out today." : "Hoy se agotaron las combinaciones."} <a href="#catalogo">{english ? "Explore the menu" : "Explora la carta"}</a>.</p>}
      </div>
    </section>
  );
}
