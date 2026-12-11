import { CATEGORIES } from "@/db/schema";

const englishNames = {
  copas: "Sundaes", sabores: "Flavors", conos: "Cones", toppings: "Toppings",
  bebidas: "Drinks", postres: "Desserts & fruit",
};

export function menuCategories(english: boolean) {
  return CATEGORIES.map(category => ({
    ...category, label: english ? englishNames[category.id] : category.label,
  }));
}
