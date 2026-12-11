import React from "react";
import { redirect } from "next/navigation";
import { ensureDb, getTaxRateBps } from "@/db/client";
import { getSession } from "@/lib/auth";
import { loadProductsWithRecipes } from "@/lib/catalog";
import { PosTerminal } from "@/components/PosTerminal";

export const dynamic = "force-dynamic";

export default async function PosPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const db = await ensureDb();
  const [products, taxRateBps] = await Promise.all([
    loadProductsWithRecipes(true),
    getTaxRateBps(db),
  ]);

  return <PosTerminal user={session} initialProducts={products} taxRateBps={taxRateBps} />;
}
