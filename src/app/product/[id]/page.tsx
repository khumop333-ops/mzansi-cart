import React from "react";
import { notFound } from "next/navigation";
import { getProductDetailWithHistory } from "@/lib/catalog-queries";
import {
  DEFAULT_AVAILABLE_STORES,
  DEFAULT_LOYALTY_CARDS,
} from "@/lib/constants";
import { ProductDetailClient } from "@/components/product-detail-client";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const detail = await getProductDetailWithHistory(id, {
    availableStores: DEFAULT_AVAILABLE_STORES,
    loyaltyCards: DEFAULT_LOYALTY_CARDS,
  });

  if (!detail) {
    notFound();
  }

  return <ProductDetailClient initialDetail={detail} />;
}
