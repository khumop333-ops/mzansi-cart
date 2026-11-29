"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bell,
  Check,
  Clock,
  CreditCard,
  LineChart,
  Plus,
  Store,
  Tag,
} from "lucide-react";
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

  const trolleyItem = trolley.find(
    (t) => t.productId === detail.product.id
  );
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
    <div className="max-w-4xl mx-auto px-3 sm:px-5 py-5 pb-28 md:pb-16 space-y-5">
      <Link
        href="/"
        className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Specials &amp; Supermarket Aisles
      </Link>

      {/* Product Hero Card */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 shadow-xs">
        <div className="flex items-start sm:items-center gap-4">
          <ProductIllustration
            imageUrl={detail.product.imageUrl}
            aisleSlug={detail.product.aisleSlug}
            brand={detail.product.brand}
            packSize={detail.product.packSize}
            size="lg"
          />
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 text-xs font-bold">
                {detail.product.aisleName}
              </span>
              <span className="text-xs text-slate-400 font-mono">
                EAN {detail.product.barcode}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white leading-tight">
              {detail.product.canonicalName}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Brand: <strong>{detail.product.brand}</strong> • Pack Size:{" "}
              <strong>{detail.product.packSize}</strong>
              {bestAvailable && ` • ${bestAvailable.unitPrice.formatted}`}
            </p>
          </div>
        </div>

        {bestAvailable && (
          <div className="w-full sm:w-auto rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-4 sm:text-right shrink-0">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Lowest in Your Stores ({bestAvailable.retailer.name})
            </div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-0.5">
              {formatZar(bestAvailable.effectiveUnitCents)}
            </div>
            {bestAvailable.regularPriceCents >
              bestAvailable.effectiveUnitCents && (
              <div className="text-xs text-slate-400 line-through">
                Regular {formatZar(bestAvailable.regularPriceCents)}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Cross-Store Price Matrix (Available Stores First) */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-xs">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Store className="w-4 h-4 text-emerald-600" />
              Prices Across Your Selected Stores (
              {detail.availableOffers.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tap any store to add this item assigned to that specific store.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setStoresModalOpen(true)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold hover:border-emerald-500 cursor-pointer"
          >
            Edit Available Stores
          </button>
        </div>

        <div className="space-y-2.5">
          {detail.availableOffers.map((offer, idx) => {
            const expiry = formatSpecialExpiry(offer.validUntil);
            const isChosenInTrolley =
              trolleyItem?.selectedRetailerSlug === offer.retailer.slug;

            return (
              <div
                key={offer.retailer.slug}
                className={cn(
                  "p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3",
                  idx === 0
                    ? "border-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/25"
                    : "border-slate-200 dark:border-slate-800"
                )}
              >
                <div className="flex items-center gap-3">
                  <span
                    className="w-10 h-10 rounded-xl text-white font-extrabold text-xs flex items-center justify-center shrink-0"
                    style={{ backgroundColor: offer.retailer.brandColor }}
                  >
                    {offer.retailer.name.slice(0, 2).toUpperCase()}
                  </span>
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-extrabold text-sm text-slate-900 dark:text-white">
                        {offer.retailer.name}
                      </span>
                      {idx === 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold">
                          LOWEST AVAILABLE
                        </span>
                      )}
                      {offer.isSpecial && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 text-[10px] font-extrabold">
                          <Tag className="w-2.5 h-2.5" />
                          {offer.appliedPromo ?? "SPECIAL"}
                        </span>
                      )}
                      {expiry && !expiry.expired && (
                        <span className="inline-flex items-center gap-1 text-[10px] text-amber-700 dark:text-amber-400 font-semibold">
                          <Clock className="w-2.5 h-2.5" />
                          {expiry.label}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-2 flex-wrap">
                      <span>{offer.unitPrice.formatted}</span>
                      {offer.usedLoyaltyCard && (
                        <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300 font-medium">
                          <CreditCard className="w-3 h-3" />
                          {offer.retailer.loyaltyProgramName} applied
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3">
                  <div className="text-right">
                    <div className="text-lg font-extrabold text-slate-900 dark:text-white">
                      {formatZar(offer.effectiveUnitCents)}
                    </div>
                    {offer.regularPriceCents > offer.effectiveUnitCents && (
                      <div className="text-[11px] text-slate-400 line-through">
                        Was {formatZar(offer.regularPriceCents)}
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
                      "px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer",
                      isChosenInTrolley
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-900 dark:bg-slate-800 hover:bg-emerald-600 text-white"
                    )}
                  >
                    {isChosenInTrolley ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Picked ({trolleyItem.quantity})</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" />
                        <span>Buy Here</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Non-Selected Chains Reference */}
        {detail.otherChainOffers.length > 0 && (
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="text-xs font-bold text-slate-400 mb-2">
              Excluded Stores (not in your &ldquo;Where can you shop?&rdquo;
              list):
            </div>
            <div className="flex flex-wrap gap-2">
              {detail.otherChainOffers.map((other) => (
                <span
                  key={other.retailer.slug}
                  className="px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800/70 text-xs text-slate-500 dark:text-slate-400"
                >
                  {other.retailer.name}:{" "}
                  <strong>{formatZar(other.effectiveUnitCents)}</strong>
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 90-Day Price History Chart */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3 shadow-xs">
        <div>
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <LineChart className="w-4 h-4 text-emerald-600" />
            90-Day Cross-Store Price History (ZAR)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Track weekly shelf prices and month-end promotional dips across South
            African chains. Dots indicate special/promotional weeks.
          </p>
        </div>

        <PriceHistoryChart
          series={detail.historySeries}
          preferredSlugs={availableStores}
        />
      </section>

      {/* Set Price Drop Alert */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3 shadow-xs">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-amber-500" />
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            Set a Price-Drop Alert
          </h2>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Get notified immediately when {detail.product.canonicalName} drops at
          or below your target ZAR price during weekly specials sweeps.
        </p>

        <form
          onSubmit={handleCreateAlert}
          className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
        >
          <label className="flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs">
            <span className="font-bold text-slate-500 mr-1.5">Target R</span>
            <input
              type="number"
              step="0.01"
              min="1"
              required
              value={targetPriceRands}
              onChange={(e) => setTargetPriceRands(e.target.value)}
              className="w-full bg-transparent font-bold text-slate-900 dark:text-white focus:outline-none"
            />
          </label>

          <input
            type="email"
            placeholder="Email for alert (optional)"
            value={alertEmail}
            onChange={(e) => setAlertEmail(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none"
          />

          <button
            type="submit"
            disabled={alertStatus === "saving"}
            className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2.5 px-4 transition-colors cursor-pointer"
          >
            {alertStatus === "saving"
              ? "Saving Alert..."
              : alertStatus === "saved"
              ? "Price Alert Active!"
              : "Set Price Alert"}
          </button>
        </form>
      </section>
    </div>
  );
}
