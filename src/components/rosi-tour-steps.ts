import type { RosiPose } from "./RosiPortrait";
export type TourStep = { target: string; face: RosiPose; es: string; en?: string; editable?: boolean };

export const pickupSteps: TourStep[] = [
  { target: "#categorias", face: "saludo", es: "Busca tu antojo por categoría. Vamos a practicar sin cambiar tu pedido.", en: "Browse by category. Let’s practice without changing your order." },
  { target: '[data-tour="pickup-add"]', face: "feliz", es: "Toca Añadir para sumar un producto. Si tu carrito está vacío, te mostraré un ejemplo.", en: "Tap Add to put an item in your cart. If it’s empty, I’ll show you an example." },
  { target: '[data-tour="pickup-quantity"]', face: "pensativa", es: "Aquí puedes ajustar la cantidad o quitar un producto.", en: "Adjust quantities or remove an item here." },
  { target: '[data-tour="pickup-total"]', face: "sorpresa", es: "Revisa el total con IVA y los descuentos si los hay.", en: "Check the total including VAT and any discounts." },
  { target: '[data-tour="pickup-alias"]', face: "guino", editable: true, es: "Alias ficticio · sin datos personales. Escribe un apodo como Chispa y toca Siguiente.", en: "Fictional nickname · no personal details. Type a nickname like Sprinkles and tap Next." },
  { target: '[data-tour="pickup-payment"]', face: "entusiasmo", editable: true, es: "Prueba un método de pago. Aquí no se realizan cobros.", en: "Try a payment option. You won’t be charged." },
  { target: '[data-tour="pickup-confirm"]', face: "contenta", es: "Tras confirmar podrás seguir el pedido. En esta guía no se envía nada.", en: "After confirming, you can track your order. This tour won’t send anything." },
];

export const storefrontSteps: TourStep[] = [
  { target: ".scoop-button", face: "saludo", es: "Entra a la carta desde aquí.", en: "Start here to explore the menu." },
  { target: ".menu-filters", face: "pensativa", es: "Elige una categoría para filtrar la carta.", en: "Pick a category to filter the menu." },
  { target: ".product-tile:not(:has([data-sold-out]))", face: "sorpresa", es: "Abre una especialidad y añádela a tu pedido.", en: "Open a specialty and add it to your order." },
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
    { target: ".wr-pos-grid button:enabled", face: "feliz", es: "Elige un producto para añadirlo al pedido. Con el primero ya podrás cobrar." },
    { target: '[data-tour="builder"]', face: "entusiasmo", es: "Alterna entre el catálogo y el armador de helados." },
    { target: '[data-tour="pos-base"]', face: "feliz", es: "Elige la base del helado." },
    { target: '[data-tour="pos-flavors"]', face: "sorpresa", es: "Elige un sabor incluido y hasta dos bolas extra." },
    { target: '[data-tour="pos-toppings"]', face: "entusiasmo", es: "Añade los toppings que te pidan. Son opcionales." },
    { target: '[data-tour="checkout"]:enabled', face: "pensativa", es: "Revisa el total y elige cómo cobrar el pedido." },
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
    { target: 'td[data-label="Stock Actual"]', face: "pensativa", es: "Aquí ves cuánto queda de este insumo." },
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
