"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Clock,
  IceCreamCone,
  MapPin,
  Phone,
  Sparkles,
  Store,
  Tag,
  CheckCircle2,
} from "lucide-react";
import { RosineldaLogo } from "./RosineldaLogo";
import { ThemeToggle } from "./ThemeToggle";
import { formatUsd } from "@/lib/money";
import { CATEGORIES } from "@/db/schema";
import type { ProductDto } from "@/lib/catalog";
import blobUrls from "@/db/blob-urls.json";

const HERO_IMAGE_URL =
  (blobUrls as Record<string, string>)["hero_rosinelda.webp"] ||
  "/images/products/hero_rosinelda.webp";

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
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  // Constructor de helado paso a paso (Anexo opcional: breve y directo)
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

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: "var(--bg-page)" }}>
      {/* Barra superior pública */}
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-md"
        style={{
          backgroundColor: "color-mix(in srgb, var(--bg-surface) 88%, transparent)",
          borderColor: "var(--border-subtle)",
        }}
      >
        <div className="mx-auto max-w-6xl px-4 py-3 flex items-center justify-between gap-3">
          <Link href="/" className="shrink-0">
            <RosineldaLogo size="sm" />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold" aria-label="Navegación pública">
            <a href="#promociones" className="hover:opacity-80">Promociones</a>
            <a href="#catalogo" className="hover:opacity-80">Catálogo</a>
            <a href="#arma-tu-helado" className="hover:opacity-80">Arma tu Helado</a>
            <a href="#contacto" className="hover:opacity-80">Ibarra</a>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-sm transition-transform active:scale-95"
              style={{ backgroundColor: "var(--brand-royal)" }}
            >
              <Store className="w-4 h-4" />
              <span>Sistema POS</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Editorial con Parallax Sutil (Vibe Pack) */}
      <section
        className="relative overflow-hidden border-b"
        style={{ borderColor: "var(--border-subtle)" }}
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const nx = (e.clientX - rect.left) / rect.width - 0.5;
          const ny = (e.clientY - rect.top) / rect.height - 0.5;
          setParallax({ x: nx * 14, y: ny * 10 });
        }}
        onMouseLeave={() => setParallax({ x: 0, y: 0 })}
      >
        <div className="mx-auto max-w-6xl px-4 py-10 md:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-5">
            <div
              className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold"
              style={{ backgroundColor: "var(--mango-soft)", color: "var(--brand-cacao-ink)" }}
            >
              <Sparkles className="w-3.5 h-3.5" style={{ color: "var(--brand-berry-ink)" }} />
              <span>Ibarra, Ecuador · Desde 1988 · 100 % Natural</span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight leading-[1.08]">
              El placer de saborear fruta fresca y helado artesanal.
            </h1>

            <p className="text-base sm:text-lg max-w-xl" style={{ color: "var(--text-muted)" }}>
              Copas, conos crocantes, frutería y café recién pasado hechos cada día con ingredientes naturales.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#catalogo"
                className="rounded-full px-6 py-3 text-sm font-bold text-white shadow-md transition-transform active:scale-95"
                style={{ backgroundColor: "var(--brand-berry)" }}
              >
                Ver Menú y Precios
              </a>
              <a
                href="#arma-tu-helado"
                className="rounded-full px-6 py-3 text-sm font-bold border transition-colors"
                style={{
                  borderColor: "var(--brand-royal-ink)",
                  color: "var(--brand-royal-ink)",
                  backgroundColor: "var(--bg-surface)",
                }}
              >
                Arma tu Helado
              </a>
            </div>
          </div>

          <div className="lg:col-span-6 relative">
            <div
              className="rounded-3xl overflow-hidden border shadow-xl transition-transform duration-200 ease-out aspect-[16/10]"
              style={{
                borderColor: "var(--border-subtle)",
                transform: `translate3d(${parallax.x}px, ${parallax.y}px, 0)`,
              }}
            >
              <img
                src={HERO_IMAGE_URL}
                alt="Mesa servida en Heladería La Rosinelda con ensalada de frutas, waffle y affogato"
                className="w-full h-full object-cover"
              />
            </div>

            {iceCreamOfTheDay && (
              <div
                className="mt-4 sm:mt-0 sm:absolute sm:-bottom-4 sm:left-4 rounded-2xl p-3 border shadow-lg flex items-center gap-3 max-w-xs"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                <img
                  src={iceCreamOfTheDay.imageUrl}
                  alt={iceCreamOfTheDay.name}
                  className="w-12 h-12 rounded-xl object-cover shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-[11px] font-bold" style={{ color: "var(--brand-berry-ink)" }}>
                    Favorito de hoy
                  </p>
                  <p className="text-sm font-bold truncate">{iceCreamOfTheDay.name}</p>
                  <p className="text-xs font-extrabold tabular-nums" style={{ color: "var(--brand-royal-ink)" }}>
                    {formatUsd(iceCreamOfTheDay.priceCents)}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Promociones Activas desde Turso */}
      {promotions.length > 0 && (
        <section id="promociones" className="mx-auto max-w-6xl w-full px-4 py-10">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold">Promociones Vigentes</h2>
              <p className="text-sm" style={{ color: "var(--text-muted)" }}>
                Actualizadas en directo desde administración.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {promotions.map((promo) => (
              <article
                key={promo.id}
                className="rounded-2xl border overflow-hidden flex flex-col"
                style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
              >
                <div className="relative h-40 overflow-hidden">
                  <img
                    src={promo.imageUrl}
                    alt={promo.title}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                  <span
                    className="absolute top-3 left-3 rounded-full px-3 py-1 text-[11px] font-extrabold text-white shadow"
                    style={{ backgroundColor: "var(--brand-berry)" }}
                  >
                    {promo.badge} {promo.discountPercent > 0 ? `· ${promo.discountPercent}% OFF` : ""}
                  </span>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-base">{promo.title}</h3>
                    <p className="text-xs mt-1 leading-relaxed" style={{ color: "var(--text-muted)" }}>
                      {promo.subtitle}
                    </p>
                  </div>
                  {promo.productPriceCents !== null && (
                    <div className="pt-2 flex items-center justify-between text-xs font-bold border-t" style={{ borderColor: "var(--border-subtle)" }}>
                      <span className="inline-flex items-center gap-1" style={{ color: "var(--brand-royal-ink)" }}>
                        <Tag className="w-3.5 h-3.5" />
                        {promo.productName}
                      </span>
                      <span className="tabular-nums">{formatUsd(promo.productPriceCents)}</span>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Catálogo Completo desde Turso */}
      <section id="catalogo" className="mx-auto max-w-6xl w-full px-4 py-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold">Nuestra Carta</h2>
            <p className="text-sm" style={{ color: "var(--text-muted)" }}>
              Precios transparentes · Disponibilidad verificada en tienda.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filtrar categorías">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className="rounded-full px-3.5 py-1.5 text-xs font-bold border cursor-pointer transition-colors"
              style={{
                backgroundColor: selectedCategory === "all" ? "var(--brand-royal)" : "var(--bg-surface)",
                color: selectedCategory === "all" ? "#fff" : "var(--text-main)",
                borderColor: selectedCategory === "all" ? "var(--brand-royal)" : "var(--border-subtle)",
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
                  backgroundColor: selectedCategory === cat.id ? "var(--brand-royal)" : "var(--bg-surface)",
                  color: selectedCategory === cat.id ? "#fff" : "var(--text-main)",
                  borderColor: selectedCategory === cat.id ? "var(--brand-royal)" : "var(--border-subtle)",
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
                  <div className="relative aspect-[16/10] overflow-hidden bg-black/5">
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                    <span
                      className="absolute top-2.5 right-2.5 rounded-full px-2.5 py-1 text-[11px] font-bold shadow-xs"
                      style={{
                        backgroundColor: outOfStock ? "#fee2e2" : "var(--bg-surface)",
                        color: outOfStock ? "#b91c1c" : "var(--text-main)",
                      }}
                    >
                      {outOfStock ? "Agotado hoy" : "Disponible"}
                    </span>
                  </div>
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold text-base leading-snug">{product.name}</h3>
                      <span
                        className="text-lg font-extrabold tabular-nums shrink-0"
                        style={{ color: "var(--brand-berry)" }}
                      >
                        {formatUsd(product.priceCents)}
                      </span>
                    </div>
                    <p className="text-xs mt-1.5 line-clamp-2" style={{ color: "var(--text-muted)" }}>
                      {product.description}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Constructor de Helado Paso a Paso (Anexo opcional: sencillo y claro) */}
      <section id="arma-tu-helado" className="mx-auto max-w-6xl w-full px-4 py-10">
        <div
          className="rounded-3xl border p-5 sm:p-8"
          style={{ backgroundColor: "var(--bg-subtle)", borderColor: "var(--border-subtle)" }}
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold flex items-center gap-2">
                <IceCreamCone className="w-6 h-6" style={{ color: "var(--brand-berry)" }} />
                <span>Arma tu Helado Paso a Paso</span>
              </h2>
              <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
                Calcula tu combinación al instante con precios reales de caja.
              </p>
            </div>
            <div
              className="rounded-2xl px-5 py-3 border flex items-center gap-3 self-start md:self-auto"
              style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
            >
              <span className="text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                Total estimado
              </span>
              <span className="text-2xl font-extrabold tabular-nums" style={{ color: "var(--brand-berry)" }}>
                {formatUsd(builderTotalCents)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Paso 1 */}
            <div className="rounded-2xl border p-4 space-y-2.5" style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}>
              <h3 className="text-sm font-extrabold" style={{ color: "var(--brand-royal)" }}>
                1. Elige tu base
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
                      borderColor: selected ? "var(--brand-royal)" : "var(--border-subtle)",
                    }}
                  >
                    <span className="flex items-center gap-1.5">
                      {selected && <CheckCircle2 className="w-3.5 h-3.5" style={{ color: "var(--brand-royal)" }} />}
                      {b.name}
                    </span>
                    <span className="tabular-nums font-bold">{formatUsd(b.priceCents)}</span>
                  </button>
                );
              })}
            </div>

            {/* Paso 2 */}
            <div className="rounded-2xl border p-4 space-y-2.5" style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}>
              <h3 className="text-sm font-extrabold" style={{ color: "var(--brand-berry)" }}>
                2. Suma sabores (hasta 3)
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
                      borderColor: selected ? "var(--brand-berry)" : "var(--border-subtle)",
                    }}
                  >
                    <span className="flex items-center gap-1.5">
                      {selected && <CheckCircle2 className="w-3.5 h-3.5" style={{ color: "var(--brand-berry)" }} />}
                      {f.name}
                    </span>
                    <span className="tabular-nums font-bold">+{formatUsd(f.priceCents)}</span>
                  </button>
                );
              })}
            </div>

            {/* Paso 3 */}
            <div className="rounded-2xl border p-4 space-y-2.5" style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}>
              <h3 className="text-sm font-extrabold" style={{ color: "var(--brand-cacao-ink)" }}>
                3. Toppings artesanales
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
                      borderColor: selected ? "var(--brand-mango)" : "var(--border-subtle)",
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

      {/* Contacto y Footer en Ibarra */}
      <footer
        id="contacto"
        className="mt-auto border-t"
        style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
      >
        <div className="mx-auto max-w-6xl px-4 py-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-3">
            <RosineldaLogo size="md" />
            <p className="text-xs leading-relaxed" style={{ color: "var(--text-muted)" }}>
              Tradición ibarreña desde 1988. Productos 100 % naturales elaborados artesanalmente con fruta fresca.
            </p>
          </div>

          <div className="space-y-2 text-xs">
            <h3 className="font-bold text-sm mb-2">Visítanos en Ibarra</h3>
            <p className="flex items-center gap-2">
              <MapPin className="w-4 h-4 shrink-0" style={{ color: "var(--brand-berry)" }} />
              <span>{store.address}</span>
            </p>
            <p className="flex items-center gap-2">
              <Clock className="w-4 h-4 shrink-0" style={{ color: "var(--brand-royal)" }} />
              <span>{store.hours}</span>
            </p>
            <p className="flex items-center gap-2">
              <Phone className="w-4 h-4 shrink-0" style={{ color: "var(--brand-berry)" }} />
              <span>{store.phone}</span>
            </p>
          </div>

          <div className="space-y-3 flex flex-col items-start md:items-end justify-between">
            <div className="flex items-center gap-2 text-[11px] font-bold">
              <span className="inline-block w-3.5 h-3.5 rounded-full" style={{ backgroundColor: "#E81F76" }} title="#E81F76" />
              <span className="inline-block w-3.5 h-3.5 rounded-full" style={{ backgroundColor: "#2B5597" }} title="#2B5597" />
              <span className="inline-block w-3.5 h-3.5 rounded-full" style={{ backgroundColor: "#F5CE3E" }} title="#F5CE3E" />
              <span style={{ color: "var(--text-muted)" }}>Paleta Oficial Rosinelda</span>
            </div>

            <Link
              href="/login"
              className="rounded-xl px-4 py-2 text-xs font-bold border"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              Acceso Personal · Caja y Administración
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
