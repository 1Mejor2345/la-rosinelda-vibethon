"use client";

import { CatalogPhoto } from "./CatalogPhoto";
import { RosineldaLogo } from "./RosineldaLogo";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  IceCreamBowl,
  IceCreamCone,
  Pencil,
  Smartphone,
  X,
} from "lucide-react";
import type { getPublicCatalogData } from "@/lib/catalog";
import { computeOrderTotals, formatUsd, saleUnitPrice } from "@/lib/money";
import "./sundae-studio.css";

type Product = Awaited<
  ReturnType<typeof getPublicCatalogData>
>["products"][number];
type Step = "Base" | "Sabores" | "Toppings" | "Ficha";
const steps: Step[] = ["Base", "Sabores", "Toppings", "Ficha"];

// Silhouettes traced on the photographs at 300 × 168. Each contour stays attached
// to its source image, so a new photo in the catalog is always shown in full.
function contour(points: string, scoop?: { outline: string; drop: number }) {
  const parse = (outline: string) => outline.split(" ").map(point => point.split(",").map(Number));
  const polygon = (vertices: number[][]) =>
    "polygon(" + vertices.map(([cx, cy]) => cx / 3 + "% " + cy / 1.68 + "%").join(",") + ")";
  const coords = parse(points);
  const upper = scoop ? parse(scoop.outline) : [];
  const vertices = coords.concat(upper.map(([x, y]) => [x, y + (scoop?.drop ?? 0)]));
  const xs = vertices.map(([x]) => x),
    ys = vertices.map(([, y]) => y);
  const x = Math.min(...xs),
    y = Math.min(...ys);
  const width = Math.max(...xs) - x,
    height = Math.max(...ys) - y;
  const photo = {
    width: (300 / width) * 100 + "%",
    height: (168 / height) * 100 + "%",
    left: (-x / width) * 100 + "%",
    top: (-y / height) * 100 + "%",
  };
  return {
    aspectRatio: width / height,
    imageStyle: { ...photo, clipPath: polygon(coords) },
    scoopStyle: scoop ? { ...photo, top: ((scoop.drop - y) / height) * 100 + "%", clipPath: polygon(upper) } : undefined,
  };
}
const cuts: Record<string, () => ReturnType<typeof contour>> = {
  "cono_artesanal.webp": () => contour(
    "152.3,14.7 146,15 140,17.3 136.3,20 134.7,23 132.7,24.3 131.3,30.3 127,33.3 126.7,37 128.3,39 128.3,41.3 125.7,43.7 123.7,43 123.3,45.7 120.3,46.7 121,49.3 120.3,52 131,86 129,91 133,93.3 136.3,103.7 136.3,106.3 138.7,109 139.3,114.7 138.3,115.3 141.7,116.3 140,117.3 142,124.3 140,126.3 140.7,127.7 144,129 145.7,136 141.3,142 132.7,144.7 128.7,147.7 127.7,150.7 129.3,153 131.8,154.6 138.2,156.8 145.4,157.9 153.2,158 161.8,157.2 167.2,155.5 170.3,153.6 171.1,151.8 170.6,149.8 169.1,148 167.7,145.3 158,141.3 154.3,136.7 157.3,126 161,122.3 161,119.7 159.3,117.7 160.7,113.3 165,109.7 165.7,108 164,103 167,92.3 169.7,88 169,86 178,55.3 179.2,52.2 179,46.6 177.9,41.9 176.8,42 173.3,45.9 171.8,46.9 173.1,42.3 173.1,37.6 171.8,32.5 170.5,28.7 168.2,24.4 164.7,19.7 158.7,16",
  ),
  "copa_mix.webp": () => contour(
    "96.8,16.9 93.1,17.1 90.8,18.6 90.3,20.6 118,54.7 116.7,56.7 114.7,56.7 114,61 112,61 108,64 104.7,64.7 106.3,65.3 106.7,74 105.3,75.7 106.7,76.7 104.3,79.7 106.7,79.3 107.3,81 108.7,81 112,91 111.7,93.3 116,100.3 124.3,109.7 130.5,114.3 135.4,116.4 141.8,118.3 141.9,121.8 141.3,124.6 138.8,126.2 131.8,127.7 124.1,130 119.2,132.3 116.6,135.2 116.4,137.7 119.4,140.6 125.2,143.1 133,145.3 143.6,147.1 154.6,147.5 165.1,146.8 174.1,144.6 179.8,141.9 182.2,138.8 182,136.2 179,132.8 172.8,130.2 166,127.6 162.5,125.4 161.5,123.1 161.7,117.7 174,112.7 181.7,106 186,100.7 189.7,93.3 193.3,78.3 195,81.3 193.7,76.7 190,73.7 190.3,72.3 183.7,72 181.3,70.3 181.3,65 182.7,65 182.7,62.7 184.3,62.3 186,59.7 182.7,59.3 181.3,55 177.7,50 178,48.7 176.3,49.3 174.3,47.3 171.3,46.3 170,44 164.3,42.7 162.3,40.3 161,41 158.7,40.3 156,42.3 153.7,42.3 148.7,23.7 145.3,23.7 143.7,26.7 142.3,25.7 139,26.3 138.3,37.7 132,32.7 132.3,36 136,40.3 136.7,43.3 135.3,45.3 129.3,46.3 127.3,48.3 119.7,39.3 119,37 115,33.7 100.7,17.3",
  ),
  "copa_rosinelda.webp": () => contour(
    "133.7,18.3 128,22.7 129,35 131,39 129.7,39.3 127,45 127.7,46.7 123,47.7 119.3,51.7 117,61 114.7,63 115,67 117,69.3 115.3,70.7 113.3,76 110.3,77 109.3,79.3 112,82 110.7,83.7 109,83.7 108.3,82 105,83 101.3,87 101,90 103,91.7 109,93 113,95.3 117.7,100.3 120.7,105.7 125,108.3 124.7,111.7 134.4,122.5 135,128.3 134.8,133.1 133.2,137.6 130.1,140.6 123.9,142.8 121.2,145.4 120.5,148.1 121.9,150.7 125.8,153.3 132.2,155 140.1,155.8 148.4,155.5 156.1,153.7 160.2,151.2 161.6,148.7 160.8,146.3 157.6,143.6 151.6,140.9 148,137.2 145.8,132.6 145.1,127 145.3,122.1 146.7,118 152.7,109.7 160,92.3 163,89.3 168.7,86.7 165,86.3 166,85.3 169,85.3 169.7,82 171,80.7 165.7,78.7 166,77 164.7,75.7 165.3,73.3 164,71 164.7,64 163.7,60.7 154,50.7 155.7,46.7 154.7,40.7 152.3,39.3 149,41 148.3,38.7 145,39 146.7,36 145.3,25.7 148,20.7 146,21.3 143.3,26.7 141.7,27.3 138,20.3 135.3,18.3",
  ),
  "copa_tropical.webp": () => contour(
    "124,11.7 122.3,13 121.3,12.7 121.3,14 127.3,28 129.3,36 139.3,59 135.3,64.7 133.7,65 132,67 131.3,69.7 128.7,70 127.7,71.3 127,76.7 124.3,81.7 124.3,84.3 126.7,86.3 126.7,89.3 132.3,90.3 141,98 148,111.3 155,120.7 156.4,126 156.7,130.3 155.9,134.4 154.4,137.9 151.7,140 146.8,141 142.6,143.1 141.4,145.3 141.8,148 144.5,151 150,153.2 156.7,154.4 163.8,154.6 171,154.1 177.4,152.3 181.3,149.8 182.4,147.3 181.7,144.7 178.4,142.3 173.4,140.8 170.2,138.9 167.7,135.5 166.5,131 166.4,126.5 168.7,119 170.3,117.3 170.3,115.7 174.3,112.7 182,95 185.3,91.7 189,90.3 189.7,88.3 194.7,85 193,82 191.3,81.7 192,82 191,83.3 190,82.3 190.7,81 187,77 188.7,72.3 190,71.7 190.3,72.3 190.3,70 191.7,69 190.7,66 192,64.7 190,62.3 188.3,63.3 186,63 183.3,59.3 179,58.3 177.7,55.3 176.3,56.3 173.3,56.3 171.3,54.3 167.7,53.7 167,49 161.7,44 162.7,40.3 161.3,37.3 157.7,35.3 156.7,12 150,11 150.3,48 146,51.7 143,47.7 136.4,28.9 133.6,21.6 131.1,16.6 129.1,13.9 127.1,12.4",
  ),
  "copa_frisky.webp": () => contour(
    "132.7,22.7 129,24.3 123.3,31 124,42.3 122.7,44.3 116,40 115,41 115,44 116.3,48.3 110,44 108.7,45 114.3,52.3 114.7,54 113,55 115,58.3 120,59 122.3,60.3 124,69.3 126.7,73.3 125.7,76.3 129.7,82.3 130.3,86.3 138,104 138,106.7 140,108.7 140.6,113.5 142.8,118 143.5,121.7 144,128 143.6,132.5 142.3,136.9 139.6,139.3 134,140.5 130,142 128.1,143.9 128.2,145.6 130.8,147.7 136.7,149.5 144.7,150.4 152.1,150.5 159.6,150 165.4,148.8 169.6,146.5 170.5,144.8 169.9,143.2 166.4,141.4 160.6,140.1 156.6,139.4 154.1,137.3 153.8,133.9 154.6,130.4 156.4,125.4 157,122.3 159.3,119.3 159.3,117.7 162.3,115.3 166.3,107.7 166.7,103.3 169,97.7 169,93 171.3,87.3 172.7,68 179,62.3 179.3,61 176.3,58 177.7,52 175.3,50.7 175,45 170.7,42.3 169,43.3 167,41.7 166.3,38.7 167,28 163.3,24 160.3,23 154,23.3 151.7,24.3 150.7,27 147.7,26.3 144,30.3 139,23.7",
  ),
  "copa_amor.webp": () => contour(
    "199.3,11 197,12.3 195.3,12.3 194,11 191,12.3 189,10.7 171.1,50.2 168.9,50.4 166.4,50.6 165.5,46.7 163.7,45.4 163.1,42.2 162,38.6 161.3,36.4 158.7,35 160,32.3 159.7,28.7 154,22.7 152.7,22.7 146.3,29.7 147,34.3 144.3,39 141,41 140.3,42.7 137.3,43.7 138.3,48 137.7,49.3 115,21.3 111,21 108.7,21.7 106.7,23.7 106.7,25.3 127.7,52 125,58.3 125,61 126.7,64.7 124.7,67 121.7,68.3 121.7,72 124,75.7 120.3,79 124,82.3 122.7,84.3 123,94 129,104.7 134,109.7 138.3,112 139.3,111.7 146.7,117.3 150.3,123.7 150.2,128.5 149.9,133.9 148,136.7 144.3,139.1 139.6,140.8 136,143 134.7,145.4 135.4,147.6 139.2,149.6 144.6,151.1 153,152.2 161.5,151.8 169.8,150.5 175.9,148.5 178.5,146.3 178.6,144.8 176.1,142.7 170.8,140.7 166.7,139.2 163.7,136.6 162,132.9 161.4,127.3 162,122.5 169.7,111.7 176,108.7 181,103.7 184.7,96 183,96.3 187,91.3 188,88 188,82.3 186.3,82 187.7,81 185.7,81.7 187.7,79.3 186,80 187.3,78.3 183.3,77.7 183.7,75 181.3,74.3 181,68 177.7,59 192.3,29 192.7,26",
  ),
  "copa_payaso.webp": () => contour(
    "140.7,8.3 139,10 139,12.3 137.3,15 127.7,47.3 125.3,50.3 125.7,53 123.7,54.7 123.7,59 121,61.3 121,65 117.7,68 116.7,65 113.3,30 110.7,29 105.7,31.3 103.7,30.3 109,80.3 103.3,83.7 104,85 102.3,86 105.7,88 105.3,90 107,91.7 115.7,118.7 117.3,121.3 117.7,127.3 123,130.3 126.7,134 128.3,140 125.7,143 116.3,144.3 115,146.3 112,147.7 111.7,150.7 113.6,153.2 117.5,155.6 125.8,157.6 134.2,158.2 143.3,157.3 151.6,155.2 155,152.8 156.1,150.3 155.5,148.1 152.6,145.9 148.6,144.3 143.1,142.8 140.9,140.8 139.8,136.7 143.3,129.7 143.7,130.3 148.3,129.7 150.3,127.7 153.7,116.3 153.3,113.3 156,107.7 157.3,107 163.7,92.7 165.3,92 159.7,91.7 164.3,90.7 163.3,90.3 167,88.3 166.3,85.7 165.7,86.7 162.3,82.3 173.7,47 177,39.7 176.7,37 174.7,34.7 172.7,34.7 169,31.7 162.7,51 159.7,56.3 156,70.3 152.7,70 152.7,64 149.7,54 142.3,9.7",
  ),
  "banana_split.webp": () => contour(
    "33.7,76 34.7,86.3 42,99.7 41.3,100.7 61.8,116.8 81.8,128.1 103.7,138.3 118,143.3 133.4,147.1 145.8,148 156.9,147.5 169.2,145.4 181,143.1 192.3,140.3 213.7,132.3 234.3,121.3 251,110.3 254,107.3 254,105.7 260.3,99 264.3,89.7 263.7,79.7 257,69.7 257.7,67 240.3,53 211.3,35.3 196,28 179,23.3 163.7,17.3 153,15.3 140,15.3 126.3,18 115.7,23 96.7,28.7 73.7,39.3 48,54.3 45,57.3 43,56.7 39.7,59.3 40.3,63 36,69.3",
  ),
};
const singleCone = () => contour(
  "125.7,43.7 123.7,43 123.3,45.7 120.3,46.7 121,49.3 120.3,52 131,86 129,91 133,93.3 136.3,103.7 136.3,106.3 138.7,109 139.3,114.7 138.3,115.3 141.7,116.3 140,117.3 142,124.3 140,126.3 140.7,127.7 144,129 145.7,136 141.3,142 132.7,144.7 128.7,147.7 127.7,150.7 129.3,153 131.8,154.6 138.2,156.8 145.4,157.9 153.2,158 161.8,157.2 167.2,155.5 170.3,153.6 171.1,151.8 170.6,149.8 169.1,148 167.7,145.3 158,141.3 154.3,136.7 157.3,126 161,122.3 161,119.7 159.3,117.7 160.7,113.3 165,109.7 165.7,108 164,103 167,92.3 169.7,88 169,86 178,55.3 179.2,52.2 179,46.6 177.9,41.9 176.8,42 173.3,45.9 171.8,46.9 170.9,53.3 168.1,57.1 167,60 163.2,62.5 162.5,65.5 159.1,66.7 157.1,67.3 155.2,69.5 152.8,70.2 151.2,72.3 148.7,71.5 147.2,70.3 144.9,70.7 142.4,68.8 139.6,68.6 137.2,66.4 134,65.7 131.8,63.2 129.4,61.6 127.7,58.6 125.5,55.8 124.2,53.9 123.8,50.2 124.1,47.3 125.7,43.7",
  { drop: 22.4, outline: "152.3,14.7 146,15 140,17.3 136.3,20 134.7,23 132.7,24.3 131.3,30.3 127.4,33.3 126.7,36.6 127.7,38.7 128.4,40.1 128.8,43.3 130.2,46.4 132.7,48.3 135.3,49.3 138.7,49.3 142.8,49.4 147.4,49.1 153.5,49.8 159,50.4 165.2,51 168.3,49.9 170.1,47.7 171.7,45.2 172.5,42.3 173,37.6 171.8,32.5 170.5,28.7 168.2,24.4 164.7,19.7 158.7,16" },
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
      style={cut ? { aspectRatio: cut.aspectRatio } : undefined}
    >
      {cut?.scoopStyle && <CatalogPhoto src={product.imageUrl} sizes="640px" style={cut.scoopStyle} />}
      <CatalogPhoto src={product.imageUrl} sizes="640px" style={cut?.imageStyle} />
    </span>
  );
}

