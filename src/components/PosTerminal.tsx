"use client";

import Image from "next/image";
import "./checkout.css";

import React, { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  CreditCard,
  Wifi,
  LoaderCircle,
  IceCreamCone,
  Landmark,
  Minus,
  Plus,
  Search,
  ShoppingCart,
  Trash2,
  X,
} from "lucide-react";
import { AppShell, type NavUser } from "./AppShell";
import { InvoiceModal, type InvoiceViewData } from "./InvoiceModal";
import { CATEGORIES } from "@/db/schema";
import { computeOrderTotals, dollarsToCents, formatUsd, saleUnitPrice, taxIncludedLines, withTax, type DiscountType } from "@/lib/money";
import { RosiRewards, useRosiRewards } from "./RosiRewards";
import { rewardAmount } from "@/lib/loyalty";
import type { PosCatalog, ProductDto } from "@/lib/catalog";
import { coneScoops, ingredientsFor, isSundaeBase, isSundaeFlavor, quoteSundae, type SundaeSelection } from "@/lib/sundae-order";
import { ConeFlavorPicker } from "./ConeFlavorPicker";

interface CartLine {
  key: string;
  product: ProductDto;
  quantity: number;
  unitPriceCents: number;
  maximum: number;
  sundae?: SundaeSelection;
  notes?: string;
}

function makeLine(product: ProductDto, byId: Map<number, ProductDto>, sundae?: SundaeSelection): CartLine | null {
  const key = JSON.stringify([product.id, sundae]);
  const basic = { key, product, quantity: 1, maximum: product.maxProducible, unitPriceCents: saleUnitPrice(product) };
  if (!sundae) return coneScoops(product) || isSundaeBase(product) ? null : basic;
  const quote = quoteSundae(product, sundae, byId);
  if (!quote) return null;
  const supplies = new Map<number, { available: number; required: number }>();
  for (const id of ingredientsFor(product.id, sundae)) {
    for (const recipe of byId.get(id)!.recipes) {
      const previous = supplies.get(recipe.supplyId)?.required ?? 0;
      supplies.set(recipe.supplyId, { available: recipe.currentStock, required: previous + recipe.qtyRequired });
    }
  }
  const maximum = Math.min(basic.maximum, ...Array.from(supplies.values(), s => Math.floor(s.available / s.required)));
  return { ...basic, ...quote, sundae, maximum };
}

interface PosTerminalProps {
  user: NavUser;
  initialCatalog: PosCatalog;
}

