"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  IceCreamCone,
  MapPin,
  MessageCircle,
  Phone,
  Store,
  Tag,
} from "lucide-react";
import { RosineldaLogo } from "./RosineldaLogo";
import { ThemeToggle } from "./ThemeToggle";
import { RosiMascot } from "./RosiMascot";
import { SupportAssistant } from "./SupportAssistant";
import { formatUsd } from "@/lib/money";
import { CATEGORIES } from "@/db/schema";
import type { ProductDto } from "@/lib/catalog";
import blobUrls from "@/db/blob-urls.json";

const HERO_IMAGE_URL =
  (blobUrls as Record<string, string>)["hero_rosinelda.webp"] ||
  "/images/products/hero_rosinelda.webp";

const OFFICIAL_PALETTE = [
  { name: "Marrón principal", hex: "#61340E" },
  { name: "Marrón claro", hex: "#875C38" },
  { name: "Beige", hex: "#D9C090" },
  { name: "Rojo", hex: "#BB1F34" },
  { name: "Amarillo", hex: "#FBD356" },
  { name: "Celeste", hex: "#7DCBE3" },
  { name: "Blanco crema", hex: "#FFFFFF" },
];

interface PublicPromotion {
  id: number;
  title: string;
  subtitle: string;
  badge: string;
  discountPercent: number;
  productId: number | null;
  productName: string | null;
  productPriceCents: number | null;
  imageUrl: string;
}

interface PublicStoreInfo {
  name: string;
  tagline: string;
  address: string;
  phone: string;
  hours: string;
  ivaRateBps: number;
}

interface PublicStorefrontProps {
  store: PublicStoreInfo;
  products: ProductDto[];
  promotions: PublicPromotion[];
  iceCreamOfTheDay: {
    id: number;
    name: string;
    imageUrl: string;
    priceCents: number;
    unitsSold: number;
  } | null;
}