// Square details on the original 1344 × 756 ingredient photographs.
const ingredientDetails: Record<string, { file: string; x: number; y: number; size: number }> = {
  "bola-mora-andina": { file: "sabor_mora_mango.webp", x: 350, y: 196, size: 324 },
  "bola-mango-maracuya": { file: "sabor_mora_mango.webp", x: 644, y: 102, size: 294 },
  "topping-chantilly-coulis": { file: "toppings_bar.webp", x: 505, y: 82, size: 310 },
  "topping-chispas-cacao": { file: "toppings_bar.webp", x: 929, y: 73, size: 314 },
};

const compactIngredientNames: Record<string, string> = {
  "Mora Andina": "Mora",
  "Andean Blackberry": "Blackberry",
  "Mango Tropical": "Mango",
  "Tropical Mango": "Mango",
  "Chantilly y Mora": "Chantilly",
  "Whipped Cream & Blackberry": "Cream",
  "Cacao y Crocantes": "Cacao",
  "Cocoa & Cookie Crunch": "Cocoa",
};

function IngredientList({
  title,
  items,
  kind,
}: {
  title: string;
  items: Product[];
  kind: "flavors" | "toppings";
}) {
  return (
    <div className={"studio-ingredients studio-" + kind}>
      {items.length > 0 && (
        <>
          <span className="studio-side-title">{title}</span>
          <ul aria-label={title} tabIndex={items.length > 2 ? 0 : undefined}>
            {items.map((product) => {
              const detail = ingredientDetails[product.slug];
              const localPhoto = detail && "/images/products/" + detail.file;
              const source = product.imageUrl.split("?")[0];
              const original = detail && (source === localPhoto || source.endsWith("/rosinelda/products/" + detail.file));
              const name = shortName(product);
              return (
                <li key={product.id} title={name}>
                  <span className={original ? "studio-sample studio-sample-detail" : "studio-sample"}>
                    <CatalogPhoto
                      src={product.imageUrl} sizes={original ? "280px" : "64px"}
                      style={original ? {
                        width: (1344 / detail.size) * 100 + "%",
                        left: (-detail.x / detail.size) * 100 + "%",
                        top: (-detail.y / detail.size) * 100 + "%",
                      } : undefined}
                    />
                  </span>
                  <span className="studio-ingredient-name">{name}</span>
                  <span className="studio-ingredient-compact" aria-hidden="true">{compactIngredientNames[name] ?? name}</span>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

function Dessert({
  english,
  base,
  flavors,
  toppings,
}: {
  english: boolean;
  base: Product;
  flavors: Product[];
  toppings: Product[];
}) {
  const source = base.imageUrl.split(/[?#]/, 1)[0];
  const name = fileName(source);
  const file = source === "/images/products/" + name || source.endsWith("/rosinelda/products/" + name) ? name : "";
  const makeCut =
    base.slug === "cono-sencillo" && file === "cono_artesanal.webp"
      ? singleCone
      : cuts[file];
  const cut = useMemo(() => makeCut?.(), [makeCut]);
  return (
    <figure className="studio-dessert">
      <div className="studio-stage" data-wide-base={!cut || cut.aspectRatio > 1.2 ? true : undefined}>
        <div className="studio-light" aria-hidden="true" />
        <IngredientList title={english ? "Flavors" : "Sabores"} kind="flavors" items={flavors} />
        <div className="studio-center" aria-hidden="true">
          <div
            className="studio-base"
            key={base.id}
            style={{ "--base-ratio": cut?.aspectRatio ?? 16 / 9 } as CSSProperties}
          >
            <PicturePiece product={base} cut={cut} />
          </div>
        </div>
        <IngredientList title="Toppings" kind="toppings" items={toppings} />
      </div>
      <figcaption>{base.name}</figcaption>
    </figure>
  );
}
function shortName(p: Product) {
  return p.name.replace(/^(porción|topping)\s+/i, "");
}

export function SundaeStudio({
  products,
  ivaRateBps,
  english = false,
}: {
  english?: boolean;
  products: Product[];
  ivaRateBps: number;
}) {
  const available = products.filter((p) => p.maxProducible > 0);
  const bases = available.filter(
    (p) => p.category === "conos" || p.category === "copas",
  );
  const flavors = available.filter(
    (p) => p.category === "sabores" && p.slug !== "heladito-de-palo",
  );
  const toppings = available.filter((p) => p.category === "toppings");
  const [baseId, setBaseId] = useState(
    () =>
      bases.find((p) => p.slug === "cono-artesanal-doble")?.id ?? bases[0]?.id,
  );
  const [flavorIds, setFlavorIds] = useState<number[]>([]);
  const [toppingIds, setToppingIds] = useState<number[]>([]);
  const [step, setStep] = useState<Step>("Base");
  const board = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const counterCard = useRef<HTMLDialogElement>(null);
  const moved = useRef(false);
  const base = bases.find((p) => p.id === baseId) ?? bases[0];
  const selectedFlavors = flavors.filter((p) => flavorIds.includes(p.id));
  const selectedToppings = toppings.filter((p) => toppingIds.includes(p.id));
  const chosen = base ? [base, ...selectedFlavors, ...selectedToppings] : [];
  const totals = computeOrderTotals({
    lines: chosen.map((p) => ({ unitPriceCents: saleUnitPrice(p), quantity: 1 })),
    taxRateBps: ivaRateBps,
  });
  useEffect(() => {
    if (moved.current) {
      title.current?.parentElement?.scrollTo({ top: 0, behavior: "instant" });
      title.current?.focus({ preventScroll: true });
    }
  }, [step]);
  // Someone can arrive partway down the page. Bring the work area back together
  // on their first edit there, then leave the page still while it fits.
  function keepBoardInView() {
    const el = board.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const header = document.querySelector(".parlor-header")?.getBoundingClientRect().bottom ?? 0;
    const dock = document.getElementById("parlor-main-nav");
    const bottom = dock && getComputedStyle(dock).position === "fixed"
      ? dock.getBoundingClientRect().top : window.innerHeight;
    if (rect.height <= bottom - header && (rect.top < header || rect.bottom > bottom)) {
      el.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }
  const changeStep = (next: Step) => {
    keepBoardInView();
    moved.current = true;
    setStep(next);
  };
  const stepIndex = steps.indexOf(step);
  const selectingFlavors = step === "Sabores";
  const extras = selectingFlavors ? flavors : toppings;
  const ids = selectingFlavors ? flavorIds : toppingIds;
  const setIds = selectingFlavors ? setFlavorIds : setToppingIds;
  const headings = {
    Base: english ? "Choose a base" : "Elige la base",
    Sabores: english ? "Add a flavor" : "Agrega un sabor",
    Toppings: english ? "Pick your toppings" : "Dale el toque final",
    Ficha: english ? "Your sundae" : "Tu combinación",
  };
  const labels = english
    ? { Base: "Base", Sabores: "Flavors", Toppings: "Toppings", Ficha: "Summary" }
    : { Base: "Base", Sabores: "Sabores", Toppings: "Toppings", Ficha: "Ficha" };
  const actions = english
    ? { Base: "Choose flavors", Sabores: "Choose toppings", Toppings: "View summary", Ficha: "Show at counter" }
    : { Base: "Elegir sabores", Sabores: "Elegir toppings", Toppings: "Ver mi ficha", Ficha: "Mostrar en caja" };
  return (
    <section
      id="arma-tu-helado"
      className="sundae-studio"
      aria-labelledby="studio-title"
    >
      <div className="studio-wrap">
        <h2 id="studio-title">{english ? "Build your sundae" : "Arma tu helado"}</h2>
        {base ? (
          <div className="studio-board" ref={board}>
            <Dessert
              english={english}
              base={base}
              flavors={selectedFlavors}
              toppings={selectedToppings}
            />
            <div className="studio-mix" onChange={keepBoardInView}>
              <nav
                className="studio-steps"
                aria-label={english ? "Sundae builder steps" : "Pasos de tu combinación"}
              >
                {steps.map((label, i) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => changeStep(label)}
                    aria-current={step === label ? "step" : undefined}
                  >
                    <span>{i + 1}</span>
                    {labels[label]}
                  </button>
                ))}
              </nav>
              <div className="studio-step-body" data-step={step} role="region" aria-labelledby="studio-step-heading" tabIndex={0}>
                <h3 id="studio-step-heading" ref={title} tabIndex={-1}>
                  {headings[step]}
                </h3>
                {step === "Sabores" && <small className="studio-note">{english ? "Up to 3" : "Hasta 3"}</small>}
                {step === "Toppings" && <small className="studio-note">{english ? "Optional" : "Opcional"}</small>}
                {step === "Base" && (
                  <>
                    <div
                      className="studio-formats"
                      role="group"
                      aria-label={english ? "Base style" : "Formato de la base"}
                    >
                      {[
                        { id: "conos", label: english ? "Cone" : "Cono", Icon: IceCreamCone },
                        { id: "copas", label: english ? "Sundae" : "Copa", Icon: IceCreamBowl },
                      ].map(({ id, label, Icon }) => {
                        const first = bases.find((p) => p.category === id);
                        return (
                          first && (
                            <button
                              aria-pressed={base.category === id}
                              type="button"
                              key={id}
                              onClick={() => {
                                keepBoardInView();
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
                      <span>{english ? "Specialty" : "Especialidad"}</span>
                      <select
                        value={base.id}
                        onChange={(e) => setBaseId(Number(e.target.value))}
                      >
                        {bases
                          .filter((p) => p.category === base.category)
                          .map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} · {formatUsd(saleUnitPrice(p))}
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
                        <small>+{formatUsd(saleUnitPrice(p))}</small>
                      </label>
                    ))}
                    {!extras.length && (
                      <p>
                        {english
                          ? `No extra ${selectingFlavors ? "flavors" : "toppings"} are available today. You can continue.`
                          : `Hoy no quedan ${selectingFlavors ? "sabores extra" : "toppings"}. Puedes continuar.`}
                      </p>
                    )}
                  </div>
                )}
                {step === "Ficha" && (
                  <>
                    <dl className="studio-receipt">
                      {chosen.map((p) => (
                        <div key={p.id}>
                          <dt>{p.name}</dt>
                          <dd>{formatUsd(saleUnitPrice(p))}</dd>
                        </div>
                      ))}
                      <div>
                        <dt>{english ? "VAT" : "IVA"} ({ivaRateBps / 100}%)</dt>
                        <dd>{formatUsd(totals.taxCents)}</dd>
                      </div>
                    </dl>
                    <p className="studio-receipt-note">
                      {english ? "Show your choices to the team to check availability." : "Muestra tu selección al equipo para consultar disponibilidad."}
                    </p>
                  </>
                )}
              </div>
              <div className="studio-action">
                <div>
                  <small>{english ? "Est. incl. VAT" : "Estimado con IVA"}</small>
                  <output aria-label={english ? "Estimate including VAT" : "Estimado con IVA"} aria-live="polite">
                    {formatUsd(totals.totalCents)}
                  </output>
                </div>
                <button
                  type="button"
                  aria-haspopup={step === "Ficha" ? "dialog" : undefined}
                  onClick={() => {
                    if (step === "Ficha") counterCard.current?.showModal();
                    else changeStep(steps[stepIndex + 1]);
                  }}
                >
                  {actions[step]}
                  {step === "Ficha" ? (
                    <Smartphone size={17} aria-hidden="true" />
                  ) : (
                    <ArrowRight size={18} aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
            {step === "Ficha" && (
              <dialog ref={counterCard} className="studio-counter-card" aria-labelledby="studio-card-base">
                <header>
                  <RosineldaLogo size="sm" />
                  <button type="button" aria-label={english ? "Close card" : "Cerrar ficha"}
                    onClick={() => counterCard.current?.close()}>
                    <X size={20} aria-hidden="true" />
                  </button>
                </header>
                <h3 id="studio-card-base">{base.name}</h3>
                <dl className="studio-card-choices">
                  {[
                    { label: english ? "Extra flavors" : "Sabores extra", choices: selectedFlavors },
                    { label: "Toppings", choices: selectedToppings },
                  ].map(({ label, choices }) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{choices.length ? choices.map(shortName).join(" · ") : (english ? "None added" : "Sin agregar")}</dd>
                    </div>
                  ))}
                  <div className="studio-card-total">
                    <dt>{english ? "Estimate incl. VAT" : "Estimado con IVA"}</dt>
                    <dd>{formatUsd(totals.totalCents)}</dd>
                  </div>
                </dl>
                <p>{english ? "Check availability and the final price at the counter." : "Confirma en caja la disponibilidad y el precio final."}</p>
                <button type="button" className="studio-card-edit" onClick={() => {
                  counterCard.current?.close();
                  changeStep("Base");
                }}>
                  <Pencil size={16} aria-hidden="true" />{english ? "Edit sundae" : "Editar combinación"}
                </button>
              </dialog>
            )}
          </div>
        ) : (
          <p>
            {english ? "Our bases are sold out today." : "Hoy se han agotado las bases."}{" "}
            <a href="#catalogo">{english ? "Explore the menu" : "Explora la carta"}</a>.
          </p>
        )}
      </div>
    </section>
  );
}
