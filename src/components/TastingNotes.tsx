import { Suspense, use, type CSSProperties } from "react";
import type { getPublicCatalogData } from "@/lib/catalog";
import { formatUsd, salePriceWithTax } from "@/lib/money";
import { PickupProductAction } from "./PickupProductAction";
import "./tasting-notes.css";

// Positions refer to visible details in the four cover photos, not a complete recipe.
type Note = [es: string, en: string, x: number, y: number];
const photos: Record<string, Note[]> = {
  rosinelda: [
    ["Fresa", "Strawberry", 46, 16],
    ["Helado de crema", "Ice cream", 53, 35],
    ["Fruta fresca", "Fresh fruit", 42, 69],
  ],
  granizado: [
    ["Hielo raspado", "Shaved ice", 46, 28],
    ["Jarabe frutal", "Fruit syrup", 59, 24],
  ],
  waffle: [
    ["Helado", "Ice cream", 40, 37],
    ["Chantilly", "Whipped cream", 62, 55],
    ["Waffle tibio", "Warm waffle", 48, 70],
  ],
  amor: [
    ["Helado", "Ice cream", 49, 34],
    ["Salsa de la casa", "House sauce", 60, 28],
    ["Frutos rojos", "Berries", 40, 75],
  ],
};

type Props = {
  catalog: ReturnType<typeof getPublicCatalogData>;
  english: boolean;
  item: { id: string; slug: string };
  label: string;
};

function Caption({ catalog, english, item, label }: Props) {
  const { products, store } = use(catalog);
  const product = products.find(p => p.slug === item.slug);
  return <>
    <h2 id="tasting-title">{product?.name ?? label}</h2>
    {product ? <>
      <p>{product.description}</p>
      <div className="tasting-order">
        <strong>{formatUsd(salePriceWithTax(product, store.ivaRateBps))}</strong>
        <PickupProductAction product={product} english={english} />
      </div>
    </> : <p>{english ? "Currently unavailable" : "Por ahora no está disponible"}</p>}
  </>;
}

export function TastingNotes(props: Props) {
  const { item, english, label } = props;
  return (
    <div id="tasting" role="region" aria-labelledby="tasting-title">
      <ul className="tasting-notes" key={item.id} aria-label={english ? "In the photo" : "En la foto"}>
        {photos[item.id].map(([es, en, x, y], i) => {
          const curve = ["Q 28 28 16 26", "Q 78 39 85 34", "Q 24 70 16 76"][i];
          return <li key={es} style={{ "--order": i, "--x": x + "%", "--y": y + "%" } as CSSProperties}>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <path d={`M ${x} ${y} ${curve}`} vectorEffect="non-scaling-stroke" />
            </svg>
            <span>{english ? en : es}</span>
          </li>;
        })}
      </ul>
      <div className="tasting-copy" aria-live="polite">
        <div key={item.slug}>
          <Suspense fallback={<h2 id="tasting-title">{label}</h2>}>
            <Caption {...props} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
