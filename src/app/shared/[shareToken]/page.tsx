import React from "react";
import { notFound } from "next/navigation";
import { getSavedBasketByToken } from "@/lib/catalog-queries";
import { SharedBasketClient } from "@/components/shared-basket-client";

export const dynamic = "force-dynamic";

export default async function SharedBasketPage({
  params,
}: {
  params: Promise<{ shareToken: string }>;
}) {
  const { shareToken } = await params;
  const data = await getSavedBasketByToken(shareToken);

  if (!data) {
    notFound();
  }

  return (
    <SharedBasketClient
      basketName={data.basket.name}
      availableRetailerSlugs={data.basket.availableRetailerSlugs}
      rawItems={data.rawItems.map((r) => ({
        productId: r.productId,
        quantity: r.quantity,
        selectedRetailerSlug: r.selectedRetailerSlug,
      }))}
      plan={data.plan}
      whatsappUrl={data.whatsappUrl}
    />
  );
}
