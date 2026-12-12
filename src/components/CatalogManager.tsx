"use client";

import Image from "next/image";

import React, { useRef, useState } from "react";
import {
  Edit3,
  IceCreamCone,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { AppShell, type NavUser } from "./AppShell";
import { CATEGORIES } from "@/db/schema";
import { dollarsToCents, formatUsd } from "@/lib/money";
import type { ProductDto } from "@/lib/catalog";
import blobUrls from "@/db/blob-urls.json";

const DEFAULT_PRODUCT_IMAGE =
  (blobUrls as Record<string, string>)["copa_rosinelda.webp"] ||
  "/images/products/copa_rosinelda.webp";

interface SupplyOption {
  id: number;
  name: string;
  unit: string;
}

interface PromoDto {
  id: number;
  title: string;
  subtitle: string;
  badge: string;
  discountPercent: number;
  productId: number | null;
  imageUrl: string;
  active: boolean;
}

interface CatalogManagerProps {
  user: NavUser;
  initialProducts: ProductDto[];
  supplies: SupplyOption[];
  initialPromotions: PromoDto[];
}

export function CatalogManager({
  user,
  initialProducts,
  supplies,
  initialPromotions,
}: CatalogManagerProps) {
  const [tab, setTab] = useState<"products" | "promotions">("products");
  const [products, setProducts] = useState<ProductDto[]>(initialProducts);
  const [catalogError, setCatalogError] = useState("");
  const [promotions, setPromotions] = useState<PromoDto[]>(initialPromotions);

  // Modal producto
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("copas");
  const [servedByScoop, setServedByScoop] = useState(true);
  const [priceStr, setPriceStr] = useState("3.50");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState(DEFAULT_PRODUCT_IMAGE);
  const [active, setActive] = useState(true);
  const [featured, setFeatured] = useState(false);
  const [recipes, setRecipes] = useState<Array<{ supplyId: number; qtyRequired: number }>>([]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  // Modal promoción
  const promoDialogRef = useRef<HTMLDialogElement>(null);
  const [editingPromoId, setEditingPromoId] = useState<number | null>(null);
  const [promoTitle, setPromoTitle] = useState("");
  const [promoSubtitle, setPromoSubtitle] = useState("");
  const [promoBadge, setPromoBadge] = useState("PROMO");
  const [promoDiscount, setPromoDiscount] = useState("15");
  const [promoProductId, setPromoProductId] = useState<string>("");
  const [promoImage, setPromoImage] = useState(DEFAULT_PRODUCT_IMAGE);
  const [promoActive, setPromoActive] = useState(true);

  const reloadAll = async () => {
    const [pRes, prRes] = await Promise.all([fetch("/api/products"), fetch("/api/promotions")]);
    if (pRes.ok) {
      const pd = await pRes.json();
      setProducts(pd.products);
    }
    if (prRes.ok) {
      const prd = await prRes.json();
      setPromotions(prd.promotions);
    }
  };

  const openNewProduct = () => {
    setEditingId(null);
    setName("");
    setCategory("copas");
    setServedByScoop(true);
    setPriceStr("3.50");
    setDescription("");
    setImageUrl(DEFAULT_PRODUCT_IMAGE);
    setActive(true);
    setFeatured(false);
    setRecipes(supplies[0] ? [{ supplyId: supplies[0].id, qtyRequired: 80 }] : []);
    setFormError("");
    dialogRef.current?.showModal();
  };

  const openEditProduct = (p: ProductDto) => {
    setEditingId(p.id);
    setName(p.name);
    setCategory(p.category);
    setPriceStr((p.priceCents / 100).toFixed(2));
    setDescription(p.description);
    setImageUrl(p.imageUrl);
    setActive(p.active);
    setFeatured(p.featured);
    setRecipes(p.recipes.map((r) => ({ supplyId: r.supplyId, qtyRequired: r.qtyRequired })));
    setFormError("");
    dialogRef.current?.showModal();
  };

  const handleImageUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setFormError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "No se pudo subir la imagen.");
      } else {
        setImageUrl(data.url);
      }
    } catch {
      setFormError("Error subiendo imagen.");
    } finally {
      setUploading(false);
    }
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError("");
    try {
      const payload = {
        name,
        category,
        servedByScoop: !editingId && category === "sabores" ? servedByScoop : undefined,
        priceCents: dollarsToCents(priceStr),
        description,
        imageUrl,
        active,
        featured,
        recipes: recipes.filter((r) => r.supplyId > 0 && r.qtyRequired > 0),
      };
      const res = await fetch(editingId ? `/api/products/${editingId}` : "/api/products", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Error guardando producto.");
        setSaving(false);
        return;
      }
      dialogRef.current?.close();
      await reloadAll();
    } catch {
      setFormError("Error de conexión.");
    } finally {
      setSaving(false);
    }
  };

  const toggleProductActive = async (p: ProductDto) => {
    setCatalogError("");
    try {
      const response = await fetch(`/api/products/${p.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !p.active }),
      });
      if (!response.ok) {
        setCatalogError("No se pudo cambiar la disponibilidad del producto.");
        return;
      }
      await reloadAll();
    } catch {
      setCatalogError("Revisa tu conexión e intenta otra vez.");
    }
  };

  const openPromoModal = (pr?: PromoDto) => {
    setFormError("");
    if (pr) {
      setEditingPromoId(pr.id);
      setPromoTitle(pr.title);
      setPromoSubtitle(pr.subtitle);
      setPromoBadge(pr.badge);
      setPromoDiscount(String(pr.discountPercent));
      setPromoProductId(pr.productId ? String(pr.productId) : "");
      setPromoImage(pr.imageUrl || DEFAULT_PRODUCT_IMAGE);
      setPromoActive(pr.active);
    } else {
      setEditingPromoId(null);
      setPromoTitle("");
      setPromoSubtitle("");
      setPromoBadge("PROMO");
      setPromoDiscount("15");
      setPromoProductId("");
      setPromoImage(DEFAULT_PRODUCT_IMAGE);
      setPromoActive(true);
    }
    promoDialogRef.current?.showModal();
  };

  const savePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      const response = await fetch("/api/promotions", {
        method: editingPromoId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingPromoId,
          title: promoTitle,
          subtitle: promoSubtitle,
          badge: promoBadge,
          discountPercent: Number(promoDiscount) || 0,
          productId: promoProductId ? Number(promoProductId) : null,
          imageUrl: promoImage,
          active: promoActive,
        }),
      });
      if (!response.ok) {
        const data = await response.json();
        setFormError(data.error || "Revisa los datos de la promoción.");
        return;
      }
      promoDialogRef.current?.close();
      await reloadAll();
    } catch {
      setFormError("Revisa tu conexión e intenta otra vez.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell user={user}>
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold">Carta y promociones</h1>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              Edita los productos, sus recetas y las promociones de la carta.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              data-tour="products"
              aria-pressed={tab === "products"}
              onClick={() => setTab("products")}
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold border cursor-pointer"
              style={{
                backgroundColor: tab === "products" ? "var(--brand-royal)" : "var(--bg-surface)",
                color: tab === "products" ? "#fff" : "var(--text-main)",
                borderColor: tab === "products" ? "var(--brand-royal)" : "var(--border-subtle)",
              }}
            >
              <IceCreamCone className="w-3.5 h-3.5" />
              Productos ({products.length})
            </button>
            <button
              type="button"
              data-tour="offers"
              aria-pressed={tab === "promotions"}
              onClick={() => setTab("promotions")}
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold border cursor-pointer"
              style={{
                backgroundColor: tab === "promotions" ? "var(--brand-berry)" : "var(--bg-surface)",
                color: tab === "promotions" ? "#fff" : "var(--text-main)",
                borderColor: tab === "promotions" ? "var(--brand-berry)" : "var(--border-subtle)",
              }}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Promociones ({promotions.length})
            </button>
            {tab === "products" ? (
              <button
                type="button"
                onClick={openNewProduct}
                className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-white cursor-pointer"
                style={{ backgroundColor: "var(--brand-berry)" }}
              >
                <Plus className="w-4 h-4" />
                Nuevo Producto
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openPromoModal()}
                className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-white cursor-pointer"
                style={{ backgroundColor: "var(--brand-royal)" }}
              >
                <Plus className="w-4 h-4" />
                Nueva Promoción
              </button>
            )}
          </div>
        </div>

        {catalogError && <p role="alert" className="wr-error">{catalogError}</p>}
        {tab === "products" ? (
          <div
            key="products"
            className="page-enter rounded-2xl border table-wrapper"
            tabIndex={0}
            role="region"
            aria-label="Catálogo de productos"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <table className="data-table data-table-responsive text-xs">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>Categoría</th>
                  <th>Precio</th>
                  <th>Receta (insumos)</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id}>
                    <th className="text-left">
                      <div className="flex items-center gap-3">
                        <Image unoptimized width={96} height={72}
                          src={p.imageUrl}
                          alt={p.name}
                          className="w-12 h-9 rounded-lg object-cover shrink-0 border"
                          style={{ borderColor: "var(--border-subtle)" }}
                        />
                        <div>
                          <span className="font-bold block">{p.name}</span>
                          <span className="text-[11px] font-normal line-clamp-1" style={{ color: "var(--text-muted)" }}>
                            {p.description}
                          </span>
                        </div>
                      </div>
                    </th>
                    <td data-label="Categoría" className="capitalize font-semibold">
                      {p.category}
                    </td>
                    <td data-label="Precio" className="font-extrabold tabular-nums text-sm" style={{ color: "var(--brand-royal-ink)" }}>
                      {formatUsd(p.priceCents)}
                    </td>
                    <td data-label="Receta">
                      <div className="flex flex-wrap gap-1">
                        {p.recipes.map((r) => (
                          <span
                            key={r.supplyId}
                            className="rounded-md px-1.5 py-0.5 text-[10px] font-semibold"
                            style={{ backgroundColor: "var(--bg-subtle)" }}
                          >
                            {r.supplyName}: {r.qtyRequired} {r.supplyUnit}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td data-label="Estado">
                      <button
                        type="button"
                        onClick={() => toggleProductActive(p)}
                        className="rounded-full px-2.5 py-1 text-[11px] font-bold cursor-pointer"
                        style={{
                          backgroundColor: p.active ? "#dcfce7" : "#f3f4f6",
                          color: p.active ? "#166534" : "#424852",
                        }}
                      >
                        {p.active ? "Activo" : "Inactivo"}
                      </button>
                    </td>
                    <td data-label="Acciones">
                      <button
                        type="button"
                        onClick={() => openEditProduct(p)}
                        className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 font-bold border cursor-pointer"
                        style={{ borderColor: "var(--border-subtle)" }}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Editar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div key="promotions" className="page-enter grid grid-cols-1 md:grid-cols-3 gap-4">
            {promotions.map((pr) => (
              <article
                key={pr.id}
                className="rounded-2xl border overflow-hidden flex flex-col justify-between"
                style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
              >
                <div>
                  <Image unoptimized width={480} height={280} src={pr.imageUrl || DEFAULT_PRODUCT_IMAGE} alt={pr.title} className="w-full h-36 object-cover" />
                  <div className="p-4 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[10px] font-extrabold text-white"
                        style={{ backgroundColor: "var(--brand-berry)" }}
                      >
                        {pr.badge} · {pr.discountPercent}% OFF
                      </span>
                      <span className="text-[11px] font-bold" style={{ color: pr.active ? "#166534" : "#6b7280" }}>
                        {pr.active ? "Visible en sitio" : "Oculta"}
                      </span>
                    </div>
                    <h2 className="font-bold text-sm">{pr.title}</h2>
                    <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                      {pr.subtitle}
                    </p>
                  </div>
                </div>
                <div className="px-4 pb-4">
                  <button
                    type="button"
                    onClick={() => openPromoModal(pr)}
                    className="w-full rounded-xl py-2 text-xs font-bold border cursor-pointer"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    Editar Promoción
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Modal Crear / Editar Producto */}
      <dialog
        ref={dialogRef}
        aria-labelledby="prod-dialog-title"
        onClick={(e) => {
          if (e.target === dialogRef.current) dialogRef.current?.close();
        }}
        className="m-auto w-[min(95vw,36rem)] rounded-3xl border p-0 shadow-2xl"
        style={{ borderColor: "var(--border-subtle)" }}
      >
        <form onSubmit={saveProduct} className="p-5 sm:p-6 space-y-4 max-h-[90dvh] overflow-y-auto">
          <div className="flex items-center justify-between">
            <h1 id="prod-dialog-title" className="font-display text-xl font-bold">
              {editingId ? "Editar Producto" : "Nuevo Producto"}
            </h1>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Cerrar"
              className="rounded-xl p-1.5 border cursor-pointer"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="field-name" className="block text-xs font-bold mb-1">Nombre *</label>
              <input
                id="field-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-xs"
                style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-page)" }}
              />
            </div>
            <div>
              <label htmlFor="field-category" className="block text-xs font-bold mb-1">Categoría *</label>
              <select
                id="field-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-xs font-semibold"
                style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-page)" }}
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
              {!editingId && category === "sabores" && (
                <label className="inline-flex items-center gap-2 mt-2 text-xs font-bold cursor-pointer">
                  <input type="checkbox" checked={servedByScoop} onChange={e => setServedByScoop(e.target.checked)} />
                  Ofrecer por bolas en Arma tu helado
                </label>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="field-priceStr" className="block text-xs font-bold mb-1">Precio USD ($)</label>
              <input
                id="field-priceStr"
                type="number"
                step="0.01"
                min="0"
                required
                value={priceStr}
                onChange={(e) => setPriceStr(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-xs font-extrabold tabular-nums"
                style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-page)" }}
              />
            </div>
            <div className="flex items-end gap-4 pb-1.5">
              <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
                Activo
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} />
                Destacado
              </label>
            </div>
          </div>

          <div>
            <label htmlFor="field-description" className="block text-xs font-bold mb-1">Descripción breve</label>
            <input
              id="field-description"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-xs"
              style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-page)" }}
            />
          </div>

          <div className="space-y-2 rounded-2xl border p-3" style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-subtle)" }}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold">Imagen (Vercel Blob)</span>
              <label className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-white cursor-pointer" style={{ backgroundColor: "var(--brand-royal)" }}>
                <Upload className="w-3.5 h-3.5" />
                {uploading ? "Subiendo..." : "Subir foto"}
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => handleImageUpload(e.target.files?.[0])}
                />
              </label>
            </div>
            <div className="flex items-center gap-3">
              <Image unoptimized width={128} height={88} src={imageUrl || DEFAULT_PRODUCT_IMAGE} alt="Vista previa" className="w-16 h-11 rounded-lg object-cover shrink-0 border" style={{ borderColor: "var(--border-subtle)" }} />
              <input
                type="text"
                aria-label="Ruta de imagen del producto"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="flex-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-mono"
                style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-surface)" }}
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold">Receta (insumos que descuenta al vender)</span>
              <button
                type="button"
                onClick={() =>
                  setRecipes((prev) => [
                    ...prev,
                    { supplyId: supplies[0]?.id ?? 1, qtyRequired: 50 },
                  ])
                }
                className="text-xs font-bold cursor-pointer"
                style={{ color: "var(--brand-berry-ink)" }}
              >
                + Agregar insumo
              </button>
            </div>

            {recipes.map((rc, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <select
                  aria-label={`Insumo de receta ${idx + 1}`}
                  value={rc.supplyId}
                  onChange={(e) =>
                    setRecipes((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, supplyId: Number(e.target.value) } : item))
                    )
                  }
                  className="flex-1 rounded-xl border px-2.5 py-1.5 text-xs"
                  style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-page)" }}
                >
                  {supplies.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.unit})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  step="any"
                  min="0.01"
                  aria-label={`Cantidad del insumo ${idx + 1}`}
                  value={rc.qtyRequired}
                  onChange={(e) =>
                    setRecipes((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, qtyRequired: Number(e.target.value) || 0 } : item
                      )
                    )
                  }
                  className="w-24 rounded-xl border px-2.5 py-1.5 text-xs tabular-nums"
                  style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-page)" }}
                />
                <button
                  type="button"
                  onClick={() => setRecipes((prev) => prev.filter((_, i) => i !== idx))}
                  aria-label="Quitar insumo"
                  className="p-1.5 text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          {formError && <p className="text-xs font-bold text-red-600">{formError}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="rounded-xl px-4 py-2 text-xs font-bold border cursor-pointer"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl px-5 py-2 text-xs font-bold text-white cursor-pointer"
              style={{ backgroundColor: "var(--brand-berry)" }}
            >
              {saving ? "Guardando..." : "Guardar Producto"}
            </button>
          </div>
        </form>
      </dialog>

      {/* Modal Promociones */}
      <dialog
        ref={promoDialogRef}
        aria-labelledby="promo-dialog-title"
        onClick={(e) => {
          if (e.target === promoDialogRef.current) promoDialogRef.current?.close();
        }}
        className="m-auto w-[min(95vw,30rem)] rounded-3xl border p-0 shadow-2xl"
        style={{ borderColor: "var(--border-subtle)" }}
      >
        <form onSubmit={savePromo} className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h1 id="promo-dialog-title" className="font-display text-lg font-bold">
              {editingPromoId ? "Editar Promoción" : "Nueva Promoción"}
            </h1>
            <button
              type="button"
              aria-label="Cerrar promoción"
              onClick={() => promoDialogRef.current?.close()}
              className="rounded-xl p-1.5 border cursor-pointer"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div>
            <label htmlFor="field-promoTitle" className="block text-xs font-bold mb-1">Título *</label>
            <input
              id="field-promoTitle"
              type="text"
              required
              value={promoTitle}
              onChange={(e) => setPromoTitle(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-xs"
              style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-page)" }}
            />
          </div>
          <div>
            <label htmlFor="field-promoSubtitle" className="block text-xs font-bold mb-1">Descripción breve</label>
            <input
              id="field-promoSubtitle"
              type="text"
              value={promoSubtitle}
              onChange={(e) => setPromoSubtitle(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-xs"
              style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-page)" }}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="field-promoBadge" className="block text-xs font-bold mb-1">Etiqueta</label>
              <input
                id="field-promoBadge"
                type="text"
                value={promoBadge}
                onChange={(e) => setPromoBadge(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-xs"
                style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-page)" }}
              />
            </div>
            <div>
              <label htmlFor="field-promoDiscount" className="block text-xs font-bold mb-1">Descuento (%)</label>
              <input
                id="field-promoDiscount"
                type="number"
                min="0"
                max="100"
                value={promoDiscount}
                onChange={(e) => setPromoDiscount(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-xs"
                style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-page)" }}
              />
            </div>
          </div>
          <div>
            <label htmlFor="field-promoProductId" className="block text-xs font-bold mb-1">Producto vinculado</label>
            <select
              id="field-promoProductId"
              value={promoProductId}
              onChange={(e) => setPromoProductId(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-xs"
              style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-page)" }}
            >
              <option value="">Ninguno · anuncio informativo</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({formatUsd(p.priceCents)})
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>
              Caja aplica el mayor descuento activo de cada producto vinculado.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
            <input type="checkbox" checked={promoActive} onChange={(e) => setPromoActive(e.target.checked)} />
            Visible en el sitio público
          </label>
          {formError && <p role="alert" className="wr-error">{formError}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="submit" disabled={saving}
              className="rounded-xl px-5 py-2 text-xs font-bold text-white cursor-pointer"
              style={{ backgroundColor: "var(--brand-royal)" }}
            >
              Guardar Promoción
            </button>
          </div>
        </form>
      </dialog>
    </AppShell>
  );
}
