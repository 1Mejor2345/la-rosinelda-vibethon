"use client";

import { useState, type ReactNode } from "react";
import { coneScoops, isSundaeFlavor, type SundaeSelection } from "@/lib/sundae-order";
import styles from "./cone-flavor-picker.module.css";

type Flavor = { id: number; slug: string; category: string; name: string; maxProducible: number };

export function ConeFlavorPicker({ cone, products, english = false, children }: {
  cone: { slug: string }; products: Flavor[]; english?: boolean;
  children: (selection: SundaeSelection | null) => ReactNode;
}) {
  const [first, setFirst] = useState(0);
  const [second, setSecond] = useState(0);
  const flavors = products.filter(product => isSundaeFlavor(product) && product.maxProducible > 0);
  const double = coneScoops(cone) === 2;
  const firstFlavor = flavors.find(flavor => flavor.id === first);
  const secondFlavor = flavors.find(flavor => flavor.id === second);
  const ready = firstFlavor && (!double || (secondFlavor && (first !== second || firstFlavor.maxProducible >= 2)));
  const selection = ready ? { flavorId: first, secondFlavorId: double ? second : undefined, extraFlavorIds: [], toppingIds: [] } : null;
  return <>
    <fieldset className={styles.picker}>
      <legend>{english ? (double ? "Choose both flavors" : "Choose your flavor") : (double ? "Elige tus dos sabores" : "Elige tu sabor")}</legend>
      <div className={styles.fields}>
        {(double ? [0, 1] : [0]).map(index => <label key={index}>
          <span>{english ? (index ? "Second scoop" : "First scoop") : (index ? "Segunda bola" : "Primera bola")}</span>
          <select value={index ? second : first} onChange={event => {
            const choice = Number(event.target.value);
            if (index) setSecond(choice);
            else {
              setFirst(choice);
              if (choice === second && secondFlavor && secondFlavor.maxProducible < 2) setSecond(0);
            }
          }}>
            <option value={0} disabled>{english ? "Select flavor" : "Escoge el sabor"}</option>
            {flavors.map(flavor => <option key={flavor.id} value={flavor.id}
              disabled={index === 1 && first === flavor.id && flavor.maxProducible < 2}>
              {flavor.name.replace(/^porci[oó]n\s+/i, "")}
            </option>)}
          </select>
        </label>)}
      </div>
      {!flavors.length && <p>{english ? "Flavors are sold out today." : "Hoy se agotaron los sabores."}</p>}
    </fieldset>
    {children(selection)}
  </>;
}
