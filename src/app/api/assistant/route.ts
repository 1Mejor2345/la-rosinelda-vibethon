import { NextRequest, NextResponse } from "next/server";
import { getPublicCatalogData } from "@/lib/catalog";
import { formatUsd } from "@/lib/money";
type PublicProduct = Awaited<ReturnType<typeof getPublicCatalogData>>["products"][number];

export const dynamic = "force-dynamic";

interface MatchedProduct {
  id: number;
  name: string;
  priceFormatted: string;
  available: boolean;
  category: string;
}

const ESCALATION_REGEX =
  /(evento|catering|cumplea[nñ]o|boda|mayor|docena|pedido grande|cotiz|reclamo|queja|factura|correo|email|escribir|hablar con|encargad|gerente|alerg|sin lactosa|domicilio|env[ií]o|reserva)/i;

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function toMatchedProduct(p: PublicProduct): MatchedProduct {
  return {
    id: p.id,
    name: p.name,
    priceFormatted: formatUsd(p.priceCents),
    available: p.maxProducible > 0,
    category: p.category,
  };
}

function buildDeterministicReply(
  rawQuery: string,
  data: Awaited<ReturnType<typeof getPublicCatalogData>>
): {
  reply: string;
  suggestions: string[];
  matchedProducts: MatchedProduct[];
  needsEmailEscalation: boolean;
  suggestedSubject: string;
} {
  const q = normalizeText(rawQuery.trim());
  const availableProducts = data.products.filter((p) => p.maxProducible > 0);
  const needsEmail = ESCALATION_REGEX.test(q);

  // Buscar coincidencias directas en productos por nombre o descripción
  const ignored = new Set(["que", "con", "los", "las", "una", "del", "para", "por", "precio", "precios", "cuanto", "cuesta", "vale", "tienen"]);
  const words = q.split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !ignored.has(w));
  const directMatches = data.products.filter((p) => {
    const haystack = normalizeText(`${p.name} ${p.description} ${p.category}`);
    return words.some((w) => haystack.includes(w));
  });

  if (needsEmail) {
    return {
      reply:
        "Para pedidos especiales, eventos, cotizaciones o atención personalizada de nuestro equipo en Ibarra, lo mejor es enviarnos tu consulta directa. Puedes completar el formulario aquí mismo y se registrará en administración para que el equipo la revise.",
      suggestions: ["Ver promociones de hoy", "Horarios y dirección", "Armar helado"],
      matchedProducts: directMatches.slice(0, 3).map(toMatchedProduct),
      needsEmailEscalation: true,
      suggestedSubject: rawQuery.slice(0, 80) || "Consulta especial · La Rosinelda",
    };
  }

  if (/(armar|armador|mezcla|combinacion|helado personalizado)/.test(q)) {
    return {
      reply: "En «Arma tu helado» puedes probar una base, sabores y toppings y consultar el total de ejemplo con IVA. Es un simulador del concurso. Para saber qué combinaciones se sirven y cuánto cuestan, consúltalo en el local.",
      suggestions: ["Horarios y dirección", "Ver promociones de hoy"],
      matchedProducts: [],
      needsEmailEscalation: false,
      suggestedSubject: "",
    };
  }

  if (/(promoc|descuento|oferta|combo|2x1)/.test(q)) {
    const list =
      data.promotions.length > 0
        ? data.promotions
            .map(
              (pr) =>
                `• ${pr.title} (${pr.badge}${pr.discountPercent > 0 ? ` · ${pr.discountPercent}%` : ""})${pr.productPriceCents !== null ? ` — base ${formatUsd(pr.productPriceCents)}` : ""}`
            )
            .join("\n")
        : "Hoy no tenemos promociones activas registradas.";
    return {
      reply: `Estas son nuestras promociones vigentes hoy:\n${list}`,
      suggestions: ["¿Qué me recomiendas?", "Precios de copas", "Horarios y dirección"],
      matchedProducts: data.products
        .filter((p) => data.promotions.some((pr) => pr.productId === p.id))
        .slice(0, 3)
        .map(toMatchedProduct),
      needsEmailEscalation: false,
      suggestedSubject: "Consulta sobre promociones",
    };
  }

  if (/(hora|abren|cierran|ubic|direc|donde|llegar|ibarra|telefon|whatsapp|contacto)/.test(q)) {
    return {
      reply: `Estamos en ${data.store.address}. Atendemos ${data.store.hours}. ${data.store.phone && !data.store.phone.includes("(demo)") ? `Teléfono: ${data.store.phone}.` : ""}`,
      suggestions: ["¿Qué me recomiendas?", "Ver promociones de hoy", "Formas de pago"],
      matchedProducts: [],
      needsEmailEscalation: false,
      suggestedSubject: "Consulta de visita a local en Ibarra",
    };
  }

  if (/(pago|tarjeta|efectivo|transferencia|iva|factura)/.test(q)) {
    return {
      reply: `Aceptamos efectivo, tarjeta y transferencia bancaria en caja. El IVA vigente configurado es ${(data.store.ivaRateBps / 100).toFixed(0)} % y emitimos comprobante con código QR en caja.`,
      suggestions: ["Horarios y dirección", "Ver promociones de hoy", "Escribir al equipo"],
      matchedProducts: [],
      needsEmailEscalation: false,
      suggestedSubject: "Consulta sobre pagos o facturación",
    };
  }

  if (/(recomiend|mejor|favorito|estrella|popular|barato|econom)/.test(q) || (/precio/.test(q) && !directMatches.length)) {
    const cheap = [...availableProducts].sort((a, b) => a.priceCents - b.priceCents).slice(0, 3);
    const star = data.iceCreamOfTheDay;
    const intro = star
      ? `Nuestro favorito hoy es ${star.name} (${formatUsd(star.priceCents)}).`
      : "Tenemos helados artesanales desde precios súper accesibles.";
    return {
      reply: `${intro} También te muestro opciones disponibles ahora mismo en tienda:`,
      suggestions: ["Ver promociones de hoy", "Sabores y toppings", "Horarios y dirección"],
      matchedProducts: (star
        ? [data.products.find((p) => p.id === star.id), ...cheap].filter((x): x is PublicProduct => Boolean(x))
        : cheap
      )
        .filter((v, idx, arr) => arr.findIndex((a) => a.id === v.id) === idx)
        .slice(0, 3)
        .map(toMatchedProduct),
      needsEmailEscalation: false,
      suggestedSubject: "Recomendación de menú",
    };
  }

  if (directMatches.length > 0) {
    const inStock = directMatches.filter((p) => p.maxProducible > 0);
    const out = directMatches.filter((p) => p.maxProducible <= 0);
    let reply = `Encontré estas opciones en nuestra carta actual de La Rosinelda:`;
    if (inStock.length === 0 && out.length > 0) {
      reply = `En este momento ${out.map((p) => p.name).join(", ")} aparece agotado por inventario de hoy. ¿Deseas registrar una consulta para apartarlo o consultar cuándo vuelve?`;
    }
    return {
      reply,
      suggestions: ["¿Qué me recomiendas?", "Ver promociones de hoy", "Horarios y dirección"],
      matchedProducts: directMatches.slice(0, 4).map(toMatchedProduct),
      needsEmailEscalation: inStock.length === 0 && out.length > 0,
      suggestedSubject: out.length > 0 ? `Disponibilidad de ${out[0].name}` : "Consulta de producto",
    };
  }

  // Consulta no cubierta directamente -> invitar a correo si falta información
  return {
    reply:
      "Puedo ayudarte con sabores, precios, promociones, horarios e ingredientes disponibles hoy en Ibarra. Si necesitas algo específico que no ves en la carta, registra una consulta con el formulario para que el equipo la revise.",
    suggestions: ["Ver promociones de hoy", "¿Qué me recomiendas?", "Horarios y dirección"],
    matchedProducts: availableProducts.slice(0, 3).map(toMatchedProduct),
    needsEmailEscalation: true,
    suggestedSubject: rawQuery.slice(0, 80) || "Consulta personalizada · La Rosinelda",
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      message?: string;
    };
    const message = String(body.message || "").trim();
    if (!message || message.length > 500) {
      return NextResponse.json(
        { error: "Escribe una consulta breve (máximo 500 caracteres)." },
        { status: 400 }
      );
    }

    const data = await getPublicCatalogData();
    return NextResponse.json({
      ...buildDeterministicReply(message, data),
      poweredBy: "turso-catalog",
    });
  } catch (err) {
    console.error("POST /api/assistant error:", err);
    return NextResponse.json({ error: "No pudimos procesar tu consulta ahora." }, { status: 500 });
  }
}
