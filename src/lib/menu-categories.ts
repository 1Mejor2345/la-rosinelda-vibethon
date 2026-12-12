import { CATEGORIES } from "@/db/schema";

const englishNames = {
  copas: "Sundaes", sabores: "Ice pops", conos: "Cones", toppings: "Toppings",
  bebidas: "Drinks", postres: "Kitchen & fruit",
};

export function menuCategories(english: boolean) {
  return CATEGORIES.map(category => ({
    ...category, label: english ? englishNames[category.id] : category.id === "sabores" ? "Paletas" : category.label,
  }));
}
