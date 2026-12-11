import { NextRequest, NextResponse } from "next/server";
import { getPublicCatalogData } from "@/lib/catalog";
import { formatUsd } from "@/lib/money";
import type { ProductDto } from "@/lib/catalog";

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

function toMatchedProduct(p: ProductDto): MatchedProduct {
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
  const words = q.split(/\s+/).filter((w) => w.length >= 3);
  const directMatches = data.products.filter((p) => {
    const haystack = normalizeText(`${p.name} ${p.description} ${p.category}`);
    return words.some((w) => haystack.includes(w));
  });

  if (needsEmail) {
    return {
      reply:
        "Para pedidos especiales, eventos, cotizaciones o atención personalizada de nuestro equipo en Ibarra, lo mejor es enviarnos tu consulta directa. Puedes completar el formulario aquí mismo y se registrará en administración con opción de correo.",
      suggestions: ["Ver promociones de hoy", "Horarios y dirección", "Armar helado"],
      matchedProducts: directMatches.slice(0, 3).map(toMatchedProduct),
      needsEmailEscalation: true,
      suggestedSubject: rawQuery.slice(0, 80) || "Consulta especial · La Rosinelda",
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
      reply: `Estamos en ${data.store.address}. Atendemos ${data.store.hours}. Teléfono de referencia: ${data.store.phone}.`,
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

  if (/(recomiend|mejor|favorito|estrella|popular|barato|econom|precio)/.test(q)) {
    const cheap = [...availableProducts].sort((a, b) => a.priceCents - b.priceCents).slice(0, 3);
    const star = data.iceCreamOfTheDay;
    const intro = star
      ? `Nuestro favorito hoy es ${star.name} (${formatUsd(star.priceCents)}).`
      : "Tenemos helados artesanales desde precios súper accesibles.";
    return {
      reply: `${intro} También te muestro opciones disponibles ahora mismo en tienda:`,
      suggestions: ["Ver promociones de hoy", "Sabores y toppings", "Horarios y dirección"],
      matchedProducts: (star
        ? [data.products.find((p) => p.id === star.id), ...cheap].filter((x): x is ProductDto => Boolean(x))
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
      reply = `En este momento ${out.map((p) => p.name).join(", ")} aparece agotado por inventario de hoy. ¿Deseas dejar un aviso por correo para apartarlo o consultar cuándo vuelve?`;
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
      "Puedo ayudarte con sabores, precios, promociones, horarios e ingredientes disponibles hoy en Ibarra. Si necesitas algo específico que no ves en la carta, envíanos un correo directo desde el botón de abajo y te respondemos rápido.",
    suggestions: ["Ver promociones de hoy", "¿Qué me recomiendas?", "Horarios y dirección"],
    matchedProducts: availableProducts.slice(0, 3).map(toMatchedProduct),
    needsEmailEscalation: true,
    suggestedSubject: rawQuery.slice(0, 80) || "Consulta personalizada · La Rosinelda",
  };
}

async function tryExternalAiReply(
  message: string,
  history: Array<{ role: "user" | "assistant"; text: string }>,
  data: Awaited<ReturnType<typeof getPublicCatalogData>>,
  fallback: ReturnType<typeof buildDeterministicReply>
): Promise<string | null> {
  const gatewayKey = process.env.AI_GATEWAY_API_KEY;
  const openAiKey = process.env.OPENAI_API_KEY;
  const apiKey = gatewayKey || openAiKey;
  if (!apiKey) return null;

  const endpoint = gatewayKey
    ? "https://ai-gateway.vercel.sh/v1/chat/completions"
    : "https://api.openai.com/v1/chat/completions";
  const model = gatewayKey ? "openai/gpt-4o-mini" : "gpt-4o-mini";

  const catalogSummary = data.products
    .map(
      (p) =>
        `${p.name} (${p.category}): ${formatUsd(p.priceCents)} [${p.maxProducible > 0 ? "Disponible" : "Agotado"}]`
    )
    .join("; ");
  const promoSummary = data.promotions
    .map((pr) => `${pr.title} (${pr.badge} ${pr.discountPercent}% OFF): ${pr.subtitle}`)
    .join("; ");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        temperature: 0.3,
        max_tokens: 220,
        messages: [
          {
            role: "system",
            content:
              `Eres Rosi, asistente breve, amable y clara de Heladería La Rosinelda en Ibarra, Ecuador (desde 1988). ` +
              `Responde en español en máximo 3 líneas, sin inventar precios ni productos. ` +
              `Dirección: ${data.store.address}. Horario: ${data.store.hours}. Teléfono: ${data.store.phone}. ` +
              `Promociones: ${promoSummary || "Ninguna"}. Catálogo real: ${catalogSummary}. ` +
              `Si falta información o piden reservas/eventos/reclamos, sugiere usar el formulario de correo en este chat.`,
          },
          ...history.slice(-4).map((h) => ({ role: h.role, content: h.text })),
          { role: "user", content: message },
        ],
      }),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = json.choices?.[0]?.message?.content?.trim();
    return text || fallback.reply;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      message?: string;
      history?: Array<{ role: "user" | "assistant"; text: string }>;
    };
    const message = String(body.message || "").trim();
    if (!message || message.length > 500) {
      return NextResponse.json(
        { error: "Escribe una consulta breve (máximo 500 caracteres)." },
        { status: 400 }
      );
    }

    const data = await getPublicCatalogData();
    const deterministic = buildDeterministicReply(message, data);
    const aiText = await tryExternalAiReply(message, body.history || [], data, deterministic);

    return NextResponse.json({
      reply: aiText || deterministic.reply,
      suggestions: deterministic.suggestions,
      matchedProducts: deterministic.matchedProducts,
      needsEmailEscalation: deterministic.needsEmailEscalation,
      suggestedSubject: deterministic.suggestedSubject,
      poweredBy: aiText ? "ai+turso" : "turso-catalog",
    });
  } catch (err) {
    console.error("POST /api/assistant error:", err);
    return NextResponse.json({ error: "No pudimos procesar tu consulta ahora." }, { status: 500 });
  }
}
