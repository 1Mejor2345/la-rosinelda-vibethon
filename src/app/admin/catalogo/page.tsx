import { getCatalogImageUrl } from "@/lib/catalog-image";
import React from "react";
import { redirect } from "next/navigation";
import { ensureDb } from "@/db/client";
import { getSession } from "@/lib/auth";
import { loadProductsWithRecipes } from "@/lib/catalog";
import { AccessDeniedView } from "@/components/AccessDeniedView";
import { CatalogManager } from "@/components/CatalogManager";

export const dynamic = "force-dynamic";

export default async function AdminCatalogoPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "admin") {
    return <AccessDeniedView user={session} section="Catálogo y Promociones" />;
  }

  const db = await ensureDb();
  const [products, supRes, promoRes] = await Promise.all([
    loadProductsWithRecipes(false),
    db.execute("SELECT id, name, unit FROM supplies ORDER BY name ASC"),
    db.execute("SELECT id, title, subtitle, badge, discount_percent, product_id, image_url, active FROM promotions ORDER BY id DESC"),
  ]);

  return (
    <CatalogManager
      user={session}
      initialProducts={products}
      supplies={supRes.rows.map((r) => ({
        id: Number(r.id),
        name: String(r.name),
        unit: String(r.unit),
      }))}
      initialPromotions={promoRes.rows.map((p) => ({
        id: Number(p.id),
        title: String(p.title),
        subtitle: String(p.subtitle),
        badge: String(p.badge),
        discountPercent: Number(p.discount_percent),
        productId: p.product_id ? Number(p.product_id) : null,
        imageUrl: getCatalogImageUrl(p.image_url),
        active: Number(p.active) === 1,
      }))}
    />
  );
}
