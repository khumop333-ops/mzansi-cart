"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CreditCard,
  Loader2,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Store,
  Trash2,
  Wand2,
} from "lucide-react";
import type { StoreCheckoutPlan } from "@/lib/pricing-engine";
import { ProductIllustration } from "@/components/product-illustration";
import { useShopper } from "@/context/shopper-context";
import { DEFAULT_AVAILABLE_STORES, RETAILER_CATALOG } from "@/lib/constants";
import { cn, formatZar } from "@/lib/format";

export default function TrolleyPage() {
  const {
    trolley,
    availableStores,
    setAvailableStores,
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
    setLoyaltyDrawerOpen,
    openScannerModal,
    walletCards,
  } = useShopper();

  const [plan, setPlan] = useState<StoreCheckoutPlan | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [loadingSample, setLoadingSample] = useState<boolean>(false);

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

  const selectedStoreMetas = RETAILER_CATALOG.filter((r) =>
    availableStores.includes(r.slug)
  );

  const isShopriteBoxerOnly =
    availableStores.length === 2 &&
    availableStores.includes("shoprite") &&
    availableStores.includes("boxer");

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-5 py-5 pb-28 md:pb-16 space-y-5">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Continue browsing aisles &amp; specials
          </Link>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            My Trolley &amp; Per-Item Store Chooser
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Choose which available store to buy each item from, or let MzansiCart
            auto-pick the cheapest available store.
          </p>
        </div>

        {trolley.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={autoPickCheapestForAll}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              <Wand2 className="w-3.5 h-3.5" />
              Auto-Pick Cheapest Available
            </button>
            <button
              type="button"
              onClick={clearTrolley}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear
            </button>
          </div>
        )}
      </div>

      {/* Active Available Stores Bar */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-700 dark:text-slate-200">
            <Store className="w-4 h-4 text-emerald-600" />
            Available Stores:
          </span>
          {selectedStoreMetas.map((store) => (
            <span
              key={store.slug}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold text-white"
              style={{ backgroundColor: store.brandColor }}
            >
              {store.name}
            </span>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() =>
              setAvailableStores(
                isShopriteBoxerOnly
                  ? DEFAULT_AVAILABLE_STORES
                  : ["shoprite", "boxer"]
              )
            }
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-500 cursor-pointer"
          >
            {isShopriteBoxerOnly
              ? "Show All 6 Chains"
              : "Test Shoprite + Boxer Only"}
          </button>
          <button
            type="button"
            onClick={() => setStoresModalOpen(true)}
            className="px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-bold hover:opacity-90 cursor-pointer"
          >
            Edit Stores
          </button>
          <button
            type="button"
            onClick={() =>
              walletCards.length > 0
                ? setLoyaltyDrawerOpen(true)
                : openScannerModal(null)
            }
            className="px-3 py-1.5 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 text-xs font-bold inline-flex items-center gap-1.5 hover:border-amber-500 cursor-pointer"
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>
              {walletCards.length > 0
                ? `Wallet (${walletCards.length})`
                : "Scan Card"}
            </span>
          </button>
        </div>
      </section>

      {/* Empty State */}
      {trolley.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
            <ShoppingBag className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Your trolley is empty
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto mt-1">
              Add specials from the supermarket aisles, or load our sample
              Shoprite + Boxer month-end trolley to test per-item store splitting
              right away.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <Link
              href="/"
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs"
            >
              Browse Specials &amp; Aisles
            </Link>
            <button
              type="button"
              onClick={handleLoadSampleTrolley}
              disabled={loadingSample}
              className="px-5 py-2.5 rounded-xl border border-emerald-500 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {loadingSample ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              Load Sample Shoprite + Boxer Trolley
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          {/* Left 2 Columns: Per-Item Store Assignment Cards */}
          <div className="lg:col-span-2 space-y-3">
            {loading && !plan && (
              <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                <span>Calculating best store prices across your trolley...</span>
              </div>
            )}

            {plan?.assignedItems.map((assigned) => {
              const rawItem = trolley.find(
                (t) => t.productId === assigned.product.id
              );
              const isManualChoice = Boolean(rawItem?.selectedRetailerSlug);

              return (
                <article
                  key={assigned.product.id}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <ProductIllustration
                        imageUrl={assigned.product.imageUrl}
                        aisleSlug={assigned.product.aisleSlug}
                        brand={assigned.product.brand}
                        packSize={assigned.product.packSize}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-600 dark:text-slate-300">
                            {assigned.product.aisleName}
                          </span>
                          {assigned.isSpecial && (
                            <span className="px-2 py-0.5 rounded-md bg-rose-100 dark:bg-rose-950/70 text-[10px] font-extrabold text-rose-700 dark:text-rose-300">
                              {assigned.promoApplied ?? "SPECIAL"}
                            </span>
                          )}
                        </div>
                        <Link
                          href={`/product/${assigned.product.id}`}
                          className="font-bold text-sm text-slate-900 dark:text-white hover:text-emerald-600 block mt-1"
                        >
                          {assigned.product.canonicalName}
                        </Link>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {assigned.product.packSize} •{" "}
                          {formatZar(assigned.unitPriceCents)} each
                        </div>
                      </div>
                    </div>

                    {/* Quantity Stepper & Line Price */}
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <div className="text-base font-extrabold text-slate-900 dark:text-white">
                        {formatZar(assigned.lineTotalCents)}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => decrementItem(assigned.product.id)}
                          className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-7 text-center text-xs font-extrabold">
                          {assigned.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => incrementItem(assigned.product.id)}
                          className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeFromTrolley(assigned.product.id)}
                          className="w-7 h-7 rounded-lg text-slate-400 hover:text-rose-600 flex items-center justify-center ml-1"
                          aria-label="Remove item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Store Chooser Pills Across User's Available Stores */}
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80">
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-2">
                      <span>
                        Buy this item from:{" "}
                        <strong className="text-slate-800 dark:text-slate-200">
                          {assigned.chosenRetailer.name}
                        </strong>{" "}
                        {isManualChoice ? "(Your pick)" : "(Auto-cheapest)"}
                      </span>
                      {isManualChoice && (
                        <button
                          type="button"
                          onClick={() =>
                            setItemStoreChoice(assigned.product.id, null)
                          }
                          className="text-emerald-600 dark:text-emerald-400 font-semibold hover:underline"
                        >
                          Reset to Auto
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {assigned.availableOptions.map((opt) => {
                        return (
                          <button
                            key={opt.retailer.slug}
                            type="button"
                            onClick={() =>
                              setItemStoreChoice(
                                assigned.product.id,
                                opt.retailer.slug
                              )
                            }
                            className={cn(
                              "flex items-center justify-between gap-2 p-2.5 rounded-xl border text-left transition-all cursor-pointer",
                              opt.isSelected
                                ? "border-emerald-600 bg-emerald-50/80 dark:bg-emerald-950/40 ring-1 ring-emerald-500/50"
                                : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                            )}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className="w-5 h-5 rounded-md flex items-center justify-center text-white text-[10px] font-extrabold shrink-0"
                                style={{
                                  backgroundColor: opt.retailer.brandColor,
                                }}
                              >
                                {opt.isSelected ? (
                                  <Check className="w-3 h-3 stroke-[3]" />
                                ) : (
                                  opt.retailer.name.slice(0, 1)
                                )}
                              </span>
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1">
                                  <span className="truncate">
                                    {opt.retailer.name}
                                  </span>
                                  {opt.isCheapest && (
                                    <span className="px-1 py-0.2 rounded bg-emerald-600 text-white text-[9px] font-extrabold">
                                      LOWEST
                                    </span>
                                  )}
                                </div>
                                <div className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1 truncate">
                                  {opt.usedLoyaltyCard && (
                                    <CreditCard className="w-2.5 h-2.5 text-amber-600 shrink-0" />
                                  )}
                                  <span>
                                    {opt.appliedPromo ?? "Regular shelf price"}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                                {formatZar(opt.lineTotalCents)}
                              </div>
                              {opt.diffVsCheapestCents > 0 ? (
                                <div className="text-[10px] text-slate-400">
                                  +{formatZar(opt.diffVsCheapestCents)}
                                </div>
                              ) : (
                                <div className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                                  Best price
                                </div>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </article>
              );
            })}

            {plan && plan.unfulfilledItems.length > 0 && (
              <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-4 text-xs text-amber-900 dark:text-amber-200">
                <strong>Note:</strong> {plan.unfulfilledItems.length} item(s) in
                your trolley are not stocked at your currently selected stores (
                {plan.unfulfilledItems.map((u) => u.canonicalName).join(", ")}).
                Click <strong>Edit Stores</strong> to enable more retailers.
              </div>
            )}
          </div>

          {/* Right Column: Trolley Split Summary & Single-Store Comparison */}
          {plan && (
            <aside className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-sm lg:sticky lg:top-28">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  Trolley Breakdown
                </span>
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  {plan.storeLists.length}{" "}
                  {plan.storeLists.length === 1 ? "Store" : "Stores"} Selected
                </h2>
              </div>

              {/* Per-Store Mini Subtotals */}
              <div className="space-y-2">
                {plan.storeLists.map((list) => (
                  <div
                    key={list.retailer.slug}
                    className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: list.retailer.brandColor }}
                      />
                      <span className="font-bold text-slate-800 dark:text-slate-100">
                        {list.retailer.name}
                      </span>
                      <span className="text-slate-400">
                        ({list.itemCount}{" "}
                        {list.itemCount === 1 ? "item" : "items"})
                      </span>
                    </div>
                    <span className="font-extrabold text-slate-900 dark:text-white">
                      {formatZar(list.subtotalCents)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Grand Total & Specials Savings */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Regular Shelf Total</span>
                  <span className="line-through">
                    {formatZar(plan.assignedTrolleyRegularTotalCents)}
                  </span>
                </div>
                {plan.assignedTrolleySavingsVsRegularCents > 0 && (
                  <div className="flex items-center justify-between text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    <span>Specials &amp; Loyalty Savings</span>
                    <span>
                      -{formatZar(plan.assignedTrolleySavingsVsRegularCents)}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between pt-1">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    Assigned Trolley Total
                  </span>
                  <span className="text-xl font-extrabold text-slate-900 dark:text-white">
                    {formatZar(plan.assignedTrolleyTotalCents)}
                  </span>
                </div>
              </div>

              {plan.extraSavingsIfOptimalCents > 0 && (
                <button
                  type="button"
                  onClick={autoPickCheapestForAll}
                  className="w-full p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-left text-xs text-amber-900 dark:text-amber-200 cursor-pointer hover:bg-amber-100/70"
                >
                  <strong>Tip:</strong> Save an extra{" "}
                  <strong>{formatZar(plan.extraSavingsIfOptimalCents)}</strong>{" "}
                  by tapping here to auto-pick the cheapest available store on
                  every item.
                </button>
              )}

              {/* Single-Store Comparison Across Available Stores */}
              {plan.singleStoreTotals.length > 0 && (
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Single-Store Comparison (Available Stores)
                  </div>
                  {plan.singleStoreTotals.slice(0, 4).map((single) => (
                    <div
                      key={single.retailer.slug}
                      className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300"
                    >
                      <span className="truncate">
                        All at <strong>{single.retailer.name}</strong>
                        {!single.canFulfillAll && (
                          <span className="text-[10px] text-amber-600 ml-1">
                            ({single.coveredItemsCount}/
                            {single.coveredItemsCount + single.missingItemsCount}{" "}
                            stocked)
                          </span>
                        )}
                      </span>
                      <span className="font-semibold shrink-0">
                        {formatZar(single.totalCents)}
                      </span>
                    </div>
                  ))}
                  {plan.savingsVsBestSingleStoreCents > 0 && (
                    <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                      Splitting stores saves an extra{" "}
                      {formatZar(plan.savingsVsBestSingleStoreCents)} vs buying
                      everything at one store!
                    </p>
                  )}
                </div>
              )}

              <Link
                href="/checkout"
                className="w-full py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-md transition-colors"
              >
                <span>Proceed to Checkout / Store Lists</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </aside>
          )}
        </div>
      )}
    </div>
  );
}
