import type { RosiPose } from "./RosiPortrait";
export type TourStep = { target: string; face: RosiPose; es: string; en?: string };

export const storefrontSteps: TourStep[] = [
  { target: ".scoop-button", face: "saludo", es: "Entra a la carta desde aquí.", en: "Start here to explore the menu." },
  { target: ".menu-filters", face: "pensativa", es: "Elige una categoría para filtrar la carta.", en: "Pick a category to filter the menu." },
  { target: ".product-tile", face: "sorpresa", es: "Abre una especialidad y añádela a tu pedido.", en: "Open a specialty and add it to your order." },
  { target: ".studio-mix", face: "entusiasmo", es: "Elige la base y el sabor de tu primera bola. Después puedes sumar extras.", en: "Pick a base and the flavor of your included scoop. Then add any extras you like." },
  { target: '[data-tour="specials"]', face: "feliz", es: "Desliza o usa las flechas para ver las promociones.", en: "Swipe or use the arrows to browse the specials." },
  { target: "#galeria", face: "sorpresa", es: "Abre el álbum para hojear las portadas, ver las fotos y reproducir los videos.", en: "Open the album to browse our posters, see photographs and play the films." },
  { target: ".parlor-visit-link", face: "guino", es: "Abre el mapa para llegar a la heladería.", en: "Open the map for directions to the shop." },
  { target: ".footer-layout", face: "relajada", es: "Aquí están los contactos y las redes de la heladería.", en: "Find the shop’s contact details and social channels here." },
  { target: ".help-launcher", face: "contenta", es: "Tócame cuando quieras preguntar algo.", en: "Tap me whenever you have a question." },
];

const teamNavigation: TourStep = {
  target: ".wr-sidebar .wr-nav a[aria-current], .wr-mobile-open",
  face: "guino",
  es: "Cambia de herramienta en el menú. Cada pantalla tiene su guía.",
};

const staffSteps: Record<string, TourStep[]> = {
  "/pos": [
    { target: '[aria-label="Buscar producto"]', face: "saludo", es: "Busca una especialidad por su nombre." },
    { target: ".wr-pos-grid button", face: "feliz", es: "Toca un producto para añadirlo al pedido." },
    { target: '[data-tour="builder"]', face: "entusiasmo", es: "Alterna entre el catálogo y el armador de helados." },
    { target: '[data-tour="checkout"]', face: "pensativa", es: "Revisa el total y elige cómo cobrar el pedido." },
  ],
  "/admin/panel": [
    { target: ".wr-kpis > div", face: "saludo", es: "Consulta aquí el total vendido hoy." },
    { target: '[data-tour="payments"]', face: "pensativa", es: "Compara las ventas por forma de pago." },
    { target: '[data-tour="tax"]', face: "sorpresa", es: "Revisa el IVA que utiliza la caja." },
    { target: '[data-tour="support"]', face: "feliz", es: "Aquí llegan las consultas que dejaron con Rosi." },
  ],
  "/admin/catalogo": [
    { target: '[data-tour="products"]', face: "saludo", es: "Abre el catálogo de productos de la carta." },
    { target: 'td[data-label="Acciones"] button', face: "pensativa", es: "Edita el precio, la foto o la receta de un producto." },
    { target: '[data-tour="offers"]', face: "entusiasmo", es: "Consulta y edita las promociones de la heladería." },
  ],
  "/admin/inventario": [
    { target: '[data-tour="supplies"]', face: "saludo", es: "Consulta las existencias de cada insumo." },
    { target: 'td[data-label="Stock Actual"]', face: "pensativa", es: "Compara la cantidad disponible con el mínimo." },
    { target: 'td[data-label="Acción"] button', face: "sorpresa", es: "Registra aquí un ingreso o un ajuste de stock." },
    { target: '[data-tour="movements"]', face: "contenta", es: "Consulta el historial de entradas y salidas." },
  ],
  "/facturacion": [
    { target: '[data-tour="invoices"]', face: "saludo", es: "Aquí están los comprobantes de las ventas." },
    { target: 'input[type="search"]', face: "pensativa", es: "Busca una factura por número o cliente." },
    { target: '[data-tour="attempts"]', face: "sorpresa", es: "Revisa el resultado de cada intento de cobro." },
  ],
  "/cocina": [
    { target: '[data-stage="preparing"]', face: "saludo", es: "Los pedidos cobrados entran en preparación." },
    { target: '[data-stage="ready"]', face: "feliz", es: "Aquí aparecen los pedidos listos para entregar." },
    { target: '[data-stage="delivered"]', face: "contenta", es: "Consulta los pedidos que ya se entregaron." },
  ],
};

export function stepsForStaff(path: string) {
  return [...(staffSteps[path] ?? []), teamNavigation];
}
