"use client";

import { useSyncExternalStore } from "react";
import type { LoyaltyChoice } from "./loyalty";
import { isTrackingToken } from "./tracking-link";
import { positiveId, validSundae, type SundaeSelection } from "./sundae-order";

export type PickupLine = {
  productId: number;
  quantity: number;
  sundae?: SundaeSelection;
};

export type PickupPayment = { method: "card"; testCard: "4242" | "0002" } | { method: "transfer"; reference: string };
export type PickupRequest = {
  customerName: string;
  items: (PickupLine & { expectedUnitPriceCents: number })[];
  expectedTotalCents: number;
  expectedTaxRateBps: number;
  payment: PickupPayment;
  pickupAt?: string | null;
  loyalty?: LoyaltyChoice;
};
export type PickupReceipt = { pickupCode: string; invoiceNumber: string; totalCents: number; trackingToken?: string; pickupAt?: string | null };
type HistoryEntry = { trackingToken: string; invoiceNumber: string; totalCents: number; pickupAt?: string | null; savedAt?: string };
type Attempt = { key: string; body: PickupRequest };
type Cart = { lines: PickupLine[]; revision?: string; attempt?: Attempt; receipt?: PickupReceipt; history?: HistoryEntry[] };

const storageKey = "rosinelda.pickup.v1";
const eventName = "rosi-pickup-change";
const empty: Cart = { lines: [] };
let cached: Cart = empty;
let lastSaved: string | null = null;
function validLine(line: PickupLine) {
  return line && positiveId(line.productId) && positiveId(line.quantity) && line.quantity <= 12 &&
    (line.sundae === undefined || validSundae(line.sundae));
}

function validDate(value: unknown) {
  return value == null || (typeof value === "string" && Number.isFinite(Date.parse(value)));
}

function validEntry(entry: HistoryEntry) {
  return entry && isTrackingToken(entry.trackingToken) && typeof entry.invoiceNumber === "string" &&
    Number.isSafeInteger(entry.totalCents) && validDate(entry.pickupAt) && validDate(entry.savedAt);
}

// Never copy the customer's alias, payment, loyalty code or items into the history.
// The fragment links let customers see the *current* status, including cancellations.
function withReceipt(previous: HistoryEntry[] = [], receipt: PickupReceipt, savedAt?: string) {
  const { trackingToken, invoiceNumber, totalCents, pickupAt } = receipt;
  if (!isTrackingToken(trackingToken)) return previous;
  return [{ trackingToken, invoiceNumber, totalCents, pickupAt, savedAt },
    ...previous.filter(entry => entry.trackingToken !== trackingToken)].slice(0, 10);
}

function validSavedCart(cart: Cart) {
  if (!cart || !Array.isArray(cart.lines) || cart.lines.length > 20 ||
    !cart.lines.every(validLine) || pickupCount(cart.lines) > 24) return false;
  if (cart.receipt && (typeof cart.receipt.pickupCode !== "string" ||
    (cart.receipt.trackingToken !== undefined && !isTrackingToken(cart.receipt.trackingToken)) ||
    typeof cart.receipt.invoiceNumber !== "string" || !Number.isSafeInteger(cart.receipt.totalCents) ||
    !validDate(cart.receipt.pickupAt))) return false;
  if (!cart.attempt) return true;
  const { key, body } = cart.attempt;
  return typeof key === "string" && body && typeof body.customerName === "string" && validDate(body.pickupAt) &&
    Array.isArray(body.items) && body.items.every(validLine) && body.payment &&
    ["card", "transfer"].includes(body.payment.method);
}

function read(): Cart {
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw !== lastSaved) {
      lastSaved = raw;
      cached = empty;
      const saved = raw && JSON.parse(raw);
      if (validSavedCart(saved)) {
        const history = Array.isArray(saved.history) ? saved.history.filter(validEntry).slice(0, 10)
          : saved.receipt ? withReceipt([], saved.receipt) : [];
        cached = { ...saved, history };
      }
    }
  } catch { /* Keep the in-memory cart if storage is unavailable. */ }
  return cached;
}

