import React from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getPosCatalog } from "@/lib/catalog";
import { PosTerminal } from "@/components/PosTerminal";

export const dynamic = "force-dynamic";

export default async function PosPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const catalog = await getPosCatalog();
  return <PosTerminal user={session} initialCatalog={catalog} />;
}
