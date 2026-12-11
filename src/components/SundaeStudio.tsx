"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  IceCreamBowl,
  IceCreamCone,
  Pencil,
} from "lucide-react";
import type { getPublicCatalogData } from "@/lib/catalog";
import { computeOrderTotals, formatUsd } from "@/lib/money";
import "./sundae-studio.css";

type Product = Awaited<
  ReturnType<typeof getPublicCatalogData>
>["products"][number];
type Step = "Base" | "Sabores" | "Toppings" | "Ficha";
const steps: Step[] = ["Base", "Sabores", "Toppings", "Ficha"];

// Silhouettes traced on the photographs at 300 × 168. Each contour stays attached
// to its source image, so a new photo in the catalog is always shown in full.
function contour(points: string) {
  const coords = points.split(" ").map((point) => point.split(",").map(Number));
  const xs = coords.map(([x]) => x),
    ys = coords.map(([, y]) => y);
  const x = Math.min(...xs),
    y = Math.min(...ys);
  const width = Math.max(...xs) - x,
    height = Math.max(...ys) - y;
  return {
    aspectRatio: width / height,
    imageStyle: {
      width: (300 / width) * 100 + "%",
      height: (168 / height) * 100 + "%",
      left: (-x / width) * 100 + "%",
      top: (-y / height) * 100 + "%",
      clipPath:
        "polygon(" +
        coords.map(([cx, cy]) => cx / 3 + "% " + cy / 1.68 + "%").join(",") +
        ")",
    } satisfies CSSProperties,
  };
}
const cuts: Record<string, ReturnType<typeof contour>> = {
  "cono_artesanal.webp": contour(
    "119,53 122,44 127,43 129,31 133,22 141,17 150,15 159,17 167,23 171,33 172,42 179,44 180,48 173,65 168,82 163,97 160,113 155,128 156,136 161,141 171,145 172,152 168,156 156,159 136,158 128,154 129,148 139,143 143,139 145,132 139,120 135,109 131,99 127,78",
  ),
  "copa_mix.webp": contour(
    "92,18 98,17 105,24 132,56 135,48 139,47 137,31 141,27 145,24 151,27 153,40 161,41 173,46 179,54 183,68 191,71 194,77 190,91 184,104 173,112 158,118 158,126 166,129 177,135 178,139 171,143 153,146 127,142 121,138 124,133 138,128 142,125 143,117 126,113 116,106 109,94 106,83 105,68 110,61 121,59",
  ),
  "copa_rosinelda.webp": contour(
    "128,22 133,18 136,20 142,28 147,21 145,30 147,37 144,40 152,39 155,43 154,51 158,54 165,65 164,71 168,78 170,84 164,89 158,94 150,114 146,121 146,132 149,139 160,144 163,149 157,154 144,156 128,155 121,153 120,149 125,144 132,142 135,134 134,121 126,111 116,97 111,93 102,90 101,88 104,83 110,83 113,75 117,68 114,65 117,58 121,50 128,46 131,40",
  ),
  "copa_tropical.webp": contour(
    "121,14 128,13 145,49 149,50 149,11 156,12 158,36 162,37 164,44 169,51 177,56 190,62 192,67 189,73 191,80 196,84 192,89 185,92 178,109 170,119 167,126 168,136 175,140 184,144 184,150 178,153 153,156 143,152 142,146 149,141 155,137 156,126 151,116 141,99 132,93 125,86 125,82 130,71 137,59",
  ),
  "copa_frisky.webp": contour(
    "110,45 113,47 117,48 120,43 120,34 125,28 129,24 134,23 141,30 150,25 155,25 162,27 167,36 165,40 173,47 178,57 175,68 172,79 168,92 160,109 155,118 153,126 156,134 163,138 171,143 169,147 157,151 142,151 128,148 126,145 127,141 138,136 142,128 142,120 139,110 130,95 124,79 122,66 120,59",
  ),
  "copa_amor.webp": contour(
    "106,24 111,20 135,47 140,37 146,34 148,28 153,24 158,30 162,36 169,38 173,48 190,12 197,12 197,16 181,57 183,63 182,74 188,77 185,93 176,106 161,115 156,122 158,130 168,136 177,140 178,146 167,150 139,149 132,145 133,140 143,135 149,130 150,123 141,115 132,109 125,100 120,86 120,71 124,62 132,53",
  ),
  "copa_payaso.webp": contour(
    "104,32 110,30 116,77 120,77 119,70 122,59 122,52 139,8 143,8 150,54 154,66 154,78 167,32 174,35 176,39 163,82 164,88 154,120 149,129 141,133 141,139 149,145 154,149 152,155 142,159 124,159 114,155 112,149 115,146 124,143 127,139 124,131 117,123 108,99 106,87 103,83 108,78",
  ),
  "banana_split.webp": contour(
    "34,76 44,62 64,48 85,34 112,23 137,17 152,15 174,20 199,29 224,42 243,59 258,67 266,81 262,99 248,115 225,131 197,143 165,150 133,149 103,142 79,131 61,117 44,102 36,89",
  ),
};
const singleCone = contour(
  "119,53 122,44 126,45 131,50 140,48 149,49 159,52 167,55 174,48 178,45 179,49 173,65 168,82 163,97 160,113 155,128 156,136 161,141 171,145 172,152 168,156 156,159 136,158 128,154 129,148 139,143 143,139 145,132 139,120 135,109 131,99 127,78",
);
const scoops = {
  berry: contour(
    "82,78 84,65 90,56 100,49 112,47 124,50 132,57 140,64 140,77 135,89 127,97 120,100 108,100 94,96 86,90",
  ),
  mango: contour(
    "148,58 149,46 154,36 163,30 176,28 186,30 197,36 203,46 205,55 201,62 194,69 181,75 164,72 155,68",
  ),
  cacao: contour(
    "142,96 146,85 156,78 169,75 179,75 189,79 197,87 202,97 201,106 194,113 182,117 161,118 148,112",
  ),
};
const pop = contour(
  "51,37 54,36 73,63 111,60 116,64 110,122 107,125 78,126 69,76",
);
const cream = contour(
  "122,52 123,43 130,35 140,30 151,30 160,34 167,41 170,50 168,60 162,69 152,75 139,76 128,70 123,63",
);

