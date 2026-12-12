import React from "react";
import { redirect } from "next/navigation";
import { getKitchenOrders } from "@/lib/kitchen";
import { getSession } from "@/lib/auth";
import { KitchenClient } from "@/components/KitchenClient";

export const dynamic = "force-dynamic";

export default async function CocinaPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const orders = await getKitchenOrders();
  return <KitchenClient user={session} initialOrders={orders} />;
}
