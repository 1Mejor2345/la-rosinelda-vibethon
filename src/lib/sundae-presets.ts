// The catalog checks the ingredients together. Prices and names come from
// the current menu, just as they do for a sundae built one step at a time.
export const sundaePresets = [
  {
    id: "mora",
    es: "Mora de la Sierra",
    en: "Andean berry sundae",
    base: "armado-copa",
    flavors: ["bola-vainilla", "bola-mora-andina"],
    toppings: ["topping-fresa", "topping-barquillo"],
  },
  {
    id: "cacao",
    es: "Doble cacao",
    en: "Double chocolate",
    base: "armado-cono",
    flavors: ["bola-chocolate"],
    toppings: ["topping-chispas-cacao"],
  },
  {
    id: "tropical",
    es: "Split tropical",
    en: "Tropical split",
    base: "armado-split",
    flavors: ["bola-mango-maracuya", "bola-vainilla", "bola-mora-andina"],
    toppings: ["topping-chantilly-coulis", "topping-fresa"],
  },
] as const;
