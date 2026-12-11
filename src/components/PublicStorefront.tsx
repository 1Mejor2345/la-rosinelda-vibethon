"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  Home,
  IceCreamCone,
  MapPin,
  Phone,
  Sparkles,
  Store,
  Tag,
  UtensilsCrossed,
} from "lucide-react";
import { RosineldaLogo } from "./RosineldaLogo";
import { ThemeToggle } from "./ThemeToggle";
import { RosiMascot } from "./RosiMascot";
import { SupportAssistant } from "./SupportAssistant";
import { ScrollReveal } from "./ScrollReveal";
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
}: PublicStorefrontProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [mobileSection, setMobileSection] = useState<string>("inicio");

  const bases = useMemo(
    () => products.filter((p) => p.category === "conos" || p.category === "copas").slice(0, 4),
    [products]
  );
  const flavors = useMemo(() => products.filter((p) => p.category === "sabores"), [products]);
  const toppings = useMemo(() => products.filter((p) => p.category === "toppings"), [products]);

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

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    "Heladería La Rosinelda, Bartolomé García 3-45 y Av. Teodoro Gómez de la Torre, Ibarra, Ecuador"
  )}`;

  return (
    <div id="inicio" className="min-h-screen flex flex-col" style={{ backgroundColor: "var(--bg-page)" }}>
      {/* Navegación Desktop arriba (sticky) · Minimalista en Móvil */}
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-md"
        style={{
          backgroundColor: "color-mix(in srgb, var(--bg-surface) 94%, transparent)",
          borderColor: "var(--border-subtle)",
        }}
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <Link href="/" className="shrink-0" aria-label="Inicio La Rosinelda">
            <RosineldaLogo size="sm" showSubtitle={false} />
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-[15px] font-semibold" aria-label="Menú principal">
            <a href="#promociones" className="hover:opacity-75 transition-opacity">Promos</a>
            <a href="#catalogo" className="hover:opacity-75 transition-opacity">Carta</a>
            <a href="#arma-tu-helado" className="hover:opacity-75 transition-opacity">Armar</a>
            <a href="#nosotros" className="hover:opacity-75 transition-opacity">Nosotros</a>
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold border transition-colors"
              style={{
                borderColor: "var(--border-subtle)",
                backgroundColor: "var(--bg-surface)",
                color: "var(--text-main)",
              }}
            >
              <Store className="w-4 h-4" />
              <span>Ingresar</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 page-enter">
        {/* Hero Aireado y Directo */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6 py-12 md:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <p className="text-sm font-bold" style={{ color: "var(--text-muted)" }}>
              Ibarra, Ecuador · Desde 1988
            </p>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[52px] font-bold tracking-tight leading-[1.08]">
              Helados artesanales y fruta fresca
            </h1>

            <p className="text-base sm:text-lg leading-relaxed max-w-md" style={{ color: "var(--text-muted)" }}>
              Copas tradicionales, conos crocantes y café recién pasado hechos cada día.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a
                href="#catalogo"
                className="rounded-full px-7 py-3.5 text-base font-bold text-white shadow-sm transition-transform active:scale-95"
                style={{ backgroundColor: "#BB1F34" }}
              >
                Ver la carta
              </a>
              <a
                href="#arma-tu-helado"
                className="text-base font-bold underline underline-offset-4 hover:opacity-80"
                style={{ color: "var(--text-main)" }}
              >
                Arma tu helado
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div
              className="rounded-3xl overflow-hidden border aspect-[16/10]"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              <img
                src={HERO_IMAGE_URL}
                alt="Ensalada de frutas, waffle con helado y café en La Rosinelda"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </section>

        {/* Promociones con Reveal */}
        {promotions.length > 0 && (
          <ScrollReveal>
            <section id="promociones" className="mx-auto max-w-6xl px-4 sm:px-6 py-12 border-t" style={{ borderColor: "var(--border-subtle)" }}>
              <div className="mb-8">
                <h2 className="font-display text-3xl font-bold">Promociones</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {promotions.map((promo) => (
                  <article
                    key={promo.id}
                    className="rounded-2xl border overflow-hidden flex flex-col"
                    style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
                  >
                    <div className="relative h-48 overflow-hidden">
                      <img
                        src={promo.imageUrl}
                        alt={promo.title}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                      <span
                        className="absolute top-3 left-3 rounded-full px-3 py-1 text-xs font-bold"
                        style={{ backgroundColor: "#FBD356", color: "#61340E" }}
                      >
                        {promo.discountPercent > 0 ? `${promo.discountPercent}% OFF` : promo.badge}
                      </span>
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                      <div>
                        <h3 className="font-display text-lg font-bold">{promo.title}</h3>
                        <p className="text-sm mt-1.5 leading-relaxed" style={{ color: "var(--text-muted)" }}>
                          {promo.subtitle}
                        </p>
                      </div>
                      {promo.productPriceCents !== null && (
                        <p className="text-base font-bold tabular-nums pt-2 border-t" style={{ borderColor: "var(--border-subtle)" }}>
                          {promo.productName} · {formatUsd(promo.productPriceCents)}
                        </p>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </ScrollReveal>
        )}

        {/* Carta Limpia */}
        <ScrollReveal>
          <section id="catalogo" className="mx-auto max-w-6xl px-4 sm:px-6 py-12 border-t" style={{ borderColor: "var(--border-subtle)" }}>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-8">
              <div>
                <h2 className="font-display text-3xl font-bold">Nuestra carta</h2>
              </div>

              <div className="flex flex-wrap gap-2" role="tablist" aria-label="Categorías">
                <button
                  type="button"
                  onClick={() => setSelectedCategory("all")}
                  className="rounded-full px-4 py-2 text-sm font-semibold border cursor-pointer transition-colors"
                  style={{
                    backgroundColor: selectedCategory === "all" ? "var(--brand-brown)" : "var(--bg-surface)",
                    color: selectedCategory === "all" ? "#FFFFFF" : "var(--text-main)",
                    borderColor: selectedCategory === "all" ? "var(--brand-brown)" : "var(--border-subtle)",
                  }}
                >
                  Todos
                </button>
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className="rounded-full px-4 py-2 text-sm font-semibold border cursor-pointer transition-colors"
                    style={{
                      backgroundColor: selectedCategory === cat.id ? "var(--brand-brown)" : "var(--bg-surface)",
                      color: selectedCategory === cat.id ? "#FFFFFF" : "var(--text-main)",
                      borderColor: selectedCategory === cat.id ? "var(--brand-brown)" : "var(--border-subtle)",
                    }}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleProducts.map((product) => {
                const outOfStock = product.maxProducible <= 0;
                return (
                  <article
                    key={product.id}
                    className="rounded-2xl border overflow-hidden flex flex-col justify-between transition-shadow hover:shadow-sm"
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
                        {outOfStock && (
                          <span
                            className="absolute top-3 right-3 rounded-full px-3 py-1 text-xs font-bold"
                            style={{ backgroundColor: "var(--bg-surface)", color: "var(--text-main)" }}
                          >
                            Agotado
                          </span>
                        )}
                      </div>
                      <div className="p-5 space-y-1.5">
                        <div className="flex items-baseline justify-between gap-3">
                          <h3 className="font-display text-lg font-bold leading-snug">{product.name}</h3>
                          <span className="text-lg font-bold tabular-nums shrink-0" style={{ color: "var(--text-main)" }}>
                            {formatUsd(product.priceCents)}
                          </span>
                        </div>
                        <p className="text-sm line-clamp-2 leading-relaxed" style={{ color: "var(--text-muted)" }}>
                          {product.description}
                        </p>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </ScrollReveal>

        {/* Arma tu Helado */}
        <ScrollReveal>
          <section id="arma-tu-helado" className="mx-auto max-w-6xl px-4 sm:px-6 py-12 border-t" style={{ borderColor: "var(--border-subtle)" }}>
            <div
              className="rounded-3xl border p-6 sm:p-10"
              style={{ backgroundColor: "var(--bg-subtle)", borderColor: "var(--border-subtle)" }}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                <div>
                  <h2 className="font-display text-3xl font-bold flex items-center gap-2.5">
                    <IceCreamCone className="w-7 h-7" style={{ color: "var(--text-main)" }} />
                    <span>Arma tu helado</span>
                  </h2>
                </div>
                <div
                  className="rounded-2xl px-5 py-3 border flex items-baseline gap-3 self-start sm:self-auto"
                  style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
                >
                  <span className="text-sm font-semibold" style={{ color: "var(--text-muted)" }}>
                    Total
                  </span>
                  <span className="text-2xl font-bold tabular-nums" style={{ color: "var(--text-main)" }}>
                    {formatUsd(builderTotalCents)}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="rounded-2xl border p-5 space-y-2.5" style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}>
                  <h3 className="font-display text-base font-bold mb-3">1. Base</h3>
                  {bases.map((b) => {
                    const selected = b.id === builderBaseId;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setBuilderBaseId(b.id)}
                        className="w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold border cursor-pointer"
                        style={{
                          backgroundColor: selected ? "var(--bg-subtle)" : "transparent",
                          borderColor: selected ? "var(--brand-brown)" : "var(--border-subtle)",
                        }}
                      >
                        <span className="flex items-center gap-2">
                          {selected && <CheckCircle2 className="w-4 h-4" />}
                          {b.name}
                        </span>
                        <span className="tabular-nums">{formatUsd(b.priceCents)}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="rounded-2xl border p-5 space-y-2.5" style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}>
                  <h3 className="font-display text-base font-bold mb-3">2. Sabores (máx. 3)</h3>
                  {flavors.map((f) => {
                    const selected = builderFlavorIds.includes(f.id);
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => toggleFlavor(f.id)}
                        className="w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold border cursor-pointer"
                        style={{
                          backgroundColor: selected ? "var(--bg-subtle)" : "transparent",
                          borderColor: selected ? "var(--brand-brown)" : "var(--border-subtle)",
                        }}
                      >
                        <span className="flex items-center gap-2">
                          {selected && <CheckCircle2 className="w-4 h-4" />}
                          {f.name}
                        </span>
                        <span className="tabular-nums">+{formatUsd(f.priceCents)}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="rounded-2xl border p-5 space-y-2.5" style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}>
                  <h3 className="font-display text-base font-bold mb-3">3. Toppings</h3>
                  {toppings.map((t) => {
                    const selected = builderToppingIds.includes(t.id);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => toggleTopping(t.id)}
                        className="w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold border cursor-pointer"
                        style={{
                          backgroundColor: selected ? "var(--bg-subtle)" : "transparent",
                          borderColor: selected ? "var(--brand-brown)" : "var(--border-subtle)",
                        }}
                      >
                        <span className="flex items-center gap-2">
                          {selected && <CheckCircle2 className="w-4 h-4" />}
                          {t.name}
                        </span>
                        <span className="tabular-nums">+{formatUsd(t.priceCents)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
        </ScrollReveal>

        {/* Nosotros */}
        <ScrollReveal>
          <section id="nosotros" className="mx-auto max-w-6xl px-4 sm:px-6 py-12 border-t" style={{ borderColor: "var(--border-subtle)" }}>
            <div className="max-w-2xl space-y-4">
              <h2 className="font-display text-3xl font-bold">Nuestra historia en Ibarra</h2>
              <p className="text-base leading-relaxed" style={{ color: "var(--text-muted)" }}>
                Desde 1988 elaboramos helados artesanales con fruta fresca imbabureña en el corazón de la Ciudad Blanca. Visítanos en familia para disfrutar nuestras copas, ensaladas de frutas y café pasado.
              </p>
            </div>
          </section>
        </ScrollReveal>
      </main>

      {/* Footer limpio con dirección, horarios, íconos sociales y mascota fija abajo */}
      <footer
        id="contacto"
        className="border-t pb-24 md:pb-8"
        style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
            <div className="space-y-2">
              <RosineldaLogo size="md" showSubtitle={false} />
              <p className="text-sm" style={{ color: "var(--text-muted)" }}>
                Heladería, frutería y cafetería · Desde 1988.
              </p>
            </div>

            <div className="space-y-2.5 text-sm">
              <p className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 shrink-0 mt-1" style={{ color: "var(--text-muted)" }} />
                <span>{store.address}</span>
              </p>
              <p className="flex items-center gap-2.5" style={{ color: "var(--text-muted)" }}>
                <Clock className="w-4 h-4 shrink-0" />
                <span>{store.hours}</span>
              </p>
              <p className="flex items-center gap-2.5" style={{ color: "var(--text-muted)" }}>
                <Phone className="w-4 h-4 shrink-0" />
                <span>{store.phone}</span>
              </p>
            </div>

            {/* Íconos sociales y mapa sin texto redundante */}
            <div className="flex flex-col md:items-end gap-4">
              <div className="flex items-center gap-2.5">
                <a
                  href="https://www.instagram.com/explore/tags/larosinelda/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram de La Rosinelda"
                  title="Instagram"
                  className="w-10 h-10 rounded-full border flex items-center justify-center hover:opacity-75 transition-opacity"
                  style={{ borderColor: "var(--border-subtle)", color: "var(--text-main)" }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                  </svg>
                </a>

                <a
                  href="https://www.facebook.com/search/top?q=Heladeria%20La%20Rosinelda%20Ibarra"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook de La Rosinelda"
                  title="Facebook"
                  className="w-10 h-10 rounded-full border flex items-center justify-center hover:opacity-75 transition-opacity"
                  style={{ borderColor: "var(--border-subtle)", color: "var(--text-main)" }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                  </svg>
                </a>

                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Ubicación en Google Maps"
                  title="Google Maps"
                  className="w-10 h-10 rounded-full border flex items-center justify-center hover:opacity-75 transition-opacity"
                  style={{ borderColor: "var(--border-subtle)", color: "var(--text-main)" }}
                >
                  <MapPin className="w-4 h-4" />
                </a>

                <Link
                  href="/login"
                  aria-label="Acceso Personal POS"
                  title="Acceso Personal"
                  className="w-10 h-10 rounded-full border flex items-center justify-center hover:opacity-75 transition-opacity"
                  style={{ borderColor: "var(--border-subtle)", color: "var(--text-main)" }}
                >
                  <Store className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>

          {/* Espacio fijo reservado para la mascota dentro del footer */}
          <RosiMascot />
        </div>
      </footer>

      {/* Barra de navegación inferior en Móvil estilo app */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t grid grid-cols-4 py-2 px-2 no-print"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-subtle)",
        }}
        aria-label="Navegación móvil"
      >
        {(
          [
            { id: "inicio", href: "#inicio", label: "Inicio", Icon: Home },
            { id: "promos", href: "#promociones", label: "Promos", Icon: Tag },
            { id: "carta", href: "#catalogo", label: "Carta", Icon: UtensilsCrossed },
            { id: "armar", href: "#arma-tu-helado", label: "Armar", Icon: Sparkles },
          ] as const
        ).map(({ id, href, label, Icon }) => {
          const active = mobileSection === id;
          return (
            <a
              key={id}
              href={href}
              onClick={() => setMobileSection(id)}
              className="flex flex-col items-center justify-center gap-0.5 py-1 text-xs font-semibold"
              style={{ color: active ? "#BB1F34" : "var(--text-muted)" }}
            >
              <Icon className="w-5 h-5" />
              <span>{label}</span>
            </a>
          );
        })}
      </nav>

      {/* Asistente flotante estilo TradeBot con avatar 3D */}
      <SupportAssistant avatarSrc="/mascot/clay-avatar.webp" />
    </div>
  );
}
