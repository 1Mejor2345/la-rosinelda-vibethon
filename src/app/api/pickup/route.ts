import { NextResponse } from "next/server";
import { runCheckout, type CheckoutInput } from "@/lib/checkout";
import { positiveId, validSundae } from "@/lib/sundae-order";
import { pickupAlias } from "@/lib/pickup-alias";
import { validLoyalty } from "@/lib/loyalty";

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const isCents = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v) && v >= 0;

function readOrder(data: unknown): CheckoutInput | null {
  if (!isObject(data) || typeof data.customerName !== "string") return null;
  const name = pickupAlias(data.customerName);
  if (!name) return null;
  if (!Array.isArray(data.items) || !data.items.length || data.items.length > 20 ||
    !isCents(data.expectedTotalCents) || !isCents(data.expectedTaxRateBps) || data.expectedTaxRateBps > 3000) return null;

  const items: NonNullable<CheckoutInput["items"]> = [];
  let count = 0;
  for (const line of data.items) {
    if (!isObject(line) || !positiveId(line.productId) || !positiveId(line.quantity) || line.quantity > 12 ||
      !isCents(line.expectedUnitPriceCents) || (line.sundae !== undefined && !validSundae(line.sundae))) return null;
    count += line.quantity;
    if (count > 24) return null;
    const s = line.sundae;
    items.push({
      productId: line.productId, quantity: line.quantity, expectedUnitPriceCents: line.expectedUnitPriceCents,
      sundae: s ? { flavorId: s.flavorId, secondFlavorId: s.secondFlavorId, extraFlavorIds: s.extraFlavorIds, toppingIds: s.toppingIds } : undefined,
    });
  }

  const pay = data.payment;
  if (!isObject(pay)) return null;
  let payment: CheckoutInput["payment"];
  if (pay.method === "card" && (pay.testCard === "4242" || pay.testCard === "0002")) {
    payment = { method: "card", testCard: pay.testCard };
  } else if (pay.method === "transfer" && typeof pay.reference === "string") {
    const reference = pay.reference.trim();
    if (!/^DEMO-[\da-fA-F]{8}$/.test(reference)) return null;
    payment = { method: "transfer", reference };
  } else return null;

  if (data.loyalty !== undefined && !validLoyalty(data.loyalty)) return null;
  if (data.pickupAt != null && (typeof data.pickupAt !== "string" || data.pickupAt.length > 32)) return null;
  return { items, expectedTotalCents: data.expectedTotalCents, expectedTaxRateBps: data.expectedTaxRateBps, customer: { name }, payment,
    ...(data.pickupAt != null ? { pickupAt: data.pickupAt } : {}),
    ...(data.loyalty ? { loyalty: { code: data.loyalty.code, redeem: data.loyalty.redeem } } : {}),
  };
}

async function readSmallJson(req: Request): Promise<unknown> {
  const reader = req.body?.getReader();
  if (!reader) return null;
  let size = 0;
  const chunks: Uint8Array[] = [];
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 16384) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

export async function POST(req: Request) {
  const key = req.headers.get("idempotency-key");
  if (!key || !/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(key) ||
    req.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return NextResponse.json({ code: "invalid_order", error: "El intento de pedido no es válido." }, { status: 400 });
  }
  const order = readOrder(await readSmallJson(req));
  if (!order) return NextResponse.json({ code: "invalid_order", error: "Revisa el nombre, los productos y el pago de prueba." }, { status: 400 });
  return runCheckout(order, key, null);
}
