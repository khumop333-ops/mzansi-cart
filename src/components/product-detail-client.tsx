"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Bell, Check, Plus } from "lucide-react";
import type { ProductDetailResponse } from "@/lib/catalog-queries";
import { ProductIllustration } from "@/components/product-illustration";
import { PriceHistoryChart } from "@/components/price-history-chart";
import { useShopper } from "@/context/shopper-context";
import { cn, formatSpecialExpiry, formatZar } from "@/lib/format";

export function ProductDetailClient({
  initialDetail,
}: {
  initialDetail: ProductDetailResponse;
}) {
  const {
    availableStores,
    activeLoyaltyCards,
    hydrated,
    trolley,
    addToTrolley,
    setItemStoreChoice,
    setStoresModalOpen,
  } = useShopper();

  const [detail, setDetail] = useState<ProductDetailResponse>(initialDetail);
  const [targetPriceRands, setTargetPriceRands] = useState<string>(() => {
    const lowest = initialDetail.availableOffers[0]?.effectiveUnitCents ?? 4500;
    return ((lowest * 0.9) / 100).toFixed(2);
  });
  const [alertEmail, setAlertEmail] = useState<string>("");
  const [alertStatus, setAlertStatus] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");

  useEffect(() => {
    if (!hydrated) return;
    const params = new URLSearchParams({
      availableStores: availableStores.join(","),
      loyaltyCards: activeLoyaltyCards.join(","),
    });

    fetch(`/api/products/${initialDetail.product.id}?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(res.statusText)))
      .then((data: ProductDetailResponse) => setDetail(data))
      .catch(() => undefined);
  }, [
    hydrated,
    availableStores,
    activeLoyaltyCards,
    initialDetail.product.id,
  ]);

  const trolleyItem = trolley.find((t) => t.productId === detail.product.id);
  const bestAvailable = detail.availableOffers[0] ?? null;

  const handleCreateAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number.parseFloat(targetPriceRands);
    if (!Number.isFinite(numeric) || numeric <= 0) return;

    setAlertStatus("saving");
    try {
      const res = await fetch("/api/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: detail.product.id,
          targetPriceRands: numeric,
          contactEmail: alertEmail.trim() || undefined,
        }),
      });
      setAlertStatus(res.ok ? "saved" : "error");
    } catch {
      setAlertStatus("error");
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 pb-28 md:pb-16 space-y-5">
      <Link
        href="/"
        className="inline-flex items-center gap-1 text-[12px] font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
      >
        <ArrowLeft className="w-3.5 h-3.5 stroke-[1.5]" />
        <span>Back to Specials</span>
      </Link>

      {/* Product Summary Card */}
      <section className="rounded-xl bg-white dark:bg-[#18181B] border border-zinc-200 dark:border-zinc-800 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <ProductIllustration
            imageUrl={detail.product.imageUrl}
            aisleSlug={detail.product.aisleSlug}
            brand={detail.product.brand}
            size="lg"
          />
          <div className="min-w-0">
            <h1 className="text-[18px] font-semibold text-zinc-900 dark:text-zinc-100 leading-snug">
              {detail.product.canonicalName}
            </h1>
            <div className="mt-1 flex items-center flex-wrap gap-x-2 gap-y-0.5 text-[13px] text-zinc-500 dark:text-zinc-400 tabular-nums">
              <span>{detail.product.brand}</span>
              <span>·</span>
              <span>{detail.product.packSize}</span>
              {bestAvailable && (
                <>
                  <span>·</span>
                  <span>{bestAvailable.unitPrice.formatted}</span>
                </>
              )}
              {detail.product.barcode && (
                <>
                  <span>·</span>
                  <span className="font-mono text-[12px]">
                    {detail.product.barcode}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {bestAvailable && (
          <div className="sm:text-right shrink-0 tabular-nums">
            <div className="text-[12px] text-zinc-500 dark:text-zinc-400 flex sm:justify-end items-center gap-1.5">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: bestAvailable.retailer.brandColor }}
              />
              <span>{bestAvailable.retailer.name}</span>
            </div>
            <div className="text-[22px] font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5">
              {formatZar(bestAvailable.effectiveUnitCents)}
            </div>
          </div>
        )}
      </section>

      {/* Store Comparison List */}
      <section className="rounded-xl bg-white dark:bg-[#18181B] border border-zinc-200 dark:border-zinc-800 overflow-hidden">
        <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2">
          <h2 className="text-[14px] font-semibold text-zinc-900 dark:text-zinc-100">
            Selected stores ({detail.availableOffers.length})
          </h2>
          <button
            type="button"
            onClick={() => setStoresModalOpen(true)}
            className="text-[12px] font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 underline underline-offset-4 cursor-pointer"
          >
            Edit stores
          </button>
        </div>

        <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {detail.availableOffers.map((offer, idx) => {
            const expiry = formatSpecialExpiry(offer.validUntil);
            const isChosenInTrolley =
              trolleyItem?.selectedRetailerSlug === offer.retailer.slug;

            return (
              <div
                key={offer.retailer.slug}
                className="px-4 py-3.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: offer.retailer.brandColor }}
                  />
                  <div className="min-w-0">
                    <div className="text-[14px] font-medium text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                      <span>{offer.retailer.name}</span>
                      {idx === 0 && (
                        <span className="text-[11px] font-medium text-[#15803D] dark:text-emerald-400">
                          Lowest
                        </span>
                      )}
                    </div>
                    <div className="text-[12px] text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5 flex-wrap">
                      <span>
                        {offer.usedLoyaltyCard
                          ? `${offer.retailer.loyaltyProgramName} price`
                          : offer.isSpecial
                          ? offer.appliedPromo ?? "Special"
                          : "Shelf price"}
                      </span>
                      {expiry && !expiry.expired && (
                        <>
                          <span>·</span>
                          <span>{expiry.label}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0 tabular-nums">
                  <div className="text-right">
                    <div className="text-[15px] font-semibold text-zinc-900 dark:text-zinc-100">
                      {formatZar(offer.effectiveUnitCents)}
                    </div>
                    {offer.regularPriceCents > offer.effectiveUnitCents && (
                      <div className="text-[11px] text-zinc-400 line-through">
                        {formatZar(offer.regularPriceCents)}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (!trolleyItem) {
                        addToTrolley(detail.product.id, offer.retailer.slug);
                      } else {
                        setItemStoreChoice(
                          detail.product.id,
                          offer.retailer.slug
                        );
                      }
                    }}
                    className={cn(
                      "h-8 px-3 rounded-lg text-[12px] font-medium inline-flex items-center gap-1 transition-colors cursor-pointer",
                      isChosenInTrolley
                        ? "bg-[#15803D] text-white"
                        : "border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                    )}
                  >
                    {isChosenInTrolley ? (
                      <>
                        <Check className="w-3.5 h-3.5 stroke-[1.75]" />
                        <span>Selected</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5 stroke-[1.5]" />
                        <span>Select</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {detail.otherChainOffers.length > 0 && (
          <div className="px-4 py-3 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-zinc-500 tabular-nums">
            <span>Other stores:</span>
            {detail.otherChainOffers.map((other) => (
              <span key={other.retailer.slug}>
                {other.retailer.name} {formatZar(other.effectiveUnitCents)}
              </span>
            ))}
          </div>
        )}
      </section>

      {/* 90-Day Price History Chart */}
      <section className="rounded-xl bg-white dark:bg-[#18181B] border border-zinc-200 dark:border-zinc-800 p-4 space-y-3">
        <h2 className="text-[14px] font-semibold text-zinc-900 dark:text-zinc-100">
          90-day price history
        </h2>
        <PriceHistoryChart
          series={detail.historySeries}
          preferredSlugs={availableStores}
        />
      </section>

      {/* Price Drop Alert */}
      <section className="rounded-xl bg-white dark:bg-[#18181B] border border-zinc-200 dark:border-zinc-800 p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 stroke-[1.5] text-zinc-500" />
          <h2 className="text-[14px] font-semibold text-zinc-900 dark:text-zinc-100">
            Price alert
          </h2>
        </div>

        <form
          onSubmit={handleCreateAlert}
          className="grid grid-cols-1 sm:grid-cols-3 gap-2"
        >
          <label className="h-9 flex items-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-3 text-[13px] tabular-nums">
            <span className="text-zinc-500 mr-1.5">R</span>
            <input
              type="number"
              step="0.01"
              min="1"
              required
              value={targetPriceRands}
              onChange={(e) => setTargetPriceRands(e.target.value)}
              className="w-full bg-transparent font-medium text-zinc-900 dark:text-zinc-100 focus:outline-none"
            />
          </label>

          <input
            type="email"
            placeholder="Email (optional)"
            value={alertEmail}
            onChange={(e) => setAlertEmail(e.target.value)}
            className="h-9 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-3 text-[13px] text-zinc-900 dark:text-zinc-100 focus:outline-none"
          />

          <button
            type="submit"
            disabled={alertStatus === "saving"}
            className="h-9 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 font-medium text-[13px] px-4 transition-colors cursor-pointer"
          >
            {alertStatus === "saving"
              ? "Saving..."
              : alertStatus === "saved"
              ? "Alert active"
              : "Set alert"}
          </button>
        </form>
      </section>
    </div>
  );
}
