import type { getPublicCatalogData } from "./catalog";
import { formatUsd, saleUnitPrice, salePriceWithTax, taxIncludedLines, withTax } from "./money";
import { coneScoops, isSundaeBase, isSundaeFlavor } from "./sundae-order";
import { isMenuProduct } from "./menu-products";
import { suggestFromMenu, type RecipeMap } from "./rosi-menu";
import { publicPages } from "./public-seo";

type Catalog = Awaited<ReturnType<typeof getPublicCatalogData>>;
type Product = Catalog["products"][number];

const categoryQuestions = [
  { id: "sabores", match: /\b(sabor(?:es)?|flavou?rs?|scoops?)\b/, es: "Sabores disponibles", en: "Available flavors" },
  { id: "toppings", match: /\b(toppings?|coberturas?|extras?)\b/, es: "Toppings disponibles", en: "Available toppings" },
  { id: "copas", match: /\b(copas?|sundaes?)\b/, es: "Copas de la carta", en: "Sundaes on the menu" },
  { id: "conos", match: /\b(conos?|cones?)\b/, es: "Conos de la carta", en: "Cones on the menu" },
  { id: "bebidas", match: /\b(bebidas?|drinks?)\b/, es: "Bebidas de la carta", en: "Drinks on the menu" },
  { id: "postres", match: /\b(postres?|desserts?)\b/, es: "Postres de la carta", en: "Desserts on the menu" },
];

const commonWords = new Set(("que cual cuales el la los las de en un una uno unos unas del tienen tiene teneis venden hay tambien quiero saber quisiera sobre puedo pedir comprar cuesta cuestan vale valen cuanto cuantos precio precios sale salen por para con me puedes decir hoy disponible disponibles estan esta menu carta es son como " +
  "the a an your you do does any have sell with of for are is can i we me would like please what which tell about today cost costs price prices much how get buy order on menu there available availability in stock and").split(" "));

function normalized(text: string) {
  return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}

function matchingProducts(query: string, products: Product[]) {
  const exact = products.filter(product => (" " + query + " ").includes(" " + normalized(product.name) + " "));
  if (exact.length) return exact;
  const tokens = query.split(" ").filter(token => token.length > 1 && !commonWords.has(token));
  if (!tokens.length || tokens.every(token => categoryQuestions.some(group => group.match.test(token)))) return [];
  return products.filter(product => {
    const name = normalized(product.name).split(" ");
    const slug = product.slug.split("-");
    return tokens.every(token => name.includes(token) || slug.includes(token));
  });
}

