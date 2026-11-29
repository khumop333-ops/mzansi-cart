"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgePercent,
  BookOpen,
  Filter,
  Loader2,
  Search,
  ShoppingCart,
  SlidersHorizontal,
  Store,
  X,
} from "lucide-react";
import type { FlyerSpecial } from "@/db/schema";
import type {
  CatalogSortMode,
  RankedProductDeal,
  RetailerInfo,
} from "@/lib/pricing-engine";
import { AisleIconStrip } from "@/components/aisle-icon-strip";
import { ProductCard } from "@/components/product-card";
import { useShopper } from "@/context/shopper-context";
import {
  AISLE_DEFINITIONS,
  DEFAULT_AVAILABLE_STORES,
  RETAILER_CATALOG,
} from "@/lib/constants";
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
    setAvailableStores,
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

  // Hide age-restricted liquor items in "all-specials" unless 18+ verified or searching explicitly
  const visibleDeals = useMemo(() => {
    if (isAgeVerified || activeAisle === "liquor-beverages") {
      return deals;
    }
    return deals.filter((d) => d.product.aisleSlug !== "liquor-beverages");
  }, [deals, isAgeVerified, activeAisle]);

  const activeSpecialsCount = useMemo(
    () => visibleDeals.filter((d) => d.hasActiveSpecial).length,
    [visibleDeals]
  );

  const visibleFlyers = useMemo(
    () =>
      initialFlyers.filter((f) => availableStores.includes(f.retailer.slug)),
    [initialFlyers, availableStores]
  );

  const currentAisleMeta =
    AISLE_DEFINITIONS.find((a) => a.slug === activeAisle) ??
    AISLE_DEFINITIONS[0]!;

  const isShopriteBoxerOnly =
    availableStores.length === 2 &&
    availableStores.includes("shoprite") &&
    availableStores.includes("boxer");

  const selectedStoreLabels = RETAILER_CATALOG.filter((r) =>
    availableStores.includes(r.slug)
  )
    .map((r) => r.name)
    .join(", ");

  return (
    <div className="pb-28 md:pb-16">
      {/* Sticky Supermarket Aisle Strip */}
      <AisleIconStrip
        activeAisle={activeAisle}
        onSelectAisle={(slug) => setActiveAisle(slug)}
      />

      <div className="max-w-5xl mx-auto px-3 sm:px-5 pt-4 space-y-4">
        {/* Specials-First Orientation Banner + Quick Store Availability Filter */}
        <section className="rounded-3xl bg-gradient-to-br from-emerald-700 via-emerald-800 to-slate-900 text-white p-4 sm:p-6 shadow-md relative overflow-hidden">
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-xl">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[11px] font-extrabold uppercase tracking-wider">
                <BadgePercent className="w-3.5 h-3.5" />
                {region} Weekly Specials Live
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight leading-tight">
                {activeAisle === "all-specials"
                  ? "Weekly Specials & Supermarket Aisles"
                  : `${currentAisleMeta.name} Aisle`}
              </h1>
              <p className="text-xs sm:text-sm text-emerald-100/90 leading-relaxed">
                Showing{" "}
                <strong className="text-white">
                  {activeSpecialsCount} active specials
                </strong>{" "}
                across your selected stores:{" "}
                <span className="underline decoration-emerald-400/70 underline-offset-2 font-semibold text-white">
                  {selectedStoreLabels}
                </span>
                .
              </p>
            </div>

            <div className="flex flex-wrap sm:flex-col items-stretch gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (isShopriteBoxerOnly) {
                    setAvailableStores(DEFAULT_AVAILABLE_STORES);
                  } else {
                    setAvailableStores(["shoprite", "boxer"]);
                  }
                }}
                className={cn(
                  "px-3.5 py-2 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer",
                  isShopriteBoxerOnly
                    ? "bg-amber-400 text-slate-950 border-amber-300 shadow-sm"
                    : "bg-white/10 hover:bg-white/20 text-white border-white/25"
                )}
              >
                <Store className="w-3.5 h-3.5" />
                {isShopriteBoxerOnly
                  ? "Filtering: Shoprite + Boxer (Reset All)"
                  : "Quick Filter: Shoprite + Boxer Only"}
              </button>

              <button
                type="button"
                onClick={() => setStoresModalOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-white text-slate-900 hover:bg-emerald-50 text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-700" />
                Edit Available Stores ({availableStores.length})
              </button>
            </div>
          </div>

          {/* Regional Weekly Flyers Strip */}
          {visibleFlyers.length > 0 && activeAisle === "all-specials" && (
            <div className="mt-4 pt-3.5 border-t border-white/15">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-200 mb-2">
                <BookOpen className="w-3.5 h-3.5" />
                Active Weekly Catalogues &amp; Flyers ({visibleFlyers.length})
              </div>
              <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar">
                {visibleFlyers.map((flyer) => {
                  const exp = formatSpecialExpiry(flyer.validUntil);
                  return (
                    <div
                      key={flyer.id}
                      className="min-w-[235px] max-w-[270px] p-2.5 rounded-2xl bg-white/10 backdrop-blur-xs border border-white/15 shrink-0 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="px-1.5 py-0.5 rounded text-[10px] font-extrabold text-white"
                            style={{
                              backgroundColor: flyer.retailer.brandColor,
                            }}
                          >
                            {flyer.retailer.name}
                          </span>
                          <span className="text-[10px] text-emerald-200">
                            {flyer.region}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-white truncate mt-1">
                          {flyer.title}
                        </p>
                        {exp && (
                          <p className="text-[10px] text-amber-300 font-medium mt-0.5">
                            {exp.label}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Search + "On Special Only" Toggle + Sort Controls */}
        <section className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Tastic rice, Sunlight, beef stew, oil, Astros, Savanna..."
              className="w-full pl-10 pr-9 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 shadow-2xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* On Special Only Switch */}
            <button
              type="button"
              onClick={() => setSpecialsOnly((v) => !v)}
              className={cn(
                "px-3.5 py-2.5 rounded-2xl border text-xs font-bold inline-flex items-center gap-1.5 transition-all shrink-0 cursor-pointer",
                specialsOnly
                  ? "bg-rose-600 text-white border-rose-600 shadow-xs"
                  : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:border-rose-400"
              )}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>On Special Only</span>
            </button>

            {/* Sort Mode Selector */}
            <select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as CatalogSortMode)}
              aria-label="Sort products"
              className="px-3 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-emerald-500"
            >
              <option value="specials_first">Sort: Specials First</option>
              <option value="biggest_discount">Sort: Biggest % Off</option>
              <option value="cheapest">Sort: Lowest ZAR Price</option>
              <option value="unit_price">Sort: Best Unit Price</option>
            </select>
          </div>
        </section>

        {/* Results Count Header */}
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-1">
          <div className="flex items-center gap-2">
            <span>
              Showing{" "}
              <strong className="text-slate-900 dark:text-white">
                {visibleDeals.length}
              </strong>{" "}
              {visibleDeals.length === 1 ? "item" : "items"} in{" "}
              <strong className="text-slate-900 dark:text-white">
                {currentAisleMeta.name}
              </strong>
            </span>
            {loading && (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
            )}
          </div>
          {activeAisle !== "all-specials" && (
            <button
              type="button"
              onClick={() => setActiveAisle("all-specials")}
              className="font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
            >
              Back to All Specials
            </button>
          )}
        </div>

        {/* Product Comparison Grid */}
        {visibleDeals.length === 0 ? (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center space-y-3">
            <p className="text-base font-bold text-slate-900 dark:text-white">
              No matching groceries found across your selected stores
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Try clearing your search filter, turning off &ldquo;On Special
              Only&rdquo;, or enabling additional nearby stores.
            </p>
            <div className="flex items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSpecialsOnly(false);
                  setActiveAisle("all-specials");
                }}
                className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-emerald-600 text-white text-xs font-bold"
              >
                Reset Filters
              </button>
              <button
                type="button"
                onClick={() => setStoresModalOpen(true)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold"
              >
                Edit Stores
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {visibleDeals.map((deal) => (
              <ProductCard key={deal.product.id} deal={deal} />
            ))}
          </div>
        )}
      </div>

      {/* Floating Trolley Action Bar when items exist */}
      {totalTrolleyUnits > 0 && (
        <div className="fixed bottom-16 md:bottom-5 inset-x-0 z-30 px-3 pointer-events-none">
          <div className="max-w-lg mx-auto rounded-2xl bg-slate-900 dark:bg-emerald-700 text-white p-3 shadow-2xl border border-slate-700 dark:border-emerald-500 flex items-center justify-between gap-3 pointer-events-auto">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-emerald-600 dark:bg-slate-950 flex items-center justify-center font-extrabold text-sm shrink-0">
                {totalTrolleyUnits}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-extrabold truncate">
                  {totalTrolleyUnits}{" "}
                  {totalTrolleyUnits === 1 ? "item" : "items"} in your trolley
                </div>
                <div className="text-[11px] text-slate-300 dark:text-emerald-100 truncate">
                  Choose stores per item or generate store checklists
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <Link
                href="/trolley"
                className="px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold inline-flex items-center gap-1 transition-colors"
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                <span>Trolley</span>
              </Link>
              <Link
                href="/checkout"
                className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1 transition-colors"
              >
                <span>Store Lists</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