export function PublicStorefront({
  store,
  products,
  promotions,
  iceCreamOfTheDay,
}: PublicStorefrontProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [assistantOpen, setAssistantOpen] = useState(false);

  const bases = useMemo(
    () => products.filter((p) => p.category === "conos" || p.category === "copas").slice(0, 4),
    [products]
  );
  const flavors = useMemo(
    () => products.filter((p) => p.category === "sabores"),
    [products]
  );
  const toppings = useMemo(
    () => products.filter((p) => p.category === "toppings"),
    [products]
  );

  const [builderBaseId, setBuilderBaseId] = useState<number>(() => bases[0]?.id ?? 0);
  const [builderFlavorIds, setBuilderFlavorIds] = useState<number[]>(() =>
    flavors[0] ? [flavors[0].id] : []
  );
  const [builderToppingIds, setBuilderToppingIds] = useState<number[]>([]);

  const builderTotalCents = useMemo(() => {
    const base = bases.find((b) => b.id === builderBaseId);
    const flvSum = builderFlavorIds.reduce(
      (sum, id) => sum + (flavors.find((f) => f.id === id)?.priceCents ?? 0),
      0
    );
    const topSum = builderToppingIds.reduce(
      (sum, id) => sum + (toppings.find((t) => t.id === id)?.priceCents ?? 0),
      0
    );
    return (base?.priceCents ?? 0) + flvSum + topSum;
  }, [bases, flavors, toppings, builderBaseId, builderFlavorIds, builderToppingIds]);

  const toggleFlavor = (id: number) => {
    setBuilderFlavorIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 3 ? [...prev, id] : prev
    );
  };

  const toggleTopping = (id: number) => {
    setBuilderToppingIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const visibleProducts = useMemo(() => {
    if (selectedCategory === "all") return products;
    return products.filter((p) => p.category === selectedCategory);
  }, [products, selectedCategory]);

  const mapsQuery = encodeURIComponent(
    "Heladería La Rosinelda, Bartolomé García 3-45 y Av. Teodoro Gómez de la Torre, Ibarra, Ecuador"
  );

  return (
    <div className="min-h-screen flex flex-col page-enter" style={{ backgroundColor: "var(--bg-page)" }}>
      {/* Franja superior cálida en Marrón principal */}
      <div
        className="text-[11px] font-semibold py-1.5 px-4 text-center text-white"
        style={{ backgroundColor: "var(--brand-brown)" }}
      >
        Ibarra, Ecuador · {store.hours} · Calle Bartolomé García 3-45 y Av. Teodoro Gómez de la Torre
      </div>

      {/* Encabezado limpio con logo oficial */}
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-md"
        style={{
          backgroundColor: "color-mix(in srgb, var(--bg-surface) 92%, transparent)",
          borderColor: "var(--border-subtle)",
        }}
      >
        <div className="mx-auto max-w-6xl px-4 py-2.5 flex items-center justify-between gap-3">
          <Link href="/" className="shrink-0" aria-label="Inicio La Rosinelda">
            <RosineldaLogo size="sm" />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold" aria-label="Navegación pública">
            <a href="#promociones" className="hover:underline">Promociones</a>
            <a href="#catalogo" className="hover:underline">Carta</a>
            <a href="#arma-tu-helado" className="hover:underline">Arma tu helado</a>
            <a href="#historia" className="hover:underline">Nuestra historia</a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAssistantOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold border cursor-pointer transition-colors"
              style={{
                borderColor: "var(--border-subtle)",
                backgroundColor: "var(--bg-subtle)",
                color: "var(--text-main)",
              }}
            >
              <MessageCircle className="w-3.5 h-3.5" style={{ color: "var(--brand-red)" }} />
              <span>Ayuda</span>
            </button>
            <ThemeToggle />
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-xs transition-transform active:scale-95"
              style={{ backgroundColor: "var(--brand-red)" }}
            >
              <Store className="w-4 h-4" />
              <span>Sistema POS</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero artesanal limpio sin superposiciones artificiales */}
        <section className="border-b" style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-subtle)" }}>
          <div className="mx-auto max-w-6xl px-4 py-10 md:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-5">
              <p className="text-sm font-bold" style={{ color: "var(--brand-berry-ink)" }}>
                Heladería, frutería y cafetería en Ibarra desde 1988
              </p>

              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight leading-[1.06]">
                Helados artesanales y fruta fresca hechos cada día
              </h1>

              <p className="text-base leading-relaxed max-w-xl" style={{ color: "var(--text-muted)" }}>
                Copas tradicionales, conos crocantes, sabores de paila y de crema, ensaladas de frutas y café pasado preparados con ingredientes naturales de Imbabura.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="#catalogo"
                  className="rounded-full px-6 py-3 text-sm font-bold text-white shadow-sm transition-transform active:scale-95"
                  style={{ backgroundColor: "var(--brand-red)" }}
                >
                  Ver carta y precios
                </a>
                <a
                  href="#arma-tu-helado"
                  className="rounded-full px-6 py-3 text-sm font-bold border transition-colors"
                  style={{
                    borderColor: "var(--brand-brown)",
                    color: "var(--brand-royal-ink)",
                    backgroundColor: "var(--bg-surface)",
                  }}
                >
                  Armar mi helado
                </a>
              </div>

              {iceCreamOfTheDay && (
                <div
                  className="inline-flex items-center gap-3 rounded-2xl border p-2.5 pr-4"
                  style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
                >
                  <img
                    src={iceCreamOfTheDay.imageUrl}
                    alt={iceCreamOfTheDay.name}
                    className="w-12 h-12 rounded-xl object-cover shrink-0"
                  />
                  <div>
                    <p className="text-[11px] font-bold" style={{ color: "var(--brand-berry-ink)" }}>
                      Más pedido hoy en local
                    </p>
                    <p className="text-sm font-bold">
                      {iceCreamOfTheDay.name}{" "}
                      <span className="tabular-nums" style={{ color: "var(--brand-royal-ink)" }}>
                        {formatUsd(iceCreamOfTheDay.priceCents)}
                      </span>
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-6">
              <div
                className="rounded-2xl overflow-hidden border shadow-md aspect-[16/10]"
                style={{ borderColor: "var(--brand-beige)" }}
              >
                <img
                  src={HERO_IMAGE_URL}
                  alt="Mesa de La Rosinelda en Ibarra con ensalada de frutas, waffle con helado y affogato"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Promociones Activas desde Turso */}
        {promotions.length > 0 && (
          <section id="promociones" className="mx-auto max-w-6xl w-full px-4 py-10">
            <div className="mb-5">
              <h2 className="font-display text-2xl sm:text-3xl font-bold">Promociones vigentes</h2>
              <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
                Disponibles hoy en nuestro local de Ibarra y actualizadas desde administración.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {promotions.map((promo) => (
                <article
                  key={promo.id}
                  className="rounded-2xl border overflow-hidden flex flex-col"
                  style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
                >
                  <div className="relative h-44 overflow-hidden">
                    <img
                      src={promo.imageUrl}
                      alt={promo.title}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                    <span
                      className="absolute top-3 left-3 rounded-full px-3 py-1 text-[11px] font-bold shadow-xs"
                      style={{ backgroundColor: "var(--brand-yellow)", color: "#61340E" }}
                    >
                      {promo.badge} {promo.discountPercent > 0 ? `(${promo.discountPercent}% menos)` : ""}
                    </span>
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                    <div>
                      <h3 className="font-display text-lg font-bold">{promo.title}</h3>
                      <p className="text-xs mt-1 leading-relaxed" style={{ color: "var(--text-muted)" }}>
                        {promo.subtitle}
                      </p>
                    </div>
                    {promo.productPriceCents !== null && (
                      <div
                        className="pt-2.5 flex items-center justify-between text-xs font-bold border-t"
                        style={{ borderColor: "var(--border-subtle)" }}
                      >
                        <span className="inline-flex items-center gap-1" style={{ color: "var(--brand-royal-ink)" }}>
                          <Tag className="w-3.5 h-3.5" />
                          {promo.productName}
                        </span>
                        <span className="tabular-nums text-sm" style={{ color: "var(--brand-berry-ink)" }}>
                          {formatUsd(promo.productPriceCents)}
                        </span>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Carta Completa desde Turso */}
        <section id="catalogo" className="mx-auto max-w-6xl w-full px-4 py-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold">Nuestra carta</h2>
              <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
                Precios reales y stock verificado por receta en cocina.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filtrar categorías">
              <button
                type="button"
                onClick={() => setSelectedCategory("all")}
                className="rounded-full px-3.5 py-1.5 text-xs font-bold border cursor-pointer transition-colors"
                style={{
                  backgroundColor: selectedCategory === "all" ? "var(--brand-brown)" : "var(--bg-surface)",
                  color: selectedCategory === "all" ? "#ffffff" : "var(--text-main)",
                  borderColor: selectedCategory === "all" ? "var(--brand-brown)" : "var(--border-subtle)",
                }}
              >
                Todos ({products.length})
              </button>
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className="rounded-full px-3.5 py-1.5 text-xs font-bold border cursor-pointer transition-colors"
                  style={{
                    backgroundColor: selectedCategory === cat.id ? "var(--brand-brown)" : "var(--bg-surface)",
                    color: selectedCategory === cat.id ? "#ffffff" : "var(--text-main)",
                    borderColor: selectedCategory === cat.id ? "var(--brand-brown)" : "var(--border-subtle)",
                  }}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {visibleProducts.map((product) => {
              const outOfStock = product.maxProducible <= 0;
              return (
                <article
                  key={product.id}
                  className="rounded-2xl border overflow-hidden flex flex-col justify-between transition-shadow hover:shadow-md"
                  style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
                >
                  <div>
                    <div className="relative aspect-[16/10] overflow-hidden" style={{ backgroundColor: "var(--bg-subtle)" }}>
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                      <span
                        className="absolute top-2.5 right-2.5 rounded-full px-2.5 py-1 text-[11px] font-bold border"
                        style={{
                          backgroundColor: outOfStock ? "var(--berry-soft)" : "var(--sky-soft)",
                          color: outOfStock ? "var(--brand-berry-ink)" : "var(--brand-sky-ink)",
                          borderColor: "var(--border-subtle)",
                        }}
                      >
                        {outOfStock ? "Agotado hoy" : "Disponible"}
                      </span>
                    </div>
                    <div className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display text-base font-bold leading-snug">{product.name}</h3>
                        <span
                          className="text-lg font-bold tabular-nums shrink-0"
                          style={{ color: "var(--brand-berry-ink)" }}
                        >
                          {formatUsd(product.priceCents)}
                        </span>
                      </div>
                      <p className="text-xs mt-1.5 line-clamp-2 leading-relaxed" style={{ color: "var(--text-muted)" }}>
                        {product.description}
                      </p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Arma tu Helado */}
        <section id="arma-tu-helado" className="mx-auto max-w-6xl w-full px-4 py-8">
          <div
            className="rounded-3xl border p-5 sm:p-8"
            style={{ backgroundColor: "var(--bg-subtle)", borderColor: "var(--brand-beige)" }}
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold flex items-center gap-2">
                  <IceCreamCone className="w-6 h-6" style={{ color: "var(--brand-red)" }} />
                  <span>Arma tu helado a tu gusto</span>
                </h2>
                <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
                  Combina base, sabores y toppings con el precio exacto de mostrador.
                </p>
              </div>
              <div
                className="rounded-2xl px-5 py-3 border flex items-center gap-3 self-start md:self-auto"
                style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--brand-beige)" }}
              >
                <span className="text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                  Total estimado
                </span>
                <span className="text-2xl font-bold tabular-nums" style={{ color: "var(--brand-berry-ink)" }}>
                  {formatUsd(builderTotalCents)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="rounded-2xl border p-4 space-y-2.5" style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}>
                <h3 className="font-display text-sm font-bold" style={{ color: "var(--brand-royal-ink)" }}>
                  Elige tu base
                </h3>
                {bases.map((b) => {
                  const selected = b.id === builderBaseId;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setBuilderBaseId(b.id)}
                      className="w-full flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold border cursor-pointer"
                      style={{
                        backgroundColor: selected ? "var(--royal-soft)" : "transparent",
                        borderColor: selected ? "var(--brand-brown)" : "var(--border-subtle)",
                      }}
                    >
                      <span className="flex items-center gap-1.5">
                        {selected && <CheckCircle2 className="w-3.5 h-3.5" style={{ color: "var(--brand-royal-ink)" }} />}
                        {b.name}
                      </span>
                      <span className="tabular-nums font-bold">{formatUsd(b.priceCents)}</span>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-2xl border p-4 space-y-2.5" style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}>
                <h3 className="font-display text-sm font-bold" style={{ color: "var(--brand-berry-ink)" }}>
                  Suma hasta 3 sabores
                </h3>
                {flavors.map((f) => {
                  const selected = builderFlavorIds.includes(f.id);
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => toggleFlavor(f.id)}
                      className="w-full flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold border cursor-pointer"
                      style={{
                        backgroundColor: selected ? "var(--berry-soft)" : "transparent",
                        borderColor: selected ? "var(--brand-red)" : "var(--border-subtle)",
                      }}
                    >
                      <span className="flex items-center gap-1.5">
                        {selected && <CheckCircle2 className="w-3.5 h-3.5" style={{ color: "var(--brand-berry-ink)" }} />}
                        {f.name}
                      </span>
                      <span className="tabular-nums font-bold">+{formatUsd(f.priceCents)}</span>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-2xl border p-4 space-y-2.5" style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}>
                <h3 className="font-display text-sm font-bold" style={{ color: "var(--brand-sky-ink)" }}>
                  Toppings de la casa
                </h3>
                {toppings.map((t) => {
                  const selected = builderToppingIds.includes(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => toggleTopping(t.id)}
                      className="w-full flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold border cursor-pointer"
                      style={{
                        backgroundColor: selected ? "var(--mango-soft)" : "transparent",
                        borderColor: selected ? "var(--brand-yellow)" : "var(--border-subtle)",
                      }}
                    >
                      <span className="flex items-center gap-1.5">
                        {selected && <CheckCircle2 className="w-3.5 h-3.5" style={{ color: "var(--brand-cacao-ink)" }} />}
                        {t.name}
                      </span>
                      <span className="tabular-nums font-bold">+{formatUsd(t.priceCents)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Historia auténtica en Ibarra (SEO local + confianza) */}
        <section id="historia" className="mx-auto max-w-6xl w-full px-4 py-8">
          <div
            className="rounded-3xl border p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <div className="md:col-span-7 space-y-3">
              <h2 className="font-display text-2xl sm:text-3xl font-bold">
                Tradición heladera de Ibarra desde 1988
              </h2>
              <p className="text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
                Nacimos en el corazón de la Ciudad Blanca recogiendo la herencia imbabureña de los helados artesanales de fruta natural. Hoy atendemos cada día con copas clásicas, ensaladas de frutas frescas, postres caseros y café recién pasado.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-white"
                  style={{ backgroundColor: "var(--brand-brown)" }}
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Cómo llegar en Google Maps</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <button
                  type="button"
                  onClick={() => setAssistantOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold border cursor-pointer"
                  style={{ borderColor: "var(--brand-red)", color: "var(--brand-berry-ink)" }}
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Preguntar o escribir correo</span>
                </button>
              </div>
            </div>

            <div
              className="md:col-span-5 rounded-2xl p-5 space-y-2.5 border text-xs"
              style={{ backgroundColor: "var(--sky-soft)", borderColor: "var(--border-subtle)" }}
            >
              <h3 className="font-display text-sm font-bold" style={{ color: "var(--brand-sky-ink)" }}>
                Horario y dirección en Ibarra
              </h3>
              <p className="flex items-start gap-2">
                <MapPin className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "var(--brand-red)" }} />
                <span>{store.address}</span>
              </p>
              <p className="flex items-center gap-2">
                <Clock className="w-4 h-4 shrink-0" style={{ color: "var(--brand-royal-ink)" }} />
                <span>{store.hours}</span>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="w-4 h-4 shrink-0" style={{ color: "var(--brand-red)" }} />
                <span>{store.phone}</span>
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Footer con espacio inferior (pb-24) para que la mascota Rosi nunca tape texto ni botones */}
      <footer
        id="contacto"
        className="mt-auto border-t pb-24"
        style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
      >
        <div className="mx-auto max-w-6xl px-4 py-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-3">
            <RosineldaLogo size="md" />
            <p className="text-xs leading-relaxed" style={{ color: "var(--text-muted)" }}>
              Heladería, frutería y cafetería tradicional en Ibarra desde 1988.
            </p>
          </div>

          <div className="space-y-2 text-xs">
            <h3 className="font-display font-bold text-sm mb-2">Visítanos en Ibarra</h3>
            <p>{store.address}</p>
            <p style={{ color: "var(--text-muted)" }}>{store.hours}</p>
            <p style={{ color: "var(--text-muted)" }}>{store.phone}</p>
          </div>

          <div className="space-y-3 flex flex-col items-start md:items-end justify-between">
            <div className="flex items-center gap-1.5 text-[11px] font-bold">
              {OFFICIAL_PALETTE.map((swatch) => (
                <span
                  key={swatch.hex}
                  className="inline-block w-3.5 h-3.5 rounded-full border"
                  style={{ backgroundColor: swatch.hex, borderColor: "var(--brand-beige)" }}
                  title={`${swatch.name} (${swatch.hex})`}
                />
              ))}
              <span className="ml-1" style={{ color: "var(--text-muted)" }}>
                Paleta Oficial (7 colores)
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setAssistantOpen(true)}
                className="rounded-xl px-3.5 py-2 text-xs font-bold border cursor-pointer"
                style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-subtle)" }}
              >
                Atención al Cliente
              </button>
              <Link
                href="/login"
                className="rounded-xl px-4 py-2 text-xs font-bold border"
                style={{ borderColor: "var(--border-subtle)" }}
              >
                Acceso Personal
              </Link>
            </div>
          </div>
        </div>
      </footer>

      {/* Mascota interactiva Rosi en la base y modal de atención IA + correo */}
      <RosiMascot onOpenAssistant={() => setAssistantOpen(true)} />
      <SupportAssistant open={assistantOpen} onClose={() => setAssistantOpen(false)} />
    </div>
  );
}