function fileName(url: string) {
  return url.split("/").pop()?.split("?")[0] ?? "";
}

function PicturePiece({
  product,
  cut,
}: {
  product: Product;
  cut?: ReturnType<typeof contour>;
}) {
  return (
    <span
      className={"studio-piece" + (cut ? "" : " studio-whole-photo")}
      style={{ aspectRatio: cut?.aspectRatio ?? 1.3 }}
    >
      <Image
        alt=""
        src={product.imageUrl}
        width={1400}
        height={785}
        unoptimized
        style={cut?.imageStyle}
        onError={(e) => {
          const name = fileName(product.imageUrl);
          const backup = "/images/products/" + name;
          if (
            product.imageUrl.includes("/rosinelda/products/") &&
            e.currentTarget.getAttribute("src") !== backup
          )
            e.currentTarget.src = backup;
        }}
      />
    </span>
  );
}

function flavorCut(p: Product) {
  const file = fileName(p.imageUrl);
  if (file === "helados_palo.webp") return pop;
  if (file !== "sabor_mora_mango.webp") return undefined;
  if (/mango/i.test(p.name)) return scoops.mango;
  if (/mora/i.test(p.name)) return scoops.berry;
  return scoops.cacao;
}

function Dessert({
  base,
  flavors,
  toppings,
}: {
  base: Product;
  flavors: Product[];
  toppings: Product[];
}) {
  return (
    <figure className="studio-dessert">
      <div className="studio-stage" aria-hidden="true">
        <div className="studio-light" />
        <div className="studio-shadow" />
        <div className="studio-composition" data-scoops={flavors.length}>
          <div className="studio-base" key={base.id}>
            <PicturePiece
              product={base}
              cut={
                base.slug === "cono-sencillo" &&
                fileName(base.imageUrl) === "cono_artesanal.webp"
                  ? singleCone
                  : cuts[fileName(base.imageUrl)]
              }
            />
          </div>
          {flavors.map((p, i) => (
            <div className="studio-scoop" key={p.id} data-slot={i}>
              <PicturePiece product={p} cut={flavorCut(p)} />
            </div>
          ))}
          {!!toppings.length && (
            <div className="studio-garnishes">
              {toppings.map((p, i) =>
                fileName(p.imageUrl) === "toppings_bar.webp" &&
                /cacao/.test(p.slug) ? (
                  <span key={p.id} className="studio-chips">
                    {Array.from({ length: 10 }, (_, idx) => (
                      <i key={idx} />
                    ))}
                  </span>
                ) : (
                  <span
                    className="studio-dollop"
                    key={p.id}
                    style={{
                      transform: `translateX(${Math.min(i, 2) * 15}px)`,
                    }}
                  >
                    <PicturePiece
                      product={p}
                      cut={
                        fileName(p.imageUrl) === "toppings_bar.webp"
                          ? cream
                          : undefined
                      }
                    />
                  </span>
                ),
              )}
            </div>
          )}
        </div>
      </div>
      <figcaption>
        {base.name}
        {flavors.length + toppings.length > 0 && (
          <small>
            {[
              flavors.length &&
                `${flavors.length} ${flavors.length === 1 ? "sabor extra" : "sabores extra"}`,
              toppings.length &&
                `${toppings.length} ${toppings.length === 1 ? "topping" : "toppings"}`,
            ]
              .filter(Boolean)
              .join(" + ")}
          </small>
        )}
      </figcaption>
    </figure>
  );
}
function shortName(p: Product) {
  return p.name.replace(/^(porción|topping)\s+/i, "");
}