function write(next: Cart) {
  cached = next;
  try {
    const raw = JSON.stringify(next);
    localStorage.setItem(storageKey, raw);
    lastSaved = raw;
  } catch { /* The cart still works in the current document. */ }
  window.dispatchEvent(new Event(eventName));
}

function subscribe(callback: () => void) {
  window.addEventListener(eventName, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(eventName, callback);
    window.removeEventListener("storage", callback);
  };
}

export const usePickupCart = () => useSyncExternalStore(subscribe, read, () => empty);
export const pickupCount = (lines: PickupLine[]) => lines.reduce((sum, line) => sum + line.quantity, 0);
export function pickupLineKey(line: PickupLine) {
  const s = line.sundae;
  return s ? [line.productId, s.flavorId, s.secondFlavorId ?? "", s.extraFlavorIds.join(","), s.toppingIds.join(",")].join("/") : String(line.productId);
}

function add(line: PickupLine) {
  const cart = read();
  if (!validLine(line) || cart.attempt || pickupCount(cart.lines) >= 24) return false;
  const key = pickupLineKey(line);
  const existing = cart.lines.find(item => pickupLineKey(item) === key);
  if (existing && existing.quantity >= 12 || !existing && cart.lines.length >= 20) return false;
  const lines = existing ? cart.lines.map(item => item === existing ? { ...item, quantity: item.quantity + 1 } : item) : [...cart.lines, line];
  write({ lines, history: cart.history, revision: crypto.randomUUID() });
  return true;
}

export const addPickupProduct = (productId: number) => add({ productId, quantity: 1 });
export function addPickupCone(productId: number, flavorId: number, secondFlavorId?: number) {
  return add({ productId, quantity: 1, sundae: { flavorId, secondFlavorId, extraFlavorIds: [], toppingIds: [] } });
}
export function addPickupSundae({ baseProductId, flavorIds, toppingIds }: { baseProductId: number; flavorIds: number[]; toppingIds: number[] }) {
  const [flavorId, ...extras] = flavorIds;
  return add({ productId: baseProductId, quantity: 1, sundae: {
    flavorId, extraFlavorIds: extras.sort((a, b) => a - b), toppingIds: [...toppingIds].sort((a, b) => a - b),
  } });
}

export function changePickupQuantity(key: string, quantity: number) {
  const cart = read();
  if (cart.attempt || !Number.isInteger(quantity) || quantity < 0 || quantity > 12) return;
  const lines = cart.lines.map(line => pickupLineKey(line) === key ? { ...line, quantity } : line).filter(line => line.quantity > 0);
  if (pickupCount(lines) <= 24) write({ lines, history: cart.history, revision: crypto.randomUUID() });
}

// Store the exact request before sending it so a lost response or a reload can be
// retried with the same invoice and inventory mutation on the server.
export async function beginPickup(body: PickupRequest, revision?: string): Promise<Attempt | null> {
  function reserve() {
    const cart = read();
    if (cart.attempt) return cart.attempt;
    if (!cart.lines.length || cart.revision !== revision) return null;
    const attempt = { key: cart.revision ?? crypto.randomUUID(), body };
    write({ ...cart, attempt });
    return attempt;
  }
  // Two tabs confirming different payment selections must agree on the exact
  // saved payload before either one posts it under the shared cart revision.
  if (navigator.locks) return navigator.locks.request(storageKey, reserve);
  return reserve();
}

export function finishPickup(key: string, receipt?: PickupReceipt) {
  const cart = read();
  if (cart.attempt?.key !== key) return;
  write(receipt
    ? { lines: [], receipt, history: withReceipt(cart.history, receipt, new Date().toISOString()) }
    : { lines: cart.lines, history: cart.history, revision: crypto.randomUUID() });
}

export function dismissPickupReceipt() {
  const cart = read();
  if (cart.receipt) write({ lines: cart.lines, history: cart.history });
}

export function clearPickupHistory() {
  const cart = read();
  write({ ...cart, receipt: undefined, history: [] });
}
