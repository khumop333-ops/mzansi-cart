import React from "react";
import { HomeCatalogView } from "@/components/home-catalog-view";
import {
  getStorefrontMetadata,
  searchCatalogProducts,
} from "@/lib/catalog-queries";
import {
  DEFAULT_AVAILABLE_STORES,
  DEFAULT_LOYALTY_CARDS,
} from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [catalogResult, metadata] = await Promise.all([
    searchCatalogProducts({
      aisle: "all-specials",
      specialsOnly: false,
      region: "Gauteng",
      availableStores: DEFAULT_AVAILABLE_STORES,
      loyaltyCards: DEFAULT_LOYALTY_CARDS,
      sort: "specials_first",
    }),
    getStorefrontMetadata("Gauteng"),
  ]);

  return (
    <HomeCatalogView
      initialDeals={catalogResult.deals}
      initialFlyers={metadata.flyers}
    />
  );
}