export function replyToQuestion(question: string, data: Catalog, english: boolean, recipes: RecipeMap = new Map()) {
  const q = normalized(question);
  const { store } = data;
  const lang = english ? "en" : "es";
  const products = data.products.filter(product => !isSundaeBase(product));
  const scoops = products.reduce((sum, p) => sum + (isSundaeFlavor(p) ? p.maxProducible : 0), 0);
  const available = products.filter(product => product.maxProducible > 0 && coneScoops(product) <= scoops);
  const treats = available.filter(isMenuProduct);
  const t = (es: string, en: string) => english ? en : es;
  function productCard(p: Product, quantity = 1, price = salePriceWithTax(p, store.ivaRateBps), flavor?: Product) {
    const base = isSundaeBase(p) ? "?base=" + p.slug.slice("armado-".length) : "";
    const extra = isSundaeFlavor(p) || p.category === "toppings";
    const displayName = (item: Product) => item.name.replace(/^(Porción|Topping)\s+/i, "");
    const inStock = p.maxProducible >= quantity && coneScoops(p) * quantity <= scoops;
    return {
      id: p.id, name: displayName(p), category: p.category, quantity,
      flavor: flavor && displayName(flavor), imageUrl: p.imageUrl, offerPercent: p.offerPercent,
      priceFormatted: (extra ? "+" : "") + formatUsd(price), available: inStock,
      href: !inStock ? undefined : isMenuProduct(p)
        ? publicPages.menu[lang] + "#producto-" + encodeURIComponent(p.slug)
        : publicPages.home[lang] + base + "#arma-tu-helado",
    };
  }
  const answer = (reply: string, items: Product[] = [], escalate = false, directionsUrl?: string) => ({
    reply,
    matchedProducts: items.map(p => productCard(p)),
    suggestions: english ? ["Opening hours", "Get directions", "Specials"] : ["Horarios", "Cómo llegar", "Promociones"],
    needsEmailEscalation: escalate,
    suggestedSubject: escalate ? question.slice(0, 80) : "",
    directionsUrl,
  });

  // A negative preference is not an order for that ingredient. Descriptions
  // cannot guarantee a recipe is free of a particular food or allergen.
  const excludesFood = /\b(sin|no (quiero|me gusta|puedo comer|lleve)|without|don t (like|want)|no)\s+(?:el |la |los |las |any )?(?:chocolate|cacao|mani|nuts?|peanuts?|nueces|nuez|frutos? secos?|leche|milk|dairy|huevos?|eggs?|queso|cheese|azucar|sugar|cafe|coffee|crema|cream|lacteos?|frutas?|fruits?|fresas?|strawberr\w*|vainilla|vanilla|banana|mora)\b/.test(q);
  if (excludesFood || /\b(alerg\w*|allerg\w*|celiac\w*|lactos\w*|gluten|dairy free|dairy allergy|vegan[oa]?s?|vegetarian[oa]?s?|sugar free|nut free)\b/.test(q)) {
    return answer(t("Para confirmar ingredientes, alérgenos o necesidades alimentarias, consulta al equipo antes de elegir un producto.", "Please ask the team to confirm ingredients, allergens or dietary requirements before choosing an item."), [], true);
  }
  if (/\b(reserv\w*|booking|domicilios?|delivery|deliver|envios?|catering|cumpleanos?|birthday|wedding|bodas?|eventos?|events?|cotiz\w*|bulk|pedido grande|pedidos grandes|por mayor|reclamos?|quejas?|complaints?)\b/.test(q)) {
    return answer(t("El equipo del local puede revisar tu solicitud y confirmar los detalles. Déjales un mensaje aquí.", "The shop team can review your request and confirm the details. Leave them a message here."), [], true);
  }
  if (/\b(correo|e ?mail)\b/.test(q) && store.contactEmail) return answer(t("Puedes escribirnos a ", "Email us at ") + store.contactEmail + ".");
  if (/\b(telefono|numero de contacto|llamar|llamo|phone|telephone|call)\b/.test(q) && store.phone && !/demo/i.test(store.phone)) {
    return answer(t("Llámanos al ", "Call the shop at ") + store.phone + ".");
  }
  if (/\b(hablar con|escribir al|contactar al|contact the team|talk to|speak to|leave a message|dejar (un )?mensaje|dejar consulta|encargad[oa]|gerente|manager)\b/.test(q)) {
    return answer(t("Puedes dejar tu pregunta en el formulario para que la lea el equipo del local.", "Leave your question in the form for the shop team to read."), [], true);
  }
  if (/\b(contacto|contact details|contact info)\b/.test(q)) {
    const contact = [store.phone && !/demo/i.test(store.phone) ? store.phone : "", store.contactEmail].filter(Boolean);
    if (contact.length) return answer(contact.join(" · "));
  }

  if (/\b(huellitas?|huellas?|sellos?|fidelidad|canjear|premios?|loyalty|paw prints?|rewards?|stamps?)\b/.test(q)) {
    return { ...answer(t("Abre «Huellitas de Rosi» en tu pedido. Con tu tarjeta sumas una huella por compra pagada. Con diez puedes elegir un cono sencillo o un vaso de una bola gratis.", "Open “Rosi’s Paw Prints” in your order. With your card, each paid order earns one paw print. Ten get you a free single-scoop cone or cup.")), pickup: true };
  }
  if (/\b(historial|mis pedidos|seguir mi pedido|estado de mi pedido|order history|my orders|track my order|order status)\b/.test(q)) {
    return { ...answer(t("Si ya compraste desde este navegador, abre «Mis pedidos» en el carrito. Toca un pedido para ver su estado. También puedes escanear el QR del comprobante.", "If you’ve ordered in this browser, open “My orders” in the cart. Tap an order to check its status. You can also scan the QR code on your receipt.")), pickup: true };
  }
  if (/\b(hora de (retiro|recogida)|programar|agendar|pickup time|schedule (a |my )?(pickup|order))\b/.test(q)) {
    return { ...answer(t("Antes de pagar, busca «Hora de retiro en Ibarra» en tu pedido. Elige «Lo antes posible» o una de las horas disponibles para hoy o mañana.", "Before paying, look for “Pickup time in Ibarra” in your order. Choose “As soon as possible” or an available time today or tomorrow.")), pickup: true };
  }
  const hours = /\b(horarios?|horas?|abre[ns]?|abiert[oa]s?|apertura|atienden|atencion|cierr[ae]n?|cierre|hours?|opens?|opening|close[ds]?|closing)\b/.test(q);
  const directions = /\b(direcciones?|direccion|ubicacion|ubicad[oa]s?|donde (estan|queda|quedan|se encuentra)|como (llego|llegar)|localiz\w*|mapa|maps?|directions?|address|location|located|where (are you|is the shop)|get there|find you)\b/.test(q);
  if (hours || directions) {
    const lines = [];
    if (hours) {
      // Extract one time only for the single-interval format. A custom
      // multi-day schedule is always returned intact.
      const times = store.hours.match(/^[^\d]+·\s*(\d{1,2}:\d{2}(?:\s*[ap]m)?)\s*[–—-]\s*(\d{1,2}:\d{2}(?:\s*[ap]m)?)$/i);
      const opening = /\b(abre[ns]?|apertura|when do you open|what time do you open)\b/.test(q);
      const closing = /\b(cierr[ae]n?|cierre|when do you close|what time do you close)\b/.test(q);
      if (times && opening && !closing) lines.push(t("Abrimos a las ", "We open at ") + times[1] + ".");
      else if (times && closing && !opening) lines.push(t("Cerramos a las ", "We close at ") + times[2] + ".");
      else lines.push(t("Horario del local", "Shop hours") + " · " + store.hours + ".");
    }
    if (directions) lines.push(t("Nos encuentras en ", "Find us at ") + store.address + ".");
    const map = directions ? "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(store.address) : undefined;
    return answer(lines.join("\n"), [], false, map);
  }
  const quote = suggestFromMenu(question, data, english, recipes);
  if (quote) {
    // Alternatives are priced separately. In a combination, round the tax
    // once over the whole order so the displayed lines sum to the total.
    const totals = quote.combined ? taxIncludedLines(quote.lines.map(line =>
      saleUnitPrice(line.product) * line.quantity), store.ivaRateBps) : undefined;
    return {
      ...answer(quote.reply),
      matchedProducts: quote.lines.map(({ product, quantity, flavor }, i) =>
        productCard(product, quantity, totals?.[i] ?? withTax(saleUnitPrice(product) * quantity, store.ivaRateBps), flavor)),
    };
  }
  const wholeBanana = /\b(guineo|banano entero|banana entera|whole banana|base de (banana|banano))\b/.test(q);
  const takeawayCup = /\b(vaso para llevar|takeaway cup|paper cup)\b/.test(q);
  if (wholeBanana || takeawayCup || /\b(armar|armador|arma tu|bases?|combinar|combinacion|simulador|build|builder|customize|customise|custom (sundae|ice cream))\b/.test(q)) {
    const bases = data.products.filter(p => isSundaeBase(p) && p.maxProducible > 0);
    if (!bases.length || !available.some(isSundaeFlavor)) {
      return answer(t("Hoy se agotaron las combinaciones del armador.", "Custom sundaes are sold out today."));
    }
    if (wholeBanana || takeawayCup) {
      const base = bases.find(p => p.slug === (wholeBanana ? "armado-split" : "armado-vaso"));
      if (!base) return answer(t("Hoy puedes armar tu helado con estas otras bases.", "These other bases are available today."), bases);
      return answer(base.description, [base]);
    }
    return answer(t("Elige una base y el sabor de tu primera bola, que ya viene incluida. Puedes sumar hasta dos bolas extra y añadir toppings.", "Choose a base and a flavor for your included scoop. You can add up to two extra scoops and optional toppings."), bases);
  }
  if (/\b(recoger|retiro|retirar|pickup|pick up|takeaway|para llevar|carrito|cart|hacer (un )?pedido|place (an? |my )?order)\b/.test(q)) {
    return { ...answer(t("Abre «Pedir para recoger» y añade lo que te apetezca. En «Tu pedido» puedes cambiar cantidades, ver el IVA y probar el pago. Al confirmarlo recibirás un código de recogida de demostración.", "Open “Order for pickup” and add your favorites. In “Your order” you can change quantities, see the tax and try the payment. Once confirmed, you’ll receive a demo pickup code.")), pickup: true };
  }
  if (/\b(promoc\w*|descuentos?|ofertas?|combos?|2x1|specials?|offers?|discounts?|deals?)\b/.test(q)) {
    if (!data.promotions.length) return answer(t("Hoy no hay promociones activas en la carta.", "There are no active specials on the menu today."));
    const offers = data.promotions.map(p => "• " + p.title + (p.discountPercent > 0 ? " · " + p.discountPercent + "% " + t("de descuento", "off") : p.subtitle ? " · " + p.subtitle : ""));
    return answer([t("Promociones vigentes", "Current specials"), ...offers].join("\n"),
      treats.filter(p => data.promotions.some(offer => offer.productId === p.id)));
  }
  if (/\b(iva|impuesto[s]?|vat|tax)\b/.test(q)) return answer(t("La caja del simulador aplica un IVA del ", "The demo checkout applies VAT at ") + store.ivaRateBps / 100 + "%.");
  if (/\b(facturas?|facturacion|comprobantes?|receipts?|invoices?)\b/.test(q)) return answer(t("La caja genera un comprobante con código QR al completar el cobro. Si tienes una consulta sobre un comprobante, escríbele al equipo.", "The checkout generates a receipt with a QR code after payment. Message the team if you have a question about a receipt."), [], true);
  if (/\b(pag[oa]\w*|tarjetas?|efectivo|transferencias?|payment|pay|cash|cards?|bank transfer)\b/.test(q)) return answer(t("Para recoger puedes probar tarjeta o transferencia simuladas. La caja del personal también admite efectivo simulado.", "Pickup orders support simulated cards and transfers. The staff till also accepts simulated cash."));

  const named = matchingProducts(q, products);
  if (named.length) {
    if (named.length === 1) {
      const p = named[0];
      if (isSundaeFlavor(p)) return answer(t("Puedes elegir este sabor para una bola incluida. El precio de abajo corresponde a añadir una bola extra en el armador.", "Choose this flavor for an included scoop. The price below is for an extra scoop in the builder."), [p]);
      if (p.category === "toppings") return answer(t("Puedes elegir este topping en el último paso de «Arma tu helado».", "Choose this topping in the last step of the sundae builder."), [p]);
      return answer(p.description || t("Esto es lo que figura en la carta.", "Here is the current menu listing."), [p], p.maxProducible <= 0);
    }
    return answer(t("Estas especialidades coinciden con tu búsqueda.", "These items match your search."), named);
  }
  const categories = categoryQuestions.filter(group => group.match.test(q));
  const budget = /\b(asequibles?|barat\w*|economic\w*|affordable|cheap\w*|budget|menor precio|lowest price)\b/.test(q);
  const byPrice = (items: Product[]) => [...items].sort((a, b) => saleUnitPrice(a) - saleUnitPrice(b)).slice(0, 3);
  if (categories.length) {
    const items = available.filter(p => categories.some(c => c.id === "sabores" ? isSundaeFlavor(p) : c.id === p.category));
    const heading = categories.map(c => c.id === "sabores"
      ? t("El primer sabor está incluido en el armador. Estos son los precios por bola extra.", "Your first scoop is included in the builder. These are the extra scoop prices.")
      : c.id === "toppings" ? t("Elige los toppings después de escoger los sabores de tu helado.", "Choose toppings after picking your ice cream flavors.")
        : english ? c.en : c.es).join("\n");
    return answer(items.length ? heading : t("Hoy no quedan opciones disponibles de esa categoría.", "There are no available items in that category today."), budget ? byPrice(items) : items);
  }
  if (budget || /\b(precios|prices)\b/.test(q)) {
    const lowest = byPrice(treats);
    return answer(lowest.length ? t("Estas son las opciones disponibles de menor precio.", "These are the lowest-priced items available.") : t("Hoy no hay opciones disponibles en la carta.", "There are no available items on the menu today."), lowest);
  }
  if (/\b(recom\w*|favorit\w*|favourite\w*|estrella|popular|best seller|specialty|especialidad de la casa)\b/.test(q)) {
    const featured = treats.find(p => p.id === data.iceCreamOfTheDay?.id) ?? treats.find(p => p.featured) ?? treats[0];
    return featured ? answer(t("Te recomiendo ", "I’d recommend the ") + featured.name + ". " + featured.description, [featured])
      : answer(t("Hoy no hay especialidades disponibles en la carta.", "There are no specials available on the menu today."));
  }
  if (/^(?:ver (?:la |el )?|(?:la |el )?|show (?:me )?(?:the )?|the )?(?:carta|menu)$/.test(q)) {
    return answer(t("Abre «La carta», elige una categoría y toca una especialidad para ver su descripción, precio y disponibilidad.", "Open “Menu”, choose a category and tap an item to see its description, price and availability."));
  }
  return answer(t("Me falta información para responderte. Puedes dejar tu pregunta al equipo de la heladería.", "I don’t have enough information to answer that. You can leave your question for the shop team."), [], true);
}
