import type { getPublicCatalogData } from "./catalog";
import { formatUsd, saleUnitPrice, salePriceWithTax, taxIncludedLines, withTax } from "./money";
import { coneScoops, isSundaeBase, isSundaeFlavor } from "./sundae-order";
import { isMenuProduct } from "./menu-products";
import { suggestFromMenu, type RecipeMap } from "./rosi-menu";
import { publicPages } from "./public-seo";

type Catalog = Awaited<ReturnType<typeof getPublicCatalogData>>;
type Product = Catalog["products"][number];
export type AssistantContext = { contextProductId?: number; section?: string; canTour?: boolean };
export type AssistantAction = {
  kind: "link" | "video" | "photo" | "tour" | "question";
  label: string;
  href?: string;
  question?: string;
  poster?: string;
};

const link = (label: string, href: string): AssistantAction => ({ kind: "link", label, href });
const followUp = (question: string): AssistantAction => ({ kind: "question", label: question, question });

// Only offer media from the same set of assets used by the storefront.
function mediaActions(p: Product, english: boolean) {
  if (!isMenuProduct(p)) return [];
  const media = [p.videoUrl, p.imageUrl, ...p.galleryMedia.map(m => m.url)]
    .filter((url): url is string => !!url &&
      /^(?:\/(?:images|videos|media)\/|https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/rosinelda\/)[\w./-]+$/i.test(url) &&
      !url.includes(".."));
  const poster = media.find(url => /\.(?:jpe?g|webp|avif|png)$/i.test(url));
  const video = media.find(url => /\.(?:mp4|webm)$/i.test(url));
  const actions: AssistantAction[] = [];
  if (video) actions.push({ kind: "video", label: (english ? "Video of " : "Video de ") + p.name, href: video, poster });
  if (poster) actions.push({ kind: "photo", label: (english ? "Photo of " : "Foto de ") + p.name, href: poster });
  return actions;
}

const categoryQuestions = [
  { id: "sabores", match: /\b(sabor(?:es)?|flavou?rs?|scoops?)\b/, es: "Sabores disponibles", en: "Available flavors" },
  { id: "toppings", match: /\b(toppings?|coberturas?|extras?)\b/, es: "Toppings disponibles", en: "Available toppings" },
  { id: "copas", match: /\b(copas?|sundaes?)\b/, es: "Copas de la carta", en: "Sundaes on the menu" },
  { id: "conos", match: /\b(conos?|cones?)\b/, es: "Conos de la carta", en: "Cones on the menu" },
  { id: "paletas", match: /\b(paletas?|heladitos? de palo|ice pops?|popsicles?)\b/, es: "Paletas disponibles", en: "Available ice pops" },
  { id: "bebidas", match: /\b(bebidas?|drinks?)\b/, es: "Bebidas de la carta", en: "Drinks on the menu" },
  { id: "postres", match: /\b(postres?|desserts?)\b/, es: "Postres de la carta", en: "Desserts on the menu" },
];

const commonWords = new Set(("que cual cuales el la los las de en un una uno unos unas del tienen tienes tiene teneis venden hay tambien quiero saber quisiera sobre puedo pedir comprar cuesta cuestan vale valen cuanto cuantos precio precios sale salen por para con me puedes decir hoy disponible disponibles estan esta menu carta es son como " +
  "the a an your you do does any have sell with of for are is can i we me would like please what which tell about today cost costs price prices much how get buy order on menu there available availability in stock and").split(" "));

function normalized(text: string) {
  return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}

function openNow(hours: string) {
  const range = /^(?:lunes a domingo|todos los dias|diario|daily) · (\d{1,2}:\d{2}(?: [ap]m)?)\s*[-–—]\s*(\d{1,2}:\d{2}(?: [ap]m)?)$/.exec(
    hours.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""));
  if (!range) return;
  const minutes = (value: string) => {
    const [hour, minute] = value.split(":").map(n => parseInt(n, 10));
    return (value.endsWith("m") ? hour % 12 + (value.endsWith("pm") ? 12 : 0) : hour) * 60 + minute;
  };
  const now = minutes(new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit", minute: "2-digit", timeZone: "America/Guayaquil",
  }).format(new Date()));
  if (minutes(range[1]) < minutes(range[2])) return now >= minutes(range[1]) && now < minutes(range[2]);
}