export function PosTerminal({ user, initialCatalog }: PosTerminalProps) {
  const [taxRateBps, setTaxRate] = useState(initialCatalog.taxRateBps);
  const [products, setProducts] = useState(initialCatalog.products);
  const revision = useRef(initialCatalog.revision);
  const [refreshTick, setRefreshTick] = useState(0);
  const [syncError, setSyncError] = useState(false);
  const [orderNotice, setOrderNotice] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const club = useRosiRewards(true);
  const reward = rewardAmount(cart.map(l => l.product));
  const redeem = club.redeem && !!club.code && reward > 0;
  const gross = (cents: number) => formatUsd(withTax(cents, taxRateBps));
  const grossLines = taxIncludedLines(cart.map(l => l.quantity * l.unitPriceCents), taxRateBps);
  const [discountType, setDiscountType] = useState<DiscountType>("none");
  const [discountInput, setDiscountInput] = useState<string>("0");

  // Cliente
  const [consumerFinal, setConsumerFinal] = useState(true);
  const [customerName, setCustomerName] = useState("");
  const [customerIdNumber, setCustomerIdNumber] = useState("");

  // Pago modal
  const payDialogRef = useRef<HTMLDialogElement>(null);
  const [payMethod, setPayMethod] = useState<"cash" | "card" | "transfer">("cash");
  const [cashReceivedStr, setCashReceivedStr] = useState("");
  const [testCard, setTestCard] = useState<"4242" | "0002">("4242");
  const [declined, setDeclined] = useState(false);
  const [unconfirmed, setUnconfirmed] = useState(false);
  const [reviewOrder, setReviewOrder] = useState(false);
  const attempt = useRef<{ key: string; body: string } | null>(null);
  const busyRef = useRef(false);
  const [transferRef, setTransferRef] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [payError, setPayError] = useState("");
  const [completedInvoice, setCompletedInvoice] = useState<InvoiceViewData | null>(null);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);
  const coneDialog = useRef<HTMLDialogElement>(null);
  const [coneId, setConeId] = useState<number>();

  const ticketRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!mobileCartOpen) return;
    ticketRef.current?.showModal();
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = () => { if (desktop.matches) setMobileCartOpen(false); };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, [mobileCartOpen]);

  // Constructor rápido en POS
  const [builderMode, setBuilderMode] = useState(false);
  const bases = useMemo(
    () => products.filter((p) => isSundaeBase(p) && p.maxProducible > 0),
    [products]
  );
  const flavors = useMemo(
    () => products.filter((p) => isSundaeFlavor(p) && p.maxProducible > 0),
    [products]
  );
  const toppings = useMemo(
    () => products.filter((p) => p.category === "toppings" && p.maxProducible > 0),
    [products]
  );
  const [selBaseId, setSelBaseId] = useState<number>(bases[0]?.id ?? 0);
  const [selFlavorId, setSelFlavorId] = useState(0);
  const [extraIds, setExtraIds] = useState([0, 0]);
  const [selToppingIds, setSelToppingIds] = useState<number[]>([]);
  const productsById = useMemo(() => new Map(products.map(p => [p.id, p])), [products]);
  const configuredCone = coneId ? productsById.get(coneId) : undefined;
  const selectedBase = bases.find(p => p.id === selBaseId) ?? bases[0];
  const selectedLine = selectedBase && selFlavorId ? makeLine(selectedBase, productsById, {
    flavorId: selFlavorId,
    extraFlavorIds: extraIds.filter(Boolean).sort((a, b) => a - b),
    toppingIds: [...selToppingIds].sort((a, b) => a - b),
  }) : null;

  const applyCatalog = useEffectEvent((snapshot: PosCatalog) => {
    // An ambiguous network result must keep its exact original order and idempotency key.
    if (busyRef.current || attempt.current) return;
    const byId = new Map(snapshot.products.map(product => [product.id, product]));
    const changes: string[] = [];
    const nextCart = cart.flatMap(line => {
      const product = byId.get(line.product.id);
      const refreshed = product && makeLine(product, byId, line.sundae);
      if (!product || !refreshed || !refreshed.maximum) {
        changes.push(`${line.product.name} ya no está disponible`);
        return [];
      }
      const quantity = Math.min(line.quantity, refreshed.maximum);
      if (quantity < line.quantity) changes.push(`${product.name}: quedan ${quantity}`);
      if (product.priceCents !== line.product.priceCents || refreshed.unitPriceCents !== line.unitPriceCents) changes.push(`${product.name}: cambió el precio`);
      if (product.offerPercent !== line.product.offerPercent) changes.push(`${product.name}: cambió la promoción`);
      return [{ ...refreshed, quantity }];
    });
    if (cart.length && snapshot.taxRateBps !== taxRateBps) changes.push(`IVA actualizado al ${snapshot.taxRateBps / 100} %`);
    revision.current = snapshot.revision;
    setProducts(snapshot.products);
    setTaxRate(snapshot.taxRateBps);
    setCart(nextCart);
    if (!nextCart.length && club.code) club.change("");
    else if (club.redeem && !rewardAmount(nextCart.map(line => line.product))) club.setRedeem(false);
    if (changes.length) {
      const message = changes.join(". ") + ". Revisa el pedido antes de cobrar.";
      setOrderNotice(message);
      if (payDialogRef.current?.open) {
        setDeclined(false);
        setReviewOrder(true);
        setPayError(message);
      }
    }
  });

  useEffect(() => {
    let disposed = false;
    let request: AbortController | undefined;
    async function refresh() {
      if (document.hidden || request || busyRef.current || attempt.current) return;
      request = new AbortController();
      const deadline = window.setTimeout(() => request?.abort(), 10000);
      try {
        const res = await fetch("/api/products?activeOnly=1", {
          cache: "no-store",
          headers: { "If-None-Match": `"pos-${revision.current}"` },
          signal: request.signal,
        });
        if (res.status !== 304 && !res.ok) throw new Error("Catálogo de caja no disponible");
        if (res.status !== 304) {
          const snapshot: PosCatalog = await res.json();
          if (!disposed) applyCatalog(snapshot);
        }
        if (!disposed) setSyncError(false);
      } catch {
        if (!disposed) setSyncError(true);
      } finally {
        window.clearTimeout(deadline);
        request = undefined;
      }
    }
    void refresh();
    const timer = window.setInterval(refresh, 2000);
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      disposed = true;
      request?.abort();
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [refreshTick]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (isSundaeBase(p)) return false;
      if (category !== "all" && p.category !== category) return false;
      if (q && !p.name.toLowerCase().includes(q) && !p.description.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [products, category, search]);

  const addToCart = (line: CartLine | null) => {
    if (!line || line.maximum <= 0) return;
    setCart((prev) => {
      const existing = prev.find((l) => l.key === line.key);
      if (existing) {
        const nextQty = Math.min(line.maximum, existing.quantity + 1);
        return prev.map((l) => (l.key === line.key ? { ...l, quantity: nextQty } : l));
      }
      return [...prev, line];
    });
  };

  const updateCartQty = (key: string, delta: number) => {
    if (club.code && cart.some(line => line.key === key && line.quantity + delta <= 0)) {
      if (cart.length === 1) club.change("");
      else if (!rewardAmount(cart.filter(line => line.key !== key).map(line => line.product))) club.setRedeem(false);
    }
    setCart((prev) =>
      prev
        .map((l) => {
          if (l.key !== key) return l;
          const next = Math.min(l.maximum, l.quantity + delta);
          return next <= 0 ? null : { ...l, quantity: next };
        })
        .filter((x): x is CartLine => Boolean(x))
    );
  };

  const discountValueNum = useMemo(() => {
    if (discountType === "none") return 0;
    if (discountType === "percent") return Math.min(100, Math.max(0, Number(discountInput) || 0));
    return dollarsToCents(discountInput);
  }, [discountType, discountInput]);

  const totals = useMemo(
    () =>
      computeOrderTotals({
        lines: cart,
        discountType: redeem ? "fixed" : discountType,
        discountValue: redeem ? reward : discountValueNum,
        taxRateBps,
      }),
    [cart, discountType, discountValueNum, taxRateBps, reward, redeem]
  );

  const cashReceivedCents = dollarsToCents(cashReceivedStr);
  const cashChangeCents = Math.max(0, cashReceivedCents - totals.totalCents);

  const addCustomIceCreamToCart = () => {
    if (!selectedLine?.maximum) return;
    addToCart(selectedLine);
    setSelFlavorId(0);
    setExtraIds([0, 0]);
    setSelToppingIds([]);
    setBuilderMode(false);
  };

  const openCheckout = () => {
    setOrderNotice("");
    setPayError("");
    setDeclined(false);
    setReviewOrder(false);
    setPayMethod("cash");
    setTestCard("4242");
    setCashReceivedStr((totals.totalCents / 100).toFixed(2));
    payDialogRef.current?.showModal();
  };

  const submitSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busyRef.current || declined || reviewOrder) return;
    busyRef.current = true;
    setPayError("");
    setSubmitting(true);
    try {
      if (!attempt.current) {
        const body = JSON.stringify({
          expectedTotalCents: totals.totalCents,
          expectedTaxRateBps: taxRateBps,
          ...(club.code ? { loyalty: { code: club.code, redeem } } : {}),
          items: cart.map((l) => ({
            productId: l.product.id,
            quantity: l.quantity,
            expectedListUnitPriceCents: isSundaeBase(l.product) ? undefined : l.product.priceCents,
            expectedOfferPercent: isSundaeBase(l.product) ? undefined : l.product.offerPercent,
            expectedUnitPriceCents: l.unitPriceCents,
            sundae: l.sundae,
            notes: l.notes || "",
          })),
          discountType,
          discountValue: discountValueNum,
          customer: consumerFinal
            ? { name: "Consumidor final", idNumber: "9999999999999" }
            : { name: customerName, idNumber: customerIdNumber },
          payment:
            payMethod === "cash"
              ? { method: "cash", receivedCents: cashReceivedCents }
              : payMethod === "card"
                ? { method: "card", testCard }
                : { method: "transfer", reference: transferRef },
        });
        attempt.current = { key: crypto.randomUUID(), body };
      }
      const res = await fetch("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": attempt.current.key },
        body: attempt.current.body,
        signal: AbortSignal.timeout(18000),
      });

      if (res.status >= 500) throw new Error("No se recibió confirmación");
      const data = await res.json();
      attempt.current = null;
      setUnconfirmed(false);
      if (!res.ok) {
        if (data.code === "reward_changed") {
          club.setRedeem(false);
          void club.refresh(club.code);
        }
        if (res.status === 402) {
          setDeclined(true);
        } else {
          setPayError(data.error || "No se pudo procesar el cobro.");
          if ([409, 404].includes(res.status)) {
            setReviewOrder(true);
            if (typeof data.taxRateBps === "number") setTaxRate(data.taxRateBps);
          }
        }
        return;
      }

      payDialogRef.current?.close();
      club.change("");
      setCart([]);
      setOrderNotice("");
      setConsumerFinal(true);
      setCustomerName("");
      setCustomerIdNumber("");
      setDiscountType("none");
      setDiscountInput("0");
      setTransferRef("");
      setMobileCartOpen(false);
      setCompletedInvoice({
        ...data.invoice,
        loyalty: data.loyalty,
        receivedCents: data.payment.receivedCents,
        changeCents: data.payment.changeCents,
        reference: data.payment.reference,
        cardLast4: data.payment.cardLast4,
        status: "issued",
      });
    } catch {
      setUnconfirmed(true);
      setPayError("Falta la respuesta de caja. Comprueba el mismo intento para recuperar su resultado.");
    } finally {
      busyRef.current = false;
      setSubmitting(false);
      if (!attempt.current) setRefreshTick(tick => tick + 1);
    }
  };

  const cartItemsCount = cart.reduce((acc, l) => acc + l.quantity, 0);
  const orderUpdate = orderNotice && (
    <p role="status" className="mb-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-sm">{orderNotice}</p>
  );

  const ticket = (
    <>
      <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: "var(--border-subtle)" }}>
        <h2 id="titulo-pedido" className="font-display text-lg font-bold flex items-center gap-2">
          <ShoppingCart className="w-4 h-4" style={{ color: "var(--brand-berry-ink)" }} />
          Pedido actual
        </h2>
        <div className="flex items-center gap-2">
          {cart.length > 0 && (
            <button
              type="button"
              onClick={() => { setCart([]); club.change(""); setOrderNotice(""); }}
              className="text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              style={{ color: "var(--text-muted)" }}
            >
              <Trash2 className="w-3.5 h-3.5" /> Vaciar
            </button>
          )}
          {mobileCartOpen && (
            <button
              type="button"
              onClick={() => ticketRef.current?.close()}
              aria-label="Cerrar pedido"
              className="lg:hidden rounded-lg p-1 border cursor-pointer"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {mobileCartOpen && orderUpdate}
      {cart.length === 0 ? (
        <p className="py-8 text-center text-xs" style={{ color: "var(--text-muted)" }}>
          Elige un producto de la carta para empezar.
        </p>
      ) : (
        <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
          {cart.map((line, index) => (
            <div
              key={line.key}
              className="rounded-xl p-2.5 border flex items-center justify-between gap-2"
              style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-page)" }}
            >
              <div className="min-w-0">
                <p className="text-xs font-bold truncate">{line.product.name}</p>
                <p className="text-[11px] tabular-nums" style={{ color: "var(--text-muted)" }}>
                  {line.notes && <span className="block">{line.notes}</span>}
                  {gross(line.unitPriceCents)} c/u
                  {!isSundaeBase(line.product) && line.product.offerPercent > 0 && <span className="block font-bold" style={{ color: "var(--brand-berry-ink)" }}>Oferta −{line.product.offerPercent} %</span>}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  aria-label={`Restar ${line.product.name}`}
                  onClick={() => updateCartQty(line.key, -1)}
                  className="w-7 h-7 rounded-lg border flex items-center justify-center cursor-pointer"
                  style={{ borderColor: "var(--border-subtle)" }}
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-6 text-center text-xs font-extrabold tabular-nums">{line.quantity}</span>
                <button
                  type="button"
                  aria-label={`Sumar ${line.product.name}`}
                  disabled={line.quantity >= line.maximum}
                  onClick={() => updateCartQty(line.key, 1)}
                  className="w-7 h-7 rounded-lg border flex items-center justify-center cursor-pointer disabled:opacity-40"
                  style={{ borderColor: "var(--border-subtle)" }}
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                <span className="w-14 text-right text-xs font-extrabold tabular-nums">
                  {formatUsd(grossLines[index])}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Cliente */}
      <div className="space-y-2 pt-2 border-t" style={{ borderColor: "var(--border-subtle)" }}>
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold">Cliente</span>
          <button
            type="button"
            onClick={() => setConsumerFinal((v) => !v)}
            className="font-bold underline cursor-pointer"
            style={{ color: "var(--brand-royal-ink)" }}
          >
            {consumerFinal ? "Ingresar RUC / Cédula" : "Usar Consumidor final"}
          </button>
        </div>
        {consumerFinal ? (
          <p className="text-xs px-3 py-2 rounded-xl" style={{ backgroundColor: "var(--bg-subtle)" }}>
            Consumidor final · 9999999999999
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              aria-label="Nombre del cliente"
              placeholder="Nombre del cliente"
              className="rounded-xl border px-2.5 py-2 text-xs"
              style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-page)" }}
            />
            <input
              type="text"
              value={customerIdNumber}
              onChange={(e) => setCustomerIdNumber(e.target.value)}
              aria-label="Cédula o RUC de prueba"
              placeholder="Cédula o RUC de prueba"
              className="rounded-xl border px-2.5 py-2 text-xs tabular-nums"
              style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-page)" }}
            />
          </div>
        )}
      </div>

      {/* Descuento */}
      {cart.length > 0 && <RosiRewards rewards={club}
        rewardGross={withTax(totals.subtotalCents, taxRateBps) - withTax(totals.subtotalCents - reward, taxRateBps)}
        discount={discountType !== "none"} locked={submitting || unconfirmed} />}
      <div className="space-y-1.5 pt-2 border-t" style={{ borderColor: "var(--border-subtle)" }}>
        <span className="text-xs font-bold block">Descuento sobre el subtotal sin IVA</span>
        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              ["none", "0 %"],
              ["percent", "%"],
              ["fixed", "$ Fijo"],
            ] as const
          ).map(([t, lbl]) => (
            <button
              key={t}
              aria-pressed={discountType === t}
              type="button"
              onClick={() => {
                setDiscountType(t);
                club.setRedeem(false);
                setDiscountInput(t === "none" ? "0" : t === "percent" ? "10" : "1.00");
              }}
              className="rounded-lg py-1.5 text-xs font-bold border cursor-pointer"
              style={{
                backgroundColor: discountType === t ? "var(--berry-soft)" : "transparent",
                borderColor: discountType === t ? "var(--brand-berry)" : "var(--border-subtle)",
                color: discountType === t ? "var(--brand-berry-ink)" : "var(--text-main)",
              }}
            >
              {lbl}
            </button>
          ))}
        </div>
        {discountType !== "none" && (
          <input
            type="number"
            step={discountType === "percent" ? "1" : "0.25"}
            min="0"
            value={discountInput}
            onChange={(e) => setDiscountInput(e.target.value)}
            aria-label="Valor de descuento"
            className="w-full rounded-xl border px-3 py-1.5 text-xs tabular-nums"
            style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-page)" }}
          />
        )}
      </div>

      {/* Totales exactos al centavo */}
      <div className="space-y-1.5 pt-2 border-t text-xs" style={{ borderColor: "var(--border-subtle)" }}>
        <div className="flex justify-between">
          <span style={{ color: "var(--text-muted)" }}>Subtotal con IVA</span>
          <span className="tabular-nums font-semibold">{gross(totals.subtotalCents)}</span>
        </div>
        {totals.discountCents > 0 && (
          <div className="flex justify-between" style={{ color: "var(--brand-berry-ink)" }}>
            <span>{redeem ? "Huellitas de Rosi" : "Descuento con IVA"}</span>
            <span className="tabular-nums font-bold">-{formatUsd(withTax(totals.subtotalCents, taxRateBps) - totals.totalCents)}</span>
          </div>
        )}
        <div className="flex justify-between">
          <span style={{ color: "var(--text-muted)" }}>IVA incluido ({(taxRateBps / 100).toLocaleString("es-EC")} %)</span>
          <span className="tabular-nums font-semibold">{formatUsd(totals.taxCents)}</span>
        </div>
        <div className="flex justify-between text-lg font-extrabold pt-2 border-t" style={{ borderColor: "var(--border-subtle)" }}>
          <span>Total</span>
          <span className="tabular-nums" style={{ color: "var(--brand-royal-ink)" }}>
            {formatUsd(totals.totalCents)}
          </span>
        </div>
      </div>

      <button
        type="button"
        disabled={cart.length === 0 || (!consumerFinal && (!customerName.trim() || !customerIdNumber.trim()))}
        data-tour="checkout"
        onClick={openCheckout}
        className="w-full rounded-2xl py-3.5 text-sm font-extrabold text-white shadow-md disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-transform active:scale-99"
        style={{ backgroundColor: "var(--brand-berry)" }}
      >
        Cobrar {formatUsd(totals.totalCents)}
      </button>
    </>
  );

  return (
    <AppShell user={user}>
      {syncError && <p role="status" className="mb-3 text-sm">Conexión con el catálogo interrumpida. La caja volverá a comprobar los precios.</p>}
      {!mobileCartOpen && orderUpdate}
      {unconfirmed && (
        <div className="checkout-recover" role="status">
          <span>Hay un cobro pendiente de confirmación.</span>
          <button type="button" onClick={() => payDialogRef.current?.showModal()}>Consultar el cobro</button>
        </div>
      )}
      <div inert={unconfirmed} className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Columna izquierda: Catálogo POS */}
        <section className="flex-1 min-w-0 w-full space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold">Punto de venta</h1>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                Precios con IVA incluido. Elige los productos del pedido.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setBuilderMode((v) => !v)}
              data-tour="builder"
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold border cursor-pointer"
              style={{
                backgroundColor: builderMode ? "var(--brand-berry)" : "var(--berry-soft)",
                color: builderMode ? "#fff" : "var(--brand-berry-ink)",
                borderColor: "var(--brand-berry)",
              }}
            >
              <IceCreamCone className="w-4 h-4" />
              {builderMode ? "Ver catálogo" : "Arma un helado"}
            </button>
          </div>

          {builderMode ? (
            <div
              className="page-enter rounded-2xl border p-4 sm:p-5 space-y-4"
              style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
            >
              <h2 className="font-bold text-base">Arma un helado</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2" data-tour="pos-base">
                  <p className="text-xs font-extrabold" style={{ color: "var(--brand-royal-ink)" }}>
                    1. Base
                  </p>
                  {bases.map((b) => (
                    <button
                      key={b.id}
                      aria-pressed={selectedBase?.id === b.id}
                      type="button"
                      onClick={() => setSelBaseId(b.id)}
                      className="w-full flex justify-between rounded-xl px-3 py-2 text-xs font-semibold border cursor-pointer"
                      style={{
                        backgroundColor: selectedBase?.id === b.id ? "var(--royal-soft)" : "transparent",
                        borderColor: selectedBase?.id === b.id ? "var(--brand-royal)" : "var(--border-subtle)",
                      }}
                    >
                      <span>{b.name}</span>
                      <span className="tabular-nums font-bold">{gross(saleUnitPrice(b))}{b.offerPercent > 0 && ` (−${b.offerPercent} %)`}</span>
                    </button>
                  ))}
                </div>
                <div className="space-y-2" data-tour="pos-flavors">
                  <p className="text-xs font-extrabold" style={{ color: "var(--brand-berry-ink)" }}>
                    2. Sabores
                  </p>
                  <label className="block text-xs">
                    Sabor incluido
                    <select value={selFlavorId} onChange={e => setSelFlavorId(Number(e.target.value))} className="block mt-1 w-full rounded-xl border px-2 py-2" style={{ backgroundColor: "var(--bg-page)", borderColor: "var(--border-subtle)" }}>
                      <option value={0}>Elige una bola</option>
                      {flavors.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                    </select>
                  </label>
                  {extraIds.map((id, index) => (
                    <label key={index} className="block text-xs">
                      Bola extra {index + 1}
                      <select value={id} onChange={e => setExtraIds(prev => prev.map((old, i) => i === index ? Number(e.target.value) : old))} className="block mt-1 w-full rounded-xl border px-2 py-2" style={{ backgroundColor: "var(--bg-page)", borderColor: "var(--border-subtle)" }}>
                        <option value={0}>Sin extra</option>
                        {flavors.map(f => <option key={f.id} value={f.id}>{f.name} · +{gross(saleUnitPrice(f))}</option>)}
                      </select>
                    </label>
                  ))}
                </div>
                <div className="space-y-2" data-tour="pos-toppings">
                  <p className="text-xs font-extrabold" style={{ color: "var(--brand-cacao-ink)" }}>
                    3. Toppings
                  </p>
                  {toppings.map((t) => {
                    const active = selToppingIds.includes(t.id);
                    return (
                      <button
                        key={t.id}
                        aria-pressed={active}
                        disabled={!active && selToppingIds.length >= 8}
                        type="button"
                        onClick={() =>
                          setSelToppingIds((prev) =>
                            prev.includes(t.id) ? prev.filter((x) => x !== t.id) : [...prev, t.id]
                          )
                        }
                        className="w-full flex justify-between rounded-xl px-3 py-2 text-xs font-semibold border cursor-pointer"
                        style={{
                          backgroundColor: active ? "var(--mango-soft)" : "transparent",
                          borderColor: active ? "var(--brand-mango)" : "var(--border-subtle)",
                        }}
                      >
                        <span>{t.name}</span>
                        <span className="tabular-nums font-bold">+{gross(saleUnitPrice(t))}{t.offerPercent > 0 && ` (−${t.offerPercent} %)`}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <button
                type="button"
                disabled={!selectedLine?.maximum}
                onClick={addCustomIceCreamToCart}
                className="rounded-xl px-5 py-2.5 text-xs font-bold text-white cursor-pointer"
                style={{ backgroundColor: "var(--brand-berry)" }}
              >
                Agregar combinación al pedido {selectedLine && gross(selectedLine.unitPriceCents)}
              </button>
            </div>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: "var(--text-muted)" }} />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Buscar sabor, copa, café..."
                    aria-label="Buscar producto"
                    className="w-full rounded-xl border pl-10 pr-3.5 py-2.5 text-sm outline-none"
                    style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  aria-pressed={category === "all"}
                  onClick={() => setCategory("all")}
                  className="wr-tab rounded-full px-3 py-1.5 text-xs font-bold border cursor-pointer"
                >
                  Todo
                </button>
                {CATEGORIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={category === c.id}
                    onClick={() => setCategory(c.id)}
                    className="wr-tab rounded-full px-3 py-1.5 text-xs font-bold border cursor-pointer"
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              <div key={category} className="wr-pos-grid page-enter">
                {filteredProducts.length === 0 && <p className="col-span-full text-sm py-6" role="status">Sin resultados. Prueba otro nombre o categoría.</p>}
                {filteredProducts.map((p) => {
                  const soldOut = p.maxProducible <= 0;
                  const inCart = cart.find((l) => l.product.id === p.id)?.quantity ?? 0;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      disabled={soldOut}
                      onClick={() => {
                        if (coneScoops(p)) { setConeId(p.id); coneDialog.current?.showModal(); }
                        else addToCart(makeLine(p, productsById));
                      }}
                      className="text-left rounded-2xl border overflow-hidden flex flex-col justify-between transition-transform active:scale-[0.98] disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                      style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden">
                        <Image unoptimized src={p.imageUrl} alt="" width={320} height={200} className="w-full h-full object-cover" loading="lazy" />
                        {inCart > 0 && (
                          <span
                            className="absolute top-2 left-2 rounded-full px-2 py-0.5 text-[11px] font-extrabold text-white shadow"
                            style={{ backgroundColor: "var(--brand-berry)" }}
                          >
                            ×{inCart}
                          </span>
                        )}
                        <span
                          className="absolute bottom-1.5 right-1.5 rounded-md px-1.5 py-0.5 text-[10px] font-bold"
                          style={{
                            backgroundColor: soldOut ? "#fee2e2" : "rgba(0,0,0,0.68)",
                            color: soldOut ? "#b91c1c" : "#ffffff",
                          }}
                        >
                          {soldOut ? "Sin stock" : `Disp: ${p.maxProducible}`}
                        </span>
                      </div>
                      <div className="wr-pos-copy">
                        <strong>{p.name}</strong>
                        <p className="wr-pos-price tabular-nums">
                          {gross(saleUnitPrice(p))}
                          {p.offerPercent > 0 && (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                              <del>{gross(p.priceCents)}</del> −{p.offerPercent} %
                            </span>
                          )}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </section>

        {/* Botón flotante móvil para abrir el ticket */}
          <div data-tour-fixed="" data-empty={cart.length === 0} className="wr-mobile-order lg:hidden fixed bottom-4 inset-x-4 z-20">
            <button
              type="button"
              data-tour="checkout"
              onClick={() => setMobileCartOpen(true)}
              className="w-full rounded-2xl px-4 py-3.5 text-sm font-extrabold text-white shadow-xl flex items-center justify-between cursor-pointer"
              style={{ backgroundColor: "var(--brand-berry)" }}
            >
              <span className="inline-flex items-center gap-2">
                <ShoppingCart className="w-4 h-4" />
                Pedido ({cartItemsCount})
              </span>
              <span className="tabular-nums">Cobrar {formatUsd(totals.totalCents)}</span>
            </button>
          </div>

        {/* Columna derecha: Ticket / Orden actual */}
        {mobileCartOpen ? (
          <dialog ref={ticketRef} aria-labelledby="titulo-pedido" onClose={() => setMobileCartOpen(false)}
            className="wr-mobile-ticket wr-cart space-y-4">
            {ticket}
          </dialog>
        ) : (
          <aside aria-labelledby="titulo-pedido" className="wr-cart hidden lg:block lg:w-80 xl:w-96 lg:shrink-0 lg:sticky lg:top-6 rounded-2xl border p-4 sm:p-5 space-y-4">
            {ticket}
          </aside>
        )}
      </div>

      <dialog ref={coneDialog} aria-labelledby="pos-cone-title" className="checkout-dialog" onClose={() => setConeId(undefined)}>
        <div className="p-5">
          <h2 id="pos-cone-title" className="font-display text-xl">{configuredCone?.name ?? "Cono no disponible"}</h2>
          {configuredCone && <ConeFlavorPicker key={configuredCone.id} cone={configuredCone} products={products}>
            {selection => {
              const line = selection && makeLine(configuredCone, productsById, selection);
              return <button className="checkout-primary mt-4" type="button" disabled={!line?.maximum} onClick={() => {
                addToCart(line); coneDialog.current?.close();
          }}>Añadir al pedido · {gross(saleUnitPrice(configuredCone))}</button>;
            }}
          </ConeFlavorPicker>}
          <button type="button" className="checkout-back" onClick={() => coneDialog.current?.close()}>Volver a la caja</button>
        </div>
      </dialog>

      <dialog ref={payDialogRef} aria-labelledby="pay-modal-title" className="checkout-dialog"
        onCancel={e => { if (busyRef.current) e.preventDefault(); }}
        onClick={e => { if (e.target === payDialogRef.current && !busyRef.current) payDialogRef.current?.close(); }}
        onClose={() => { if (unconfirmed) setMobileCartOpen(false); }}>
        <form onSubmit={submitSale}>
          <header className="checkout-header">
            <div><h2 id="pay-modal-title">Cobrar pedido</h2><p>{cartItemsCount} {cartItemsCount === 1 ? "producto" : "productos"} · IVA incluido</p></div>
            <strong>{formatUsd(totals.totalCents)}</strong>
            <button type="button" disabled={submitting} aria-label="Cerrar cobro" onClick={() => payDialogRef.current?.close()}><X size={18}/></button>
          </header>
          <div className="checkout-body">
            <fieldset className="checkout-methods" disabled={submitting || unconfirmed}>
              <legend>Forma de pago</legend>
              <div>{([
                ["cash", "Efectivo", Banknote], ["card", "Tarjeta", CreditCard], ["transfer", "Transferencia", Landmark]
              ] as const).map(([method,label,Icon]) => <button key={method} type="button" aria-pressed={method === payMethod}
                onClick={() => { setPayMethod(method); setDeclined(false); if (!reviewOrder) setPayError(""); }}>
                <Icon size={19} aria-hidden="true"/>{label}
              </button>)}</div>
            </fieldset>
            <fieldset className="checkout-fields" disabled={submitting || unconfirmed} aria-label="Datos del pago">
              {payMethod === "cash" && <>
                <label htmlFor="efectivo-recibido">Efectivo recibido (USD)</label>
                <input id="efectivo-recibido" type="number" step="0.01" min={(totals.totalCents/100).toFixed(2)} inputMode="decimal" required
                  value={cashReceivedStr} onChange={e => setCashReceivedStr(e.target.value)}/>
                <div className="checkout-cash-options"><button type="button" onClick={() => setCashReceivedStr((totals.totalCents/100).toFixed(2))}>Importe exacto</button>
                  {[5,10,20,50].filter(bill => bill*100 > totals.totalCents).slice(0,3).map(bill =>
                    <button type="button" key={bill} onClick={() => setCashReceivedStr(String(bill))}>${bill}</button>)}</div>
                <p className="checkout-change"><span>Vuelto</span><strong>{formatUsd(cashChangeCents)}</strong></p>
              </>}
              {payMethod === "transfer" && <>
                <label htmlFor="transfer-ref">Referencia de prueba</label>
                <input id="transfer-ref" required minLength={4} maxLength={80} value={transferRef}
                  onChange={e=>setTransferRef(e.target.value)} placeholder="Ej. TRF-884210" />
              </>}
              {payMethod === "card" && !declined && <fieldset className="checkout-wallet">
                <legend>Elige una tarjeta de prueba</legend>
                <div>{(["4242","0002"] as const).map(last4 => <label key={last4} className={last4 === "4242" ? "demo-card demo-card-credit" : "demo-card demo-card-empty"}>
                  <input type="radio" name="test-card" value={last4} checked={testCard===last4} onChange={()=>{setTestCard(last4); setPayError("");}}/>
                  <span className="card-face" aria-hidden="true"><Wifi size={21}/><span>•••• {last4}</span></span>
                  <span className="card-description"><strong>{last4==="4242"?"Con saldo":"Sin fondos"}</strong><span className="sr-only"> · {last4}</span><span className="card-choice" aria-hidden="true"/></span>
                </label>)}</div>
              </fieldset>}
            </fieldset>
            {declined && <div className="checkout-declined" role="alert"><AlertTriangle size={22}/><div>
              <strong>Pago rechazado</strong><p>La tarjeta •••• 0002 tiene saldo insuficiente. El pedido sigue abierto.</p></div></div>}
            {payError && <p role="alert" className="checkout-error">{payError}</p>}
            {declined ? <button key="retry-card" type="button" className="checkout-primary" onClick={()=>{setTestCard("4242");setDeclined(false);}}>Probar otra tarjeta</button>
              : reviewOrder ? <button type="button" className="checkout-primary" onClick={()=>payDialogRef.current?.close()}>Revisar pedido</button>
              : <button key="confirm-payment" type="submit" className="checkout-primary" disabled={submitting}>
                {submitting ? <LoaderCircle size={18} className="checkout-spinner" aria-hidden="true"/> : <CheckCircle2 size={18} aria-hidden="true"/>}
                {submitting ? "Consultando caja…" : unconfirmed ? "Comprobar el intento" : "Cobrar " + formatUsd(totals.totalCents)}
              </button>}
            <button type="button" className="checkout-back" disabled={submitting} onClick={()=>payDialogRef.current?.close()}>{unconfirmed ? "Cerrar consulta" : "Volver al pedido"}</button>
          </div>
        </form>
      </dialog>

      <InvoiceModal invoice={completedInvoice} onClose={() => setCompletedInvoice(null)} />
    </AppShell>
  );
}
