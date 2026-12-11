"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  CreditCard,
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
import { computeOrderTotals, dollarsToCents, formatUsd, type DiscountType } from "@/lib/money";
import type { ProductDto } from "@/lib/catalog";

interface CartLine {
  product: ProductDto;
  quantity: number;
  notes?: string;
}

interface PosTerminalProps {
  user: NavUser;
  initialProducts: ProductDto[];
  taxRateBps: number;
}

export function PosTerminal({ user, initialProducts, taxRateBps }: PosTerminalProps) {
  const [products, setProducts] = useState<ProductDto[]>(initialProducts);
  const [category, setCategory] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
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
  const [cardNumber, setCardNumber] = useState("4532 0190 0000 4242");
  const [cardHolder, setCardHolder] = useState("CLIENTE DEMO");
  const [cardCvv, setCardCvv] = useState("123");
  const [transferRef, setTransferRef] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [payError, setPayError] = useState("");
  const [completedInvoice, setCompletedInvoice] = useState<InvoiceViewData | null>(null);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);

  // Constructor rápido en POS
  const [builderMode, setBuilderMode] = useState(false);
  const bases = useMemo(
    () => products.filter((p) => (p.category === "conos" || p.category === "copas") && p.maxProducible > 0),
    [products]
  );
  const flavors = useMemo(
    () => products.filter((p) => p.category === "sabores" && p.maxProducible > 0),
    [products]
  );
  const toppings = useMemo(
    () => products.filter((p) => p.category === "toppings" && p.maxProducible > 0),
    [products]
  );
  const [selBaseId, setSelBaseId] = useState<number>(bases[0]?.id ?? 0);
  const [selFlavorIds, setSelFlavorIds] = useState<number[]>([]);
  const [selToppingIds, setSelToppingIds] = useState<number[]>([]);

  const reloadProducts = async () => {
    const res = await fetch("/api/products?activeOnly=1");
    if (res.ok) {
      const data = await res.json();
      setProducts(data.products);
    }
  };

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (category !== "all" && p.category !== category) return false;
      if (q && !p.name.toLowerCase().includes(q) && !p.description.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [products, category, search]);

  const addToCart = (product: ProductDto, qty = 1, notes?: string) => {
    if (product.maxProducible <= 0) return;
    setCart((prev) => {
      const existing = prev.find((l) => l.product.id === product.id);
      if (existing) {
        const nextQty = Math.min(product.maxProducible, existing.quantity + qty);
        return prev.map((l) => (l.product.id === product.id ? { ...l, quantity: nextQty } : l));
      }
      return [...prev, { product, quantity: Math.min(product.maxProducible, qty), notes }];
    });
  };

  const updateCartQty = (productId: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((l) => {
          if (l.product.id !== productId) return l;
          const next = Math.min(l.product.maxProducible, l.quantity + delta);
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
        lines: cart.map((l) => ({ unitPriceCents: l.product.priceCents, quantity: l.quantity })),
        discountType,
        discountValue: discountValueNum,
        taxRateBps,
      }),
    [cart, discountType, discountValueNum, taxRateBps]
  );

  const cashReceivedCents = dollarsToCents(cashReceivedStr);
  const cashChangeCents = Math.max(0, cashReceivedCents - totals.totalCents);

  const addCustomIceCreamToCart = () => {
    const base = bases.find((b) => b.id === selBaseId);
    if (base) addToCart(base, 1, "Base de armado personalizado");
    for (const fid of selFlavorIds) {
      const fl = flavors.find((f) => f.id === fid);
      if (fl) addToCart(fl, 1, "Sabor armado");
    }
    for (const tid of selToppingIds) {
      const tp = toppings.find((t) => t.id === tid);
      if (tp) addToCart(tp, 1, "Topping armado");
    }
    setSelFlavorIds([]);
    setSelToppingIds([]);
    setBuilderMode(false);
  };

  const openCheckout = () => {
    setPayError("");
    setCashReceivedStr((totals.totalCents / 100).toFixed(2));
    payDialogRef.current?.showModal();
  };

  const submitSale = async (e: React.FormEvent) => {
    e.preventDefault();
    setPayError("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((l) => ({
            productId: l.product.id,
            quantity: l.quantity,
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
                ? { method: "card", cardNumber, cardHolder, cardCvv }
                : { method: "transfer", reference: transferRef },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setPayError(data.error || "No se pudo procesar el cobro.");
        setSubmitting(false);
        return;
      }

      payDialogRef.current?.close();
      setCart([]);
      setDiscountType("none");
      setDiscountInput("0");
      setTransferRef("");
      setMobileCartOpen(false);
      setCompletedInvoice({
        ...data.invoice,
        receivedCents: data.payment.receivedCents,
        changeCents: data.payment.changeCents,
        reference: data.payment.reference,
        cardLast4: data.payment.cardLast4,
        status: "issued",
      });
      await reloadProducts();
    } catch {
      setPayError("Error de conexión al procesar la venta.");
    } finally {
      setSubmitting(false);
    }
  };

  const cartItemsCount = cart.reduce((acc, l) => acc + l.quantity, 0);

  return (
    <AppShell user={user}>
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Columna izquierda: Catálogo POS */}
        <section className="flex-1 min-w-0 w-full space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold">Punto de Venta</h1>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                Toca para agregar · Stock validado por receta en tiempo real.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setBuilderMode((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold border cursor-pointer"
              style={{
                backgroundColor: builderMode ? "var(--brand-berry)" : "var(--berry-soft)",
                color: builderMode ? "#fff" : "var(--brand-berry)",
                borderColor: "var(--brand-berry)",
              }}
            >
              <IceCreamCone className="w-4 h-4" />
              {builderMode ? "Ver Catálogo" : "Arma un Helado"}
            </button>
          </div>

          {builderMode ? (
            <div
              className="rounded-2xl border p-4 sm:p-5 space-y-4"
              style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
            >
              <h2 className="font-bold text-base">Constructor Rápido en Caja</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <p className="text-xs font-extrabold" style={{ color: "var(--brand-royal)" }}>
                    1. Base
                  </p>
                  {bases.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setSelBaseId(b.id)}
                      className="w-full flex justify-between rounded-xl px-3 py-2 text-xs font-semibold border cursor-pointer"
                      style={{
                        backgroundColor: selBaseId === b.id ? "var(--royal-soft)" : "transparent",
                        borderColor: selBaseId === b.id ? "var(--brand-royal)" : "var(--border-subtle)",
                      }}
                    >
                      <span>{b.name}</span>
                      <span className="tabular-nums font-bold">{formatUsd(b.priceCents)}</span>
                    </button>
                  ))}
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-extrabold" style={{ color: "var(--brand-berry)" }}>
                    2. Sabores
                  </p>
                  {flavors.map((f) => {
                    const active = selFlavorIds.includes(f.id);
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() =>
                          setSelFlavorIds((prev) =>
                            prev.includes(f.id) ? prev.filter((x) => x !== f.id) : [...prev, f.id]
                          )
                        }
                        className="w-full flex justify-between rounded-xl px-3 py-2 text-xs font-semibold border cursor-pointer"
                        style={{
                          backgroundColor: active ? "var(--berry-soft)" : "transparent",
                          borderColor: active ? "var(--brand-berry)" : "var(--border-subtle)",
                        }}
                      >
                        <span>{f.name}</span>
                        <span className="tabular-nums font-bold">+{formatUsd(f.priceCents)}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-extrabold" style={{ color: "var(--brand-cacao)" }}>
                    3. Toppings
                  </p>
                  {toppings.map((t) => {
                    const active = selToppingIds.includes(t.id);
                    return (
                      <button
                        key={t.id}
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
                        <span className="tabular-nums font-bold">+{formatUsd(t.priceCents)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <button
                type="button"
                onClick={addCustomIceCreamToCart}
                className="rounded-xl px-5 py-2.5 text-xs font-bold text-white cursor-pointer"
                style={{ backgroundColor: "var(--brand-berry)" }}
              >
                Agregar Combinación al Pedido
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
                  onClick={() => setCategory("all")}
                  className="rounded-full px-3 py-1.5 text-xs font-bold border cursor-pointer"
                  style={{
                    backgroundColor: category === "all" ? "var(--brand-royal)" : "var(--bg-surface)",
                    color: category === "all" ? "#fff" : "var(--text-main)",
                    borderColor: category === "all" ? "var(--brand-royal)" : "var(--border-subtle)",
                  }}
                >
                  Todo
                </button>
                {CATEGORIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCategory(c.id)}
                    className="rounded-full px-3 py-1.5 text-xs font-bold border cursor-pointer"
                    style={{
                      backgroundColor: category === c.id ? "var(--brand-royal)" : "var(--bg-surface)",
                      color: category === c.id ? "#fff" : "var(--text-main)",
                      borderColor: category === c.id ? "var(--brand-royal)" : "var(--border-subtle)",
                    }}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {filteredProducts.map((p) => {
                  const soldOut = p.maxProducible <= 0;
                  const inCart = cart.find((l) => l.product.id === p.id)?.quantity ?? 0;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      disabled={soldOut}
                      onClick={() => addToCart(p, 1)}
                      className="text-left rounded-2xl border overflow-hidden flex flex-col justify-between transition-transform active:scale-[0.98] disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                      style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden">
                        <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" loading="lazy" />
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
                      <div className="p-3">
                        <p className="text-xs sm:text-sm font-bold leading-snug line-clamp-1">{p.name}</p>
                        <p className="text-sm font-extrabold tabular-nums mt-0.5" style={{ color: "var(--brand-royal)" }}>
                          {formatUsd(p.priceCents)}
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
        {cart.length > 0 && (
          <div className="lg:hidden fixed bottom-4 inset-x-4 z-20">
            <button
              type="button"
              onClick={() => setMobileCartOpen(true)}
              className="w-full rounded-2xl px-4 py-3.5 text-sm font-extrabold text-white shadow-xl flex items-center justify-between cursor-pointer"
              style={{ backgroundColor: "var(--brand-royal)" }}
            >
              <span className="inline-flex items-center gap-2">
                <ShoppingCart className="w-4 h-4" />
                Pedido ({cartItemsCount})
              </span>
              <span className="tabular-nums">Cobrar {formatUsd(totals.totalCents)}</span>
            </button>
          </div>
        )}

        {/* Columna derecha: Ticket / Orden actual */}
        <aside
          className={`${
            mobileCartOpen
              ? "fixed inset-0 z-40 p-4 overflow-y-auto"
              : "hidden lg:block lg:w-96 lg:shrink-0 lg:sticky lg:top-6"
          } rounded-3xl border p-4 sm:p-5 space-y-4 shadow-sm`}
          style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
        >
          <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: "var(--border-subtle)" }}>
            <h2 className="font-display text-lg font-bold flex items-center gap-2">
              <ShoppingCart className="w-4 h-4" style={{ color: "var(--brand-berry)" }} />
              Pedido Actual
            </h2>
            <div className="flex items-center gap-2">
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCart([])}
                  className="text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  style={{ color: "var(--text-muted)" }}
                >
                  <Trash2 className="w-3.5 h-3.5" /> Vaciar
                </button>
              )}
              {mobileCartOpen && (
                <button
                  type="button"
                  onClick={() => setMobileCartOpen(false)}
                  aria-label="Cerrar pedido"
                  className="lg:hidden rounded-lg p-1 border cursor-pointer"
                  style={{ borderColor: "var(--border-subtle)" }}
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {cart.length === 0 ? (
            <p className="py-8 text-center text-xs" style={{ color: "var(--text-muted)" }}>
              Selecciona productos de la izquierda para armar el pedido.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {cart.map((line) => (
                <div
                  key={line.product.id}
                  className="rounded-xl p-2.5 border flex items-center justify-between gap-2"
                  style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-page)" }}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{line.product.name}</p>
                    <p className="text-[11px] tabular-nums" style={{ color: "var(--text-muted)" }}>
                      {formatUsd(line.product.priceCents)} c/u
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      aria-label={`Restar ${line.product.name}`}
                      onClick={() => updateCartQty(line.product.id, -1)}
                      className="w-7 h-7 rounded-lg border flex items-center justify-center cursor-pointer"
                      style={{ borderColor: "var(--border-subtle)" }}
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-6 text-center text-xs font-extrabold tabular-nums">{line.quantity}</span>
                    <button
                      type="button"
                      aria-label={`Sumar ${line.product.name}`}
                      disabled={line.quantity >= line.product.maxProducible}
                      onClick={() => updateCartQty(line.product.id, 1)}
                      className="w-7 h-7 rounded-lg border flex items-center justify-center cursor-pointer disabled:opacity-40"
                      style={{ borderColor: "var(--border-subtle)" }}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-14 text-right text-xs font-extrabold tabular-nums">
                      {formatUsd(line.product.priceCents * line.quantity)}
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
                style={{ color: "var(--brand-royal)" }}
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
                  placeholder="Nombre cliente demo"
                  className="rounded-xl border px-2.5 py-2 text-xs"
                  style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-page)" }}
                />
                <input
                  type="text"
                  value={customerIdNumber}
                  onChange={(e) => setCustomerIdNumber(e.target.value)}
                  placeholder="CI / RUC ficticio"
                  className="rounded-xl border px-2.5 py-2 text-xs tabular-nums"
                  style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-page)" }}
                />
              </div>
            )}
          </div>

          {/* Descuento */}
          <div className="space-y-1.5 pt-2 border-t" style={{ borderColor: "var(--border-subtle)" }}>
            <span className="text-xs font-bold block">Descuento</span>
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
                  type="button"
                  onClick={() => {
                    setDiscountType(t);
                    setDiscountInput(t === "none" ? "0" : t === "percent" ? "10" : "1.00");
                  }}
                  className="rounded-lg py-1.5 text-xs font-bold border cursor-pointer"
                  style={{
                    backgroundColor: discountType === t ? "var(--berry-soft)" : "transparent",
                    borderColor: discountType === t ? "var(--brand-berry)" : "var(--border-subtle)",
                    color: discountType === t ? "var(--brand-berry)" : "var(--text-main)",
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
              <span style={{ color: "var(--text-muted)" }}>Subtotal</span>
              <span className="tabular-nums font-semibold">{formatUsd(totals.subtotalCents)}</span>
            </div>
            {totals.discountCents > 0 && (
              <div className="flex justify-between" style={{ color: "var(--brand-berry)" }}>
                <span>Descuento</span>
                <span className="tabular-nums font-bold">-{formatUsd(totals.discountCents)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span style={{ color: "var(--text-muted)" }}>IVA ({(taxRateBps / 100).toFixed(0)} %)</span>
              <span className="tabular-nums font-semibold">{formatUsd(totals.taxCents)}</span>
            </div>
            <div className="flex justify-between text-lg font-extrabold pt-2 border-t" style={{ borderColor: "var(--border-subtle)" }}>
              <span>Total</span>
              <span className="tabular-nums" style={{ color: "var(--brand-royal)" }}>
                {formatUsd(totals.totalCents)}
              </span>
            </div>
          </div>

          <button
            type="button"
            disabled={cart.length === 0}
            onClick={openCheckout}
            className="w-full rounded-2xl py-3.5 text-sm font-extrabold text-white shadow-md disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-transform active:scale-99"
            style={{ backgroundColor: "var(--brand-berry)" }}
          >
            Cobrar {formatUsd(totals.totalCents)}
          </button>
        </aside>
      </div>

      {/* Modal de Pago Simulado */}
      <dialog
        ref={payDialogRef}
        aria-labelledby="pay-modal-title"
        onClick={(e) => {
          if (e.target === payDialogRef.current) payDialogRef.current?.close();
        }}
        className="m-auto w-[min(95vw,30rem)] rounded-3xl border p-0 shadow-2xl"
        style={{ borderColor: "var(--border-subtle)" }}
      >
        <form onSubmit={submitSale} className="p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h1 id="pay-modal-title" className="font-display text-xl font-bold">
              Cobro Simulado · {formatUsd(totals.totalCents)}
            </h1>
            <button
              type="button"
              onClick={() => payDialogRef.current?.close()}
              aria-label="Cerrar cobro"
              className="rounded-xl p-1.5 border cursor-pointer"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(
              [
                ["cash", "Efectivo", Banknote],
                ["card", "Tarjeta", CreditCard],
                ["transfer", "Transferencia", Landmark],
              ] as const
            ).map(([m, label, Icon]) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setPayMethod(m);
                  setPayError("");
                }}
                className="rounded-xl py-2.5 px-2 border flex flex-col items-center gap-1 text-xs font-bold cursor-pointer"
                style={{
                  backgroundColor: payMethod === m ? "var(--royal-soft)" : "transparent",
                  borderColor: payMethod === m ? "var(--brand-royal)" : "var(--border-subtle)",
                  color: payMethod === m ? "var(--brand-royal)" : "var(--text-main)",
                }}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            ))}
          </div>

          {payMethod === "cash" && (
            <div className="space-y-3 rounded-2xl p-4" style={{ backgroundColor: "var(--bg-subtle)" }}>
              <label className="block text-xs font-bold">Monto recibido ($)</label>
              <input
                type="number"
                step="0.01"
                min={(totals.totalCents / 100).toFixed(2)}
                required
                value={cashReceivedStr}
                onChange={(e) => setCashReceivedStr(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-base font-extrabold tabular-nums"
                style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
              />
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setCashReceivedStr((totals.totalCents / 100).toFixed(2))}
                  className="rounded-lg px-2.5 py-1 text-xs font-bold border cursor-pointer"
                  style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
                >
                  Exacto
                </button>
                {[5, 10, 20].map((bill) => (
                  <button
                    key={bill}
                    type="button"
                    onClick={() => setCashReceivedStr(String(bill))}
                    className="rounded-lg px-2.5 py-1 text-xs font-bold border cursor-pointer"
                    style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
                  >
                    ${bill}
                  </button>
                ))}
              </div>
              <div className="flex justify-between items-center pt-2 border-t text-sm font-extrabold" style={{ borderColor: "var(--border-subtle)" }}>
                <span>Vuelto</span>
                <span className="tabular-nums text-lg" style={{ color: "var(--brand-berry)" }}>
                  {formatUsd(cashChangeCents)}
                </span>
              </div>
            </div>
          )}

          {payMethod === "card" && (
            <div className="space-y-3 rounded-2xl p-4" style={{ backgroundColor: "var(--bg-subtle)" }}>
              <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                Simulación sin pasarela real: las tarjetas terminadas en <strong>0002</strong> o <strong>0000</strong> (o CVV <strong>000</strong>) se rechazan y quedan registradas sin facturar.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCardNumber("4532 0190 0000 4242");
                    setCardCvv("123");
                  }}
                  className="flex-1 rounded-xl py-1.5 text-[11px] font-bold border cursor-pointer"
                  style={{ backgroundColor: "#dcfce7", color: "#166534", borderColor: "#86efac" }}
                >
                  Probar Aprobada (4242)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCardNumber("4532 0190 0000 0002");
                    setCardCvv("123");
                  }}
                  className="flex-1 rounded-xl py-1.5 text-[11px] font-bold border cursor-pointer"
                  style={{ backgroundColor: "#fee2e2", color: "#991b1b", borderColor: "#fca5a5" }}
                >
                  Probar Rechazo (0002)
                </button>
              </div>
              <input
                type="text"
                required
                value={cardNumber}
                onChange={(e) => setCardNumber(e.target.value)}
                placeholder="Número tarjeta de prueba"
                className="w-full rounded-xl border px-3 py-2 text-xs font-mono"
                style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={cardHolder}
                  onChange={(e) => setCardHolder(e.target.value)}
                  placeholder="Titular demo"
                  className="col-span-2 rounded-xl border px-3 py-2 text-xs"
                  style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
                />
                <input
                  type="text"
                  value={cardCvv}
                  onChange={(e) => setCardCvv(e.target.value)}
                  placeholder="CVV"
                  maxLength={4}
                  className="rounded-xl border px-3 py-2 text-xs font-mono"
                  style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
                />
              </div>
            </div>
          )}

          {payMethod === "transfer" && (
            <div className="space-y-3 rounded-2xl p-4" style={{ backgroundColor: "var(--bg-subtle)" }}>
              <label className="block text-xs font-bold">Número de referencia de transferencia</label>
              <input
                type="text"
                required
                value={transferRef}
                onChange={(e) => setTransferRef(e.target.value)}
                placeholder="Ej. TRF-884210"
                className="w-full rounded-xl border px-3 py-2 text-sm font-mono"
                style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
              />
              <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                Se guarda el comprobante y referencia en Turso.
              </p>
            </div>
          )}

          {payError && (
            <div
              role="alert"
              className="rounded-xl p-3 text-xs font-semibold bg-red-50 text-red-700 border border-red-200 flex items-start gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{payError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-2xl py-3.5 text-sm font-extrabold text-white shadow cursor-pointer inline-flex items-center justify-center gap-2"
            style={{ backgroundColor: "var(--brand-royal)" }}
          >
            <CheckCircle2 className="w-4 h-4" />
            {submitting ? "Procesando en Turso..." : "Confirmar Pago y Facturar"}
          </button>
        </form>
      </dialog>

      <InvoiceModal invoice={completedInvoice} onClose={() => setCompletedInvoice(null)} />
    </AppShell>
  );
}