function matchingProducts(query: string, products: Product[]) {
  const exact = products.filter(product => (" " + query + " ").includes(" " + normalized(product.name) + " "));
  if (exact.length) return exact;
  const tokens = query.split(" ").filter(token => token.length > 1 && !commonWords.has(token));
  if (!tokens.length || tokens.every(token => categoryQuestions.some(group => group.match.test(token)))) return [];
  return products.filter(product => {
    const name = normalized(product.name).split(" ");
    const slug = product.slug.split("-");
    return tokens.every(token => [token, token.replace(/s$/, "")].some(word => name.includes(word) || slug.includes(word)));
  });
}

export function replyToQuestion(question: string, data: Catalog, english: boolean, recipes: RecipeMap = new Map(), context: AssistantContext = {}) {
  const q = normalized(question);
  const { store } = data;
  const lang = english ? "en" : "es";
  const products = data.products.filter(product => !isSundaeBase(product));
  const scoops = products.reduce((sum, p) => sum + (isSundaeFlavor(p) ? p.maxProducible : 0), 0);
  const available = products.filter(product => product.maxProducible > 0 && coneScoops(product) <= scoops);
  const treats = available.filter(isMenuProduct);
  const t = (es: string, en: string) => english ? en : es;
  const home = publicPages.home[lang];
  const menu = publicPages.menu[lang];
  const order = link(t("Pedir para recoger", "Order for pickup"), menu);
  const cart = link(t("Ir al carrito", "Open cart"), menu + "#pedido");
  const builder = link(t("Armar mi helado", "Build my sundae"), home + "#arma-tu-helado");
  const album = link(t("Ver álbum", "View album"), publicPages.gallery[lang]);
  const tour: AssistantAction[] = context.canTour ? [{ kind: "tour", label: t("Iniciar recorrido", "Start tour") }] : [];
  const previous = products.find(p => p.id === context.contextProductId && isMenuProduct(p));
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
  const answer = (reply: string, items: Product[] = [], escalate = false,
    actions: AssistantAction[] = items.length === 1 ? mediaActions(items[0], english) : []) => ({
    reply,
    actions,
    matchedProducts: items.map(p => productCard(p)),
    suggestions: english ? ["Opening hours", "Get directions", "Specials"] : ["Horarios", "Cómo llegar", "Promociones"],
    needsEmailEscalation: escalate,
    suggestedSubject: escalate ? question.slice(0, 80) : "",
    directionsUrl: actions.find(action => action.href?.startsWith("https://www.google.com/maps/dir/"))?.href,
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
  if (/\b(hablar con|escribir al|contactar al|contact the team|talk to|speak to|leave a message|dejar (un )?mensaje|dejar consulta|encargad[oa]|gerente|manager)\b/.test(q)) {
    return answer(t("Puedes dejar tu pregunta en el formulario para que la lea el equipo del local.", "Leave your question in the form for the shop team to read."), [], true);
  }
  const email = /\b(correo|e ?mail)\b/.test(q);
  const phone = /\b(telefonos?|numero de (contacto|la tienda|la heladeria)|llamar\w*|llamo|phone|telephone|call)\b/.test(q);
  const social = /\b(redes|instagram|facebook|social media)\b/.test(q);
  if (email || phone || social || /\b(contacto|contactarl\w*|contactanos|contact|reach you)\b/.test(q)) {
    const actions: AssistantAction[] = [];
    const details = [];
    const dial = store.phone.replace(/[\s().-]/g, "");
    if ((phone || (!email && !social)) && /^\+?\d{7,15}$/.test(dial)) {
      details.push(t("Llámanos al ", "Call the shop at ") + store.phone + ".");
      actions.push(link(t("Llamar", "Call"), "tel:" + dial));
    }
    if ((email || (!phone && !social)) && /^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(store.contactEmail)) {
      details.push(t("Puedes escribirnos a ", "Email us at ") + store.contactEmail + ".");
      actions.push(link(t("Enviar correo", "Send email"), "mailto:" + store.contactEmail));
    }
    if (social) {
      if (/^https:\/\/(?:www\.)?instagram\.com\/[\w.]+\/?$/.test(store.instagramUrl)) actions.push(link("Instagram", store.instagramUrl));
      if (/^https:\/\/(?:www\.)?facebook\.com\/[\w.]+\/?$/.test(store.facebookUrl)) actions.push(link("Facebook", store.facebookUrl));
      if (actions.length) details.push(t("Síguenos en nuestras redes.", "Follow us on social media."));
    }
    if (actions.length) return answer(details.join("\n"), [], false, actions);
    return answer(t("No tengo ese contacto confirmado. Deja tu consulta al equipo.", "I don’t have that contact information. Leave a message for the team."), [], true);
  }

  if (/\b(huellitas?|huellas?|sellos?|fidelidad|canjear|premios?|loyalty|paw prints?|rewards?|stamps?)\b/.test(q)) {
    return answer(t("Abre «Huellitas de Rosi» en tu pedido. Con tu tarjeta sumas una huella por compra pagada. Con diez puedes elegir un cono sencillo o un vaso de una bola gratis.", "Open “Rosi’s Paw Prints” in your order. With your card, each paid order earns one paw print. Ten get you a free single-scoop cone or cup."), [], false, [cart]);
  }
  if (/\b(historial|mis pedidos|mi pedido|seguimiento|rastrear|order history|my orders|track my order|order status|is my order ready)\b/.test(q) && !/\b(hacer|crear|pagar|programar|agendar|cancelar)\b/.test(q)) {
    return answer(t("Si ya compraste desde este navegador, abre «Mis pedidos» en el carrito. Toca un pedido para ver su estado. También puedes escanear el QR del comprobante.", "If you’ve ordered in this browser, open “My orders” in the cart. Tap an order to check its status. You can also scan the QR code on your receipt."), [], false, [cart]);
  }
  if (/\b(hora de (retiro|recogida)|programar|agendar|pickup time|schedule (a |my )?(pickup|order))\b/.test(q)) {
    return answer(t("Antes de pagar, busca «Hora de retiro en Ibarra» en tu pedido. Elige «Lo antes posible» o una de las horas disponibles para hoy o mañana.", "Before paying, look for “Pickup time in Ibarra” in your order. Choose “As soon as possible” or an available time today or tomorrow."), [], false, [cart, followUp(t("Horarios", "Opening hours"))]);
  }
  const hours = /\b(horarios?|horas?|abre[ns]?|abiert[oa]s?|apertura|atienden|atencion|cierr[ae]n?|cierre|hours?|opens?|opening|close[ds]?|closing)\b/.test(q);
  const directions = /\b(direcciones?|direccion|ubicacion|ubicad[oa]s?|ubican|donde (estan|esta la heladeria|esta el local|esta (la )?rosinelda|queda|quedan|se encuentra|los encuentro)|como (llego|llegar|puedo llegar|ir)|localiz\w*|mapa|maps?|directions?|address|location|located|where (are you|is (the |your )?(shop|store|parlor|la rosinelda))|get (there|to the shop)|find you)\b/.test(q);
  if (hours || directions) {
    const lines = [];
    if (hours) {
      // Extract one time only for the single-interval format. A custom
      // multi-day schedule is always returned intact.
      const times = store.hours.match(/^[^\d]+·\s*(\d{1,2}:\d{2}(?:\s*[ap]m)?)\s*[–—-]\s*(\d{1,2}:\d{2}(?:\s*[ap]m)?)$/i);
      const opening = /\b(abre[ns]?|apertura|when do you open|what time do you open)\b/.test(q);
      const closing = /\b(cierr[ae]n?|cierre|when do you close|what time do you close)\b/.test(q);
      const open = /\b(ahora|abiert[oa]s?|now|are you open)\b/.test(q) ? openNow(store.hours) : undefined;
      if (open !== undefined) lines.push(open
        ? t("Según el horario de Ibarra, estamos abiertos.", "According to our Ibarra hours, we’re open.")
        : t("Según el horario de Ibarra, estamos cerrados.", "According to our Ibarra hours, we’re closed."));
      if (times && opening && !closing) lines.push(t("Abrimos a las ", "We open at ") + times[1] + ".");
      else if (times && closing && !opening) lines.push(t("Cerramos a las ", "We close at ") + times[2] + ".");
      else lines.push(t("Horario del local", "Shop hours") + " · " + store.hours + ".");
    }
    if (directions) lines.push(t("Nos encuentras en ", "Find us at ") + store.address + ".");
    const actions = [link(t("Ver mapa del local", "View shop map"), home + "#contacto")];
    if (directions) actions.unshift(link(t("Cómo llegar", "Get directions"), "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(store.address)));
    else actions.push(followUp(t("Cómo llegar", "Get directions")));
    return answer(lines.join("\n"), [], false, actions);
  }
  if ((/^(?:hola|buenas|hello|hey|hi|ayuda|help)(?: rosi)?$/.test(q) || /\b(guia\w*|tutorial|recorrido|tour|guide|walk me through|help me|ayudame|como funciona)\b/.test(q))
    && !/\b(armar|pedido|helado|order|sundae|build|pago)\b/.test(q)) {
    const next = context.section === "arma-tu-helado" ? t("Sabores disponibles", "Available flavors")
      : context.section === "promociones" ? t("Promociones", "Specials")
      : context.section === "galeria" ? t("Ver videos", "Show videos")
      : context.section === "contacto" ? t("Cómo llegar", "Get directions")
      : context.section === "contactanos" ? t("Contacto", "Contact")
      : context.section === "catalogo" ? t("¿Cómo pido para recoger?", "How do I order for pickup?")
      : t("¿Qué me recomiendas?", "What do you recommend?");
    return answer(t("¿Por dónde empezamos?", "Where should we start?"), [], false, [...tour, followUp(next), builder]);
  }
  const video = /\b(videos?|clips?|films?)\b/.test(q);
  const photo = /\b(fotos?|fotografias?|imagen(?:es)?|photos?|pictures?|images?|pics?)\b/.test(q);
  if (video || photo) {
    const subject = q.replace(/\b(videos?|clips?|films?|fotos?|fotografias?|imagen(?:es)?|photos?|pictures?|images?|pics?|ver|muestra(?:me)?|ensena(?:me)?|dame|pasame|gustaria|tienes|tiene|mirar|mandame|favor|ahora|porfa|solo|ese|esa|este|esta|su|sus|productos?|show|let|see|watch|has|its|it|this|that|products?|some|any|want|could|to|now|just)\b/g, " ").replace(/\s+/g, " ").trim();
    const category = categoryQuestions.find(c => c.match.test(subject));
    const matches = matchingProducts(subject, products.filter(isMenuProduct));
    const generic = subject.split(" ").every(token => !token || commonWords.has(token)
      || /^(y|helados?|heladeria|ice|creams?|shop|store|gallery|album|galeria)$/.test(token) || category?.match.test(token));
    const specific = !generic || /\b(heladitos? de palo|ice pops?)\b/.test(subject);
    const candidates = specific ? matches : previous && !category && !/\b(menu|carta|heladeria|galeria|album|gallery|shop)\b/.test(q) ? [previous]
      : treats.filter(p => !category || (category.id === "paletas" ? p.category === "sabores" : p.category === category.id));
    const kind = video ? "video" : "photo";
    const selected = candidates.find(p => mediaActions(p, english).some(a => a.kind === kind)) ?? candidates[0];
    if (!selected) return answer(t("No encuentro ese producto en la carta. Puedes explorar el álbum o decirme el nombre de otra especialidad.", "I can’t find that item on the menu. Browse the album or ask about another specialty."), [], false, [album]);
    const media = mediaActions(selected, english).sort((a, b) => Number(b.kind === kind) - Number(a.kind === kind));
    const caption = video && !media.some(a => a.kind === "video") ? t("No tengo video de ", "I don’t have a video of ") + selected.name + "."
      : photo && !media.some(a => a.kind === "photo") ? t("No tengo foto de ", "I don’t have a photo of ") + selected.name + "."
      : t("Aquí tienes ", "Here’s ") + selected.name + ".";
    return answer(caption, [selected], false, [...media, album]);
  }
  if (/\b(album|galeria|gallery)\b/.test(q)) {
    return answer(t("En el álbum puedes explorar las fotos y los videos de la heladería. También puedes pedirme una foto por nombre.", "Explore photos and videos in the album, or ask me for a photo of a specific item."), [], false, [album, followUp(t("Ver videos", "Show videos"))]);
  }
  if (previous && /^(?:y |and )?(?:cuanto cuesta|cuanto vale|el precio|precio|que lleva|que tiene|esta disponible|how much(?: is it)?|price|what s in it|is it available)$/.test(q)) {
    const card = productCard(previous);
    if (/\b(cuesta|vale|precio|how much|price)\b/.test(q)) {
      return answer(card.available
        ? previous.name + t(" cuesta ", " costs ") + card.priceFormatted + t(" con IVA incluido.", " including VAT.")
        : previous.name + t(" está agotado por ahora.", " is currently sold out."), [previous]);
    }
    if (/\b(disponible|available)\b/.test(q)) {
      return answer(card.available ? t("Sí, podemos prepararlo.", "Yes, we can make it.") : t("Por ahora se agotó.", "It’s sold out for now."), [previous]);
    }
    return answer(previous.name + ". " + previous.description, [previous]);
  }
  const building = /\b(armar\w*|armador|arm[ao]|bases?|combinar|combinacion|personaliz\w*|simulador|build|builder|customize|customise|custom (sundae|ice cream))\b/.test(q);
  const quantity = previous && /^(?:y |and )?(?:cuanto cuestan |how much for )?(?:\d+|dos|tres|cuatro|cinco|two|three|four|five)(?: mas| more)?$/.test(q);
  const quote = building ? undefined : suggestFromMenu(previous && quantity ? question + " " + previous.name : question, data, english, recipes);
  if (quote) {
    // Alternatives are priced separately. In a combination, round the tax
    // once over the whole order so the displayed lines sum to the total.
    const totals = quote.combined ? taxIncludedLines(quote.lines.map(line =>
      saleUnitPrice(line.product) * line.quantity), store.ivaRateBps) : undefined;
    return {
      ...answer(quote.reply, quote.lines.length === 1 ? [quote.lines[0].product] : []),
      matchedProducts: quote.lines.map(({ product, quantity, flavor }, i) =>
        productCard(product, quantity, totals?.[i] ?? withTax(saleUnitPrice(product) * quantity, store.ivaRateBps), flavor)),
    };
  }
  const wholeBanana = /\b(guineo|banano entero|banana entera|whole banana|base de (banana|banano))\b/.test(q);
  const takeawayCup = /\b(vaso para llevar|takeaway cup|paper cup)\b/.test(q);
  if (wholeBanana || takeawayCup || building) {
    const bases = data.products.filter(p => isSundaeBase(p) && p.maxProducible > 0);
    if (!bases.length || !available.some(isSundaeFlavor)) {
      return answer(t("Hoy se agotaron las combinaciones del armador.", "Custom sundaes are sold out today."));
    }
    if (wholeBanana || takeawayCup) {
      const base = bases.find(p => p.slug === (wholeBanana ? "armado-split" : "armado-vaso"));
      if (!base) return answer(t("Hoy puedes armar tu helado con estas otras bases.", "These other bases are available today."), bases);
      return answer(base.description, [base]);
    }
    return answer(t("Elige una base y el sabor de tu primera bola, que ya viene incluida. Puedes sumar hasta dos bolas extra y añadir toppings.", "Choose a base and a flavor for your included scoop. You can add up to two extra scoops and optional toppings."), bases, false, [builder, followUp(t("Sabores disponibles", "Available flavors"))]);
  }
  if (/\b(recoger|retiro|retirar|pickup|pick up|takeaway|para llevar|carrito|cart|pedidos?|(?:como|quiero|gustaria|puedo) (pido|pedir)|place (an? |my )?order|how (?:do|can) i order)\b/.test(q)) {
    return { ...answer(t("Añade lo que te apetezca. En «Tu pedido» puedes cambiar las cantidades, elegir una hora de retiro y probar el pago. Al confirmar recibirás tu código de recogida de demostración.", "Add your favorites. In “Your order” you can change quantities, choose a pickup time and try payment. Once confirmed, you’ll get a demo pickup code."), [], false, [order, cart]), pickup: true };
  }
  if (/\b(promo\w*|descuentos?|ofertas?|combos?|2x1|specials?|offers?|discounts?|deals?)\b/.test(q)) {
    if (!data.promotions.length) return answer(t("Hoy no hay promociones activas en la carta.", "There are no active specials on the menu today."), [], false, [followUp(t("Opciones económicas", "Budget options"))]);
    const offers = data.promotions.map(p => "• " + p.title + (p.discountPercent > 0 ? " · " + p.discountPercent + "% " + t("de descuento", "off") : p.subtitle ? " · " + p.subtitle : ""));
    return answer([t("Promociones vigentes", "Current specials"), ...offers].join("\n"),
      treats.filter(p => data.promotions.some(offer => offer.productId === p.id)), false,
      [link(t("Ver promociones", "View specials"), home + "#promociones")]);
  }
  if (/\b(iva|impuesto[s]?|vat|tax)\b/.test(q)) return answer(t("La caja del simulador aplica un IVA del ", "The demo checkout applies VAT at ") + store.ivaRateBps / 100 + "%.");
  if (/\b(facturas?|facturacion|comprobantes?|receipts?|invoices?)\b/.test(q)) return answer(t("La caja genera un comprobante con código QR al completar el cobro. Si tienes una consulta sobre un comprobante, escríbele al equipo.", "The checkout generates a receipt with a QR code after payment. Message the team if you have a question about a receipt."), [], true);
  if (/\b(pag[oa]\w*|tarjetas?|efectivo|transferencias?|payment|pay|cash|cards?|bank transfer)\b/.test(q)) return answer(t("Para recoger puedes probar tarjeta o transferencia simuladas. La caja del personal también admite efectivo simulado.", "Pickup orders support simulated cards and transfers. The staff till also accepts simulated cash."), [], false, [cart]);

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
    const items = available.filter(p => categories.some(c => c.id === "sabores" ? isSundaeFlavor(p)
      : c.id === "paletas" ? p.category === "sabores" && isMenuProduct(p) : c.id === p.category));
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
  if (/\b(recom\w*|favorit\w*|favourite\w*|estrella|popular|best seller|mas vendido|se vende mas|specialty|especialidad de la casa)\b/.test(q)) {
    const featured = treats.find(p => p.id === data.iceCreamOfTheDay?.id) ?? treats.find(p => p.featured) ?? treats[0];
    return featured ? answer(t("Te recomiendo ", "I’d recommend the ") + featured.name + ". " + featured.description, [featured])
      : answer(t("Hoy no hay especialidades disponibles en la carta.", "There are no specials available on the menu today."));
  }
  if (/\b(carta|menu|que venden|que ofrecen|what do you sell|what do you serve)\b/.test(q)) {
    return answer(t("Elige una categoría y toca una especialidad para ver su descripción, precio y disponibilidad.", "Choose a category and tap an item to see its description, price and availability."), [], false, [link(t("Ver la carta", "View menu"), home + "#catalogo"), order]);
  }
  return answer(t("Me falta información para responderte. Puedes dejar tu pregunta al equipo de la heladería.", "I don’t have enough information to answer that. You can leave your question for the shop team."), [], true);
}