export function SundaeStudio({
  products,
  ivaRateBps,
}: {
  products: Product[];
  ivaRateBps: number;
}) {
  const available = products.filter((p) => p.maxProducible > 0);
  const bases = available.filter(
    (p) => p.category === "conos" || p.category === "copas",
  );
  const flavors = available.filter((p) => p.category === "sabores");
  const toppings = available.filter((p) => p.category === "toppings");
  const [baseId, setBaseId] = useState(
    () => bases.find((p) => p.slug === "cono-artesanal-doble")?.id ?? bases[0]?.id,
  );
  const [flavorIds, setFlavorIds] = useState<number[]>([]);
  const [toppingIds, setToppingIds] = useState<number[]>([]);
  const [step, setStep] = useState<Step>("Base");
  const title = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const base = bases.find((p) => p.id === baseId) ?? bases[0];
  const selectedFlavors = flavors.filter((p) => flavorIds.includes(p.id));
  const selectedToppings = toppings.filter((p) => toppingIds.includes(p.id));
  const chosen = base ? [base, ...selectedFlavors, ...selectedToppings] : [];
  const totals = computeOrderTotals({
    lines: chosen.map((p) => ({ unitPriceCents: p.priceCents, quantity: 1 })),
    taxRateBps: ivaRateBps,
  });
  useEffect(() => {
    if (moved.current) title.current?.focus({ preventScroll: true });
  }, [step]);
  const changeStep = (next: Step) => {
    moved.current = true;
    setStep(next);
  };
  const stepIndex = steps.indexOf(step);
  const selectingFlavors = step === "Sabores";
  const extras = selectingFlavors ? flavors : toppings;
  const ids = selectingFlavors ? flavorIds : toppingIds;
  const setIds = selectingFlavors ? setFlavorIds : setToppingIds;
  const headings = {
    Base: "Elige la base",
    Sabores: "Agrega un sabor",
    Toppings: "Dale el toque final",
    Ficha: "Tu ficha de mostrador",
  };
  const hints = {
    Base: "Empieza con una especialidad de nuestra carta.",
    Sabores: "Puedes añadir hasta tres porciones extra.",
    Toppings: "Elige los que te gusten o continúa sin toppings.",
    Ficha: "Muestra esta combinación cuando pidas en el local.",
  };
  return (
    <section
      id="arma-tu-helado"
      className="sundae-studio"
      aria-labelledby="studio-title"
    >
      <div className="studio-wrap">
        <h2 id="studio-title">Arma tu helado</h2>
        {base ? (
          <div className="studio-board">
            <Dessert
              base={base}
              flavors={selectedFlavors}
              toppings={selectedToppings}
            />
            <div className="studio-mix">
              <nav
                className="studio-steps"
                aria-label="Pasos de tu combinación"
              >
                {steps.map((label, i) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => changeStep(label)}
                    aria-current={step === label ? "step" : undefined}
                  >
                    <span>{i + 1}</span>
                    {label}
                  </button>
                ))}
              </nav>
              <div className="studio-step-body">
                <h3 ref={title} tabIndex={-1}>
                  {headings[step]}
                </h3>
                <p>{hints[step]}</p>
                {step === "Base" && (
                  <>
                    <div
                      className="studio-formats"
                      role="group"
                      aria-label="Formato de la base"
                    >
                      {[
                        { id: "conos", label: "Cono", Icon: IceCreamCone },
                        { id: "copas", label: "Copa", Icon: IceCreamBowl },
                      ].map(({ id, label, Icon }) => {
                        const first = bases.find((p) => p.category === id);
                        return (
                          first && (
                            <button
                              aria-pressed={base.category === id}
                              type="button"
                              key={id}
                              onClick={() => {
                                if (base.category !== id) setBaseId(first.id);
                              }}
                            >
                              <Icon aria-hidden="true" />
                              {label}
                              {base.category === id && (
                                <Check size={16} aria-hidden="true" />
                              )}
                            </button>
                          )
                        );
                      })}
                    </div>
                    <label className="studio-select">
                      <span>Especialidad</span>
                      <select
                        value={base.id}
                        onChange={(e) => setBaseId(Number(e.target.value))}
                      >
                        {bases
                          .filter((p) => p.category === base.category)
                          .map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} · {formatUsd(p.priceCents)}
                            </option>
                          ))}
                      </select>
                      <ChevronDown aria-hidden="true" size={16} />
                    </label>
                  </>
                )}
                {(step === "Sabores" || step === "Toppings") && (
                  <div className="studio-extras">
                    {extras.map((p) => (
                      <label key={p.id}>
                        <input
                          type="checkbox"
                          checked={ids.includes(p.id)}
                          disabled={
                            !ids.includes(p.id) &&
                            selectingFlavors &&
                            selectedFlavors.length >= 3
                          }
                          onChange={(e) =>
                            setIds(
                              e.target.checked
                                ? [...ids, p.id]
                                : ids.filter((id) => id !== p.id),
                            )
                          }
                        />
                        <span>{shortName(p)}</span>
                        <small>+{formatUsd(p.priceCents)}</small>
                      </label>
                    ))}
                    {!extras.length && (
                      <p>
                        Hoy no quedan{" "}
                        {selectingFlavors ? "sabores extra" : "toppings"}.
                        Puedes continuar.
                      </p>
                    )}
                  </div>
                )}
                {step === "Ficha" && (
                  <dl className="studio-receipt">
                    {chosen.map((p) => (
                      <div key={p.id}>
                        <dt>{p.name}</dt>
                        <dd>{formatUsd(p.priceCents)}</dd>
                      </div>
                    ))}
                    <div>
                      <dt>IVA ({ivaRateBps / 100}%)</dt>
                      <dd>{formatUsd(totals.taxCents)}</dd>
                    </div>
                  </dl>
                )}
              </div>
              <div className="studio-action">
                <div>
                  <small>Total con IVA</small>
                  <output aria-label="Total con IVA" aria-live="polite">
                    {formatUsd(totals.totalCents)}
                  </output>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    changeStep(steps[(stepIndex + 1) % steps.length])
                  }
                >
                  {step === "Base"
                    ? "Elegir sabores"
                    : step === "Sabores"
                      ? "Elegir toppings"
                      : step === "Toppings"
                        ? "Ver mi ficha"
                        : "Editar mezcla"}
                  {step === "Ficha" ? (
                    <Pencil size={16} />
                  ) : (
                    <ArrowRight size={18} />
                  )}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <p>
            Hoy se han agotado las bases.{" "}
            <a href="#catalogo">Explora la carta</a>.
          </p>
        )}
      </div>
    </section>
  );
}
