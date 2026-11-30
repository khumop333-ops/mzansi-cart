"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Loader2, Search, X } from "lucide-react";
import type { FlyerSpecial } from "@/db/schema";
import type {
  CatalogSortMode,
  RankedProductDeal,
  RetailerInfo,
} from "@/lib/pricing-engine";
import { AisleIconStrip } from "@/components/aisle-icon-strip";
import { ProductCard } from "@/components/product-card";
import { ProductDetailDrawer } from "@/components/product-detail-drawer";
import { useShopper } from "@/context/shopper-context";
import { AISLE_DEFINITIONS } from "@/lib/constants";
import { cn, formatSpecialExpiry } from "@/lib/format";

export function HomeCatalogView({
  initialDeals,
  initialFlyers,
}: {
  initialDeals: RankedProductDeal[];
  initialFlyers: (FlyerSpecial & { retailer: RetailerInfo })[];
}) {
  const {
    availableStores,
    activeLoyaltyCards,
    region,
    hydrated,
    isAgeVerified,
    totalTrolleyUnits,
    setStoresModalOpen,
  } = useShopper();

  const [activeAisle, setActiveAisle] = useState<string>("all-specials");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [debouncedQuery, setDebouncedQuery] = useState<string>("");
  const [specialsOnly, setSpecialsOnly] = useState<boolean>(false);
  const [sortMode, setSortMode] = useState<CatalogSortMode>("specials_first");
  const [deals, setDeals] = useState<RankedProductDeal[]>(initialDeals);
  const [loading, setLoading] = useState<boolean>(false);
  const [inspectedDealId, setInspectedDealId] = useState<string | null>(null);
  const [showFlyers, setShowFlyers] = useState<boolean>(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 180);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    if (!hydrated) return;

    const controller = new AbortController();
    const params = new URLSearchParams({
      q: debouncedQuery,
      aisle: activeAisle,
      specialsOnly: String(specialsOnly),
      region,
      availableStores: availableStores.join(","),
      loyaltyCards: activeLoyaltyCards.join(","),
      sort: sortMode,
    });

    setLoading(true);
    fetch(`/api/products/search?${params.toString()}`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : Promise.reject(res.statusText)))
      .then((data: { deals: RankedProductDeal[] }) => {
        setDeals(data.deals);
      })
      .catch((err) => {
        if (err?.name !== "AbortError") {
          console.error("Failed to fetch catalog deals", err);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [
    hydrated,
    debouncedQuery,
    activeAisle,
    specialsOnly,
    region,
    availableStores,
    activeLoyaltyCards,
    sortMode,
  ]);

  const visibleDeals = useMemo(() => {
    if (isAgeVerified || activeAisle === "liquor-beverages") {
      return deals;
    }
    return deals.filter((d) => d.product.aisleSlug !== "liquor-beverages");
  }, [deals, isAgeVerified, activeAisle]);

  const inspectedDeal = useMemo(
    () =>
      inspectedDealId
        ? visibleDeals.find((d) => d.product.id === inspectedDealId) ?? null
        : null,
    [inspectedDealId, visibleDeals]
  );

  const visibleFlyers = useMemo(
    () =>
      initialFlyers.filter((f) => availableStores.includes(f.retailer.slug)),
    [initialFlyers, availableStores]
  );

  const currentAisleMeta =
    AISLE_DEFINITIONS.find((a) => a.slug === activeAisle) ??
    AISLE_DEFINITIONS[0]!;

  return (
    <div className="pb-28 md:pb-16">
      {/* Horizontal Supermarket Aisle Tab Bar */}
      <AisleIconStrip
        activeAisle={activeAisle}
        onSelectAisle={(slug) => setActiveAisle(slug)}
      />

      <div className="max-w-5xl mx-auto px-4 pt-5 space-y-4">
        {/* Search + Sort Row */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 stroke-[1.5] text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search groceries, brands, or pack sizes..."
              className="w-full h-9 pl-9 pr-8 rounded-lg bg-white dark:bg-[#18181B] border border-zinc-200 dark:border-zinc-800 text-[13px] text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5 stroke-[1.5]" />
              </button>
            )}
          </div>

          <select
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as CatalogSortMode)}
            aria-label="Sort products"
            className="h-9 px-2.5 rounded-lg bg-white dark:bg-[#18181B] border border-zinc-200 dark:border-zinc-800 text-[13px] font-medium text-zinc-700 dark:text-zinc-300 focus:outline-none focus:border-zinc-400 cursor-pointer shrink-0"
          >
            <option value="specials_first">Specials first</option>
            <option value="biggest_discount">Biggest savings</option>
            <option value="cheapest">Lowest price</option>
            <option value="unit_price">Unit price</option>
          </select>
        </div>

        {/* Section Title + Subtle "Specials Only" Toggle Switch */}
        <div className="flex items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2 min-w-0">
            <h1 className="text-[16px] font-semibold text-zinc-900 dark:text-zinc-100 truncate">
              {currentAisleMeta.name}
            </h1>
            <span className="text-[13px] text-zinc-400 tabular-nums">
              {visibleDeals.length}
            </span>
            {loading && (
              <Loader2 className="w-3.5 h-3.5 stroke-[1.5] animate-spin text-zinc-400" />
            )}
            {visibleFlyers.length > 0 && activeAisle === "all-specials" && (
              <button
                type="button"
                onClick={() => setShowFlyers((v) => !v)}
                className="hidden sm:inline-flex items-center text-[12px] text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 ml-2 underline underline-offset-4 decoration-zinc-300 dark:decoration-zinc-700 cursor-pointer"
              >
                {showFlyers
                  ? "Hide catalogues"
                  : `${visibleFlyers.length} catalogues`}
              </button>
            )}
          </div>

          {/* Specials Only Switch */}
          <button
            type="button"
            role="switch"
            aria-checked={specialsOnly}
            onClick={() => setSpecialsOnly((v) => !v)}
            className="inline-flex items-center gap-2 text-[13px] font-medium text-zinc-600 dark:text-zinc-300 shrink-0 cursor-pointer"
          >
            <span>Specials only</span>
            <span
              className={cn(
                "w-8 h-4.5 rounded-full p-0.5 transition-colors flex items-center",
                specialsOnly
                  ? "bg-[#15803D] justify-end"
                  : "bg-zinc-200 dark:bg-zinc-700 justify-start"
              )}
            >
              <span className="w-3.5 h-3.5 rounded-full bg-white" />
            </span>
          </button>
        </div>

        {/* Optional Progressive Disclosure Weekly Catalogues Row */}
        {showFlyers && visibleFlyers.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {visibleFlyers.map((flyer) => {
              const exp = formatSpecialExpiry(flyer.validUntil);
              return (
                <div
                  key={flyer.id}
                  className="px-3 py-2.5 rounded-xl bg-white dark:bg-[#18181B] border border-zinc-200 dark:border-zinc-800 text-[12px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-medium text-zinc-900 dark:text-zinc-100">
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: flyer.retailer.brandColor }}
                      />
                      {flyer.retailer.name}
                    </span>
                    {exp && (
                      <span className="text-[11px] text-zinc-400 tabular-nums">
                        {exp.label}
                      </span>
                    )}
                  </div>
                  <p className="text-zinc-500 dark:text-zinc-400 truncate mt-1">
                    {flyer.title}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {/* Scannable Product Grid (12px Card Gaps) */}
        {visibleDeals.length === 0 ? (
          <div className="rounded-xl bg-white dark:bg-[#18181B] border border-zinc-200 dark:border-zinc-800 p-8 text-center space-y-3">
            <p className="text-[14px] font-medium text-zinc-900 dark:text-zinc-100">
              No matching items in selected stores
            </p>
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSpecialsOnly(false);
                  setActiveAisle("all-specials");
                }}
                className="h-8 px-3 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-[13px] font-medium cursor-pointer"
              >
                Reset filters
              </button>
              <button
                type="button"
                onClick={() => setStoresModalOpen(true)}
                className="h-8 px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 text-[13px] font-medium text-zinc-700 dark:text-zinc-300 cursor-pointer"
              >
                Stores ({availableStores.length})
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {visibleDeals.map((deal) => (
              <ProductCard
                key={deal.product.id}
                deal={deal}
                onInspect={(d) => setInspectedDealId(d.product.id)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Progressive Disclosure Product Detail Drawer */}
      <ProductDetailDrawer
        deal={inspectedDeal}
        onClose={() => setInspectedDealId(null)}
      />

      {/* Minimal Floating Trolley Bar */}
      {totalTrolleyUnits > 0 && (
        <div className="fixed bottom-16 md:bottom-5 inset-x-0 z-30 px-4 pointer-events-none">
          <div className="max-w-md mx-auto h-12 px-4 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 border border-zinc-800 dark:border-zinc-200 flex items-center justify-between gap-3 pointer-events-auto">
            <span className="text-[13px] font-medium tabular-nums">
              {totalTrolleyUnits} {totalTrolleyUnits === 1 ? "item" : "items"} in
              trolley
            </span>

            <Link
              href="/trolley"
              className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-white dark:text-zinc-900 hover:opacity-85"
            >
              <span>View Trolley</span>
              <ArrowRight className="w-4 h-4 stroke-[1.5]" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
