"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  Loader2,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import type { StoreCheckoutPlan } from "@/lib/pricing-engine";
import { useShopper } from "@/context/shopper-context";
import { formatZar } from "@/lib/format";

export default function TrolleyPage() {
  const {
    trolley,
    availableStores,
    activeLoyaltyCards,
    hydrated,
    incrementItem,
    decrementItem,
    removeFromTrolley,
    setItemStoreChoice,
    autoPickCheapestForAll,
    replaceTrolley,
    clearTrolley,
    setStoresModalOpen,
  } = useShopper();

  const [plan, setPlan] = useState<StoreCheckoutPlan | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [loadingSample, setLoadingSample] = useState<boolean>(false);
  const [showComparison, setShowComparison] = useState<boolean>(false);

  useEffect(() => {
    if (!hydrated) return;
    if (trolley.length === 0) {
      setPlan(null);
      return;
    }

    const controller = new AbortController();
    setLoading(true);

    fetch("/api/trolley/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: trolley,
        availableRetailerSlugs: availableStores,
        activeLoyaltyCards,
      }),
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : Promise.reject(res.statusText)))
      .then((data: { plan: StoreCheckoutPlan }) => {
        setPlan(data.plan);
      })
      .catch((err) => {
        if (err?.name !== "AbortError") {
          console.error("Failed to calculate trolley plan", err);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [hydrated, trolley, availableStores, activeLoyaltyCards]);

  const handleLoadSampleTrolley = async () => {
    setLoadingSample(true);
    try {
      const res = await fetch("/api/baskets/month-end-mzansi");
      if (res.ok) {
        const data = (await res.json()) as {
          basket: { availableRetailerSlugs: string[] };
          rawItems: {
            productId: string;
            quantity: number;
            selectedRetailerSlug: string | null;
          }[];
        };
        replaceTrolley(
          data.rawItems.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
            selectedRetailerSlug: i.selectedRetailerSlug,
          })),
          data.basket.availableRetailerSlugs
        );
      }
    } finally {
      setLoadingSample(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 pt-6 pb-36 md:pb-28 space-y-5">
      {/* Compact Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-baseline gap-2.5">
          <h1 className="text-[18px] font-semibold text-zinc-900 dark:text-zinc-100">
            Trolley
          </h1>
          {trolley.length > 0 && (
            <span className="text-[13px] text-zinc-500 dark:text-zinc-400 tabular-nums">
              {trolley.length} {trolley.length === 1 ? "item" : "items"}
            </span>
          )}
        </div>

        {trolley.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={autoPickCheapestForAll}
              className="h-8 px-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] hover:border-zinc-300 dark:hover:border-zinc-700 text-[12px] font-medium text-zinc-700 dark:text-zinc-300 cursor-pointer"
            >
              Auto-pick cheapest
            </button>
            <button
              type="button"
              onClick={clearTrolley}
              className="h-8 px-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] hover:text-rose-600 text-[12px] font-medium text-zinc-500 inline-flex items-center gap-1 cursor-pointer"
              aria-label="Clear trolley"
            >
              <Trash2 className="w-3.5 h-3.5 stroke-[1.5]" />
              <span className="hidden sm:inline">Clear</span>
            </button>
          </div>
        )}
      </div>

      {/* Empty State */}
      {trolley.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-[#18181B] border border-zinc-200 dark:border-zinc-800 p-10 text-center space-y-4">
          <ShoppingBag className="w-6 h-6 stroke-[1.5] text-zinc-400 mx-auto" />
          <div className="space-y-1">
            <h2 className="text-[15px] font-medium text-zinc-900 dark:text-zinc-100">
              Your trolley is empty
            </h2>
            <p className="text-[13px] text-zinc-500 dark:text-zinc-400">
              Add groceries to compare prices per store.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <Link
              href="/"
              className="h-9 px-4 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-[13px] font-medium inline-flex items-center"
            >
              Browse Specials
            </Link>
            <button
              type="button"
              onClick={handleLoadSampleTrolley}
              disabled={loadingSample}
              className="h-9 px-4 rounded-lg border border-zinc-200 dark:border-zinc-800 text-[13px] font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/60 inline-flex items-center gap-1.5 cursor-pointer"
            >
              {loadingSample && (
                <Loader2 className="w-3.5 h-3.5 stroke-[1.5] animate-spin" />
              )}
              <span>Load sample list</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {loading && !plan && (
            <div className="p-8 rounded-xl bg-white dark:bg-[#18181B] border border-zinc-200 dark:border-zinc-800 flex items-center justify-center gap-2 text-[13px] text-zinc-500">
              <Loader2 className="w-4 h-4 stroke-[1.5] animate-spin" />
              <span>Updating prices...</span>
            </div>
          )}

          {/* Clean Per-Item Rows with Compact Inline Store Selector Pill */}
          {plan && (
            <div className="rounded-xl bg-white dark:bg-[#18181B] border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-800">
              {plan.assignedItems.map((assigned) => {
                const rawItem = trolley.find(
                  (t) => t.productId === assigned.product.id
                );
                const selectValue =
                  rawItem?.selectedRetailerSlug ?? assigned.chosenRetailer.slug;

                return (
                  <div
                    key={assigned.product.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    {/* Left: Product Name + Pack Size */}
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/product/${assigned.product.id}`}
                        className="text-[15px] font-medium text-zinc-900 dark:text-zinc-100 hover:text-[#15803D] dark:hover:text-emerald-400 leading-snug block truncate"
                      >
                        {assigned.product.canonicalName}
                      </Link>
                      <div className="mt-0.5 flex items-center gap-2 text-[13px] text-zinc-500 dark:text-zinc-400 tabular-nums">
                        <span>{assigned.product.packSize}</span>
                        <span>·</span>
                        <span className="font-medium text-zinc-700 dark:text-zinc-300">
                          {formatZar(assigned.lineTotalCents)}
                        </span>
                      </div>
                    </div>

                    {/* Right: Inline Store Selector Pill + Compact Stepper */}
                    <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
                      {/* Compact Inline Store Picker Pill (e.g. Boxer · R48.00 ▾) */}
                      <div className="relative inline-flex items-center">
                        <span
                          className="w-2 h-2 rounded-full absolute left-2.5 pointer-events-none"
                          style={{
                            backgroundColor: assigned.chosenRetailer.brandColor,
                          }}
                        />
                        <select
                          value={selectValue}
                          onChange={(e) => {
                            const nextSlug = e.target.value;
                            setItemStoreChoice(
                              assigned.product.id,
                              nextSlug === "__auto__" ? null : nextSlug
                            );
                          }}
                          aria-label={`Choose store for ${assigned.product.canonicalName}`}
                          className="h-8 pl-6 pr-7 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 text-[12px] font-medium text-zinc-800 dark:text-zinc-200 tabular-nums appearance-none focus:outline-none focus:border-zinc-400 cursor-pointer"
                        >
                          {assigned.availableOptions.map((opt) => (
                            <option
                              key={opt.retailer.slug}
                              value={opt.retailer.slug}
                            >
                              {opt.retailer.name} ·{" "}
                              {formatZar(opt.lineTotalCents)}
                              {opt.isCheapest ? " (Lowest)" : ""}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-3.5 h-3.5 stroke-[1.5] text-zinc-400 absolute right-2 pointer-events-none" />
                      </div>

                      {/* Quantity Stepper */}
                      <div className="inline-flex items-center h-8 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 p-0.5 tabular-nums">
                        <button
                          type="button"
                          onClick={() => decrementItem(assigned.product.id)}
                          className="w-7 h-7 rounded-md hover:bg-white dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200 inline-flex items-center justify-center cursor-pointer"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3.5 h-3.5 stroke-[1.5]" />
                        </button>
                        <span className="w-6 text-center text-[13px] font-semibold text-zinc-900 dark:text-zinc-100">
                          {assigned.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => incrementItem(assigned.product.id)}
                          className="w-7 h-7 rounded-md hover:bg-white dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200 inline-flex items-center justify-center cursor-pointer"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3.5 h-3.5 stroke-[1.5]" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeFromTrolley(assigned.product.id)}
                        className="w-7 h-7 rounded-md text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 inline-flex items-center justify-center cursor-pointer"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-3.5 h-3.5 stroke-[1.5]" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Unstocked Notice */}
          {plan && plan.unfulfilledItems.length > 0 && (
            <div className="rounded-xl bg-white dark:bg-[#18181B] border border-zinc-200 dark:border-zinc-800 px-4 py-3 flex items-center justify-between gap-3 text-[12px] text-zinc-600 dark:text-zinc-400">
              <span>
                {plan.unfulfilledItems.length} item(s) unavailable in your
                selected stores.
              </span>
              <button
                type="button"
                onClick={() => setStoresModalOpen(true)}
                className="font-medium text-zinc-900 dark:text-zinc-100 underline underline-offset-4 cursor-pointer shrink-0"
              >
                Edit stores
              </button>
            </div>
          )}

          {/* Subtle Progressive Disclosure Store Breakdown / Single-Store Check */}
          {plan && plan.singleStoreTotals.length > 0 && (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowComparison((v) => !v)}
                className="text-[12px] text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 underline underline-offset-4 decoration-zinc-300 dark:decoration-zinc-700 cursor-pointer"
              >
                {showComparison
                  ? "Hide single-store comparison"
                  : `Compare single-store totals (${plan.storeLists.length} stores active)`}
              </button>

              {showComparison && (
                <div className="mt-2.5 rounded-xl bg-white dark:bg-[#18181B] border border-zinc-200 dark:border-zinc-800 p-3.5 space-y-2 text-[12px] tabular-nums">
                  {plan.singleStoreTotals.slice(0, 5).map((single) => (
                    <div
                      key={single.retailer.slug}
                      className="flex items-center justify-between text-zinc-600 dark:text-zinc-400"
                    >
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: single.retailer.brandColor }}
                        />
                        <span>All at {single.retailer.name}</span>
                        {!single.canFulfillAll && (
                          <span className="text-[11px] text-zinc-400">
                            ({single.coveredItemsCount}/
                            {single.coveredItemsCount + single.missingItemsCount})
                          </span>
                        )}
                      </span>
                      <span className="font-medium text-zinc-900 dark:text-zinc-100">
                        {formatZar(single.totalCents)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Sticky Minimal Bottom Summary Bar */}
      {plan && trolley.length > 0 && (
        <div className="fixed bottom-14 md:bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-[#09090B]/95 backdrop-blur-md border-t border-zinc-200 dark:border-zinc-800">
          <div className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
            <div className="tabular-nums">
              <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Total ({plan.storeLists.length}{" "}
                {plan.storeLists.length === 1 ? "store" : "stores"})
                {plan.assignedTrolleySavingsVsRegularCents > 0 && (
                  <span className="text-[#15803D] dark:text-emerald-400 ml-1.5">
                    · Save{" "}
                    {formatZar(plan.assignedTrolleySavingsVsRegularCents)}
                  </span>
                )}
              </div>
              <div className="text-[18px] font-semibold text-zinc-900 dark:text-zinc-100 leading-tight">
                {formatZar(plan.assignedTrolleyTotalCents)}
              </div>
            </div>

            <Link
              href="/checkout"
              className="h-10 px-4 rounded-lg bg-[#15803D] hover:bg-emerald-800 text-white text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors shrink-0"
            >
              <span>View Store Lists</span>
              <ArrowRight className="w-4 h-4 stroke-[1.5]" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
