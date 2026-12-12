import { Cherry, Coffee, IceCreamBowl } from "lucide-react";

export function CategoryStrip({ english, onChoose }: { english: boolean; onChoose?: (id: string) => void }) {
  return (
    <div className="counter-strip">
      <div className="parlor-width">
        {[
          { label: english ? "Ice cream" : "Heladería", id: "copas", Icon: IceCreamBowl },
          { label: english ? "Fresh fruit" : "Frutería", id: "postres", Icon: Cherry },
          { label: english ? "Coffee" : "Cafetería", id: "bebidas", Icon: Coffee },
        ].map(({ label, id, Icon }) => (
          <a href={onChoose ? "#catalogo" : (english ? "/en/menu#" : "/carta#") + id} key={id} onClick={onChoose ? () => onChoose(id) : undefined}>
            <Icon aria-hidden="true" />
            {label}
          </a>
        ))}
      </div>
    </div>
  );
}
