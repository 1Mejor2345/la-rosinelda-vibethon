import React from "react";
import { getPublicCatalogData } from "@/lib/catalog";
import { PublicStorefront } from "@/components/PublicStorefront";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const data = await getPublicCatalogData();
  return (
    <PublicStorefront
      store={data.store}
      products={data.products}
      promotions={data.promotions}
      iceCreamOfTheDay={data.iceCreamOfTheDay}
    />
  );
}
