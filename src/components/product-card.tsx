"use client";

import React from "react";
import Link from "next/link";
import {
  Clock,
  CreditCard,
  LineChart,
  Minus,
  Plus,
  Sparkles,
  Tag,
} from "lucide-react";
import type { RankedProductDeal } from "@/lib/pricing-engine";
import { ProductIllustration } from "@/components/product-illustration";
import { useShopper } from "@/context/shopper-context";
import { cn, formatSpecialExpiry, formatZar } from "@/lib/format";

export function ProductCard({ deal }: { deal: RankedProductDeal }) {
  const {
    trolley,
    addToTrolley,
    incrementItem,
    decrementItem,
    setItemStoreChoice,
  } = useShopper();

  const { product, availableOffers, bestOffer, hasActiveSpecial, maxDiscountPercent } =
    deal;

  if (!bestOffer) return null;

  const trolleyEntry = trolley.find((i) => i.productId === product.id);
  const qty = trolleyEntry?.quantity ?? 0;

  const expiry = formatSpecialExpiry(bestOffer.validUntil);
  const showStrikeRegular =
    bestOffer.regularPriceCents > bestOffer.effectiveUnitCents;

  return (
    <article
      className={cn(
        "group relative flex flex-col justify-between rounded-2xl bg-white dark:bg-slate-900 border transition-all overflow-hidden",
        hasActiveSpecial
          ? "border-emerald-200/90 dark:border-emerald-800/60 shadow-xs hover:shadow-md hover:border-emerald-400 dark:hover:border-emerald-600"
          : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
      )}
    >
      {/* Top Specials Ribbon */}
      <div className="px-3.5 pt-3 pb-1 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 flex-wrap">
          {hasActiveSpecial ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-600 text-white text-[11px] font-extrabold tracking-tight">
              <Tag className="w-3 h-3" />
              {maxDiscountPercent > 0
                ? `${maxDiscountPercent}% OFF`
                : "ON SPECIAL"}
            </span>
          ) : (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-[10px] font-semibold">
              Regular Price
            </span>
          )}

          {bestOffer.multiBuyRule && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/80 text-amber-900 dark:text-amber-300 text-[10px] font-bold">
              {bestOffer.multiBuyRule.qty} for{" "}
              {formatZar(bestOffer.multiBuyRule.totalCents)}
            </span>
          )}

          {product.isCombo && (
            <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950/70 text-purple-800 dark:text-purple-300 text-[10px] font-bold">
              <Sparkles className="w-2.5 h-2.5" />
              COMBO
            </span>
          )}
        </div>

        {expiry && !expiry.expired && (
          <span
            className={cn(
              "inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full",
              expiry.urgent
                ? "bg-amber-100 text-amber-900 dark:bg-amber-950/80 dark:text-amber-300"
                : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
            )}
          >
            <Clock className="w-2.5 h-2.5" />
            {expiry.label}
          </span>
        )}
      </div>

      {/* Main Product Info */}
      <div className="px-3.5 py-2 flex items-start gap-3">
        <Link href={`/product/${product.id}`} className="shrink-0">
          <ProductIllustration
            imageUrl={product.imageUrl}
            aisleSlug={product.aisleSlug}
            brand={product.brand}
            packSize={product.packSize}
            size="md"
          />
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 truncate">
              {product.aisleName}
            </span>
            <Link
              href={`/product/${product.id}`}
              className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 shrink-0"
              title="View 90-day price history"
            >
              <LineChart className="w-3 h-3" />
              <span>History</span>
            </Link>
          </div>

          <Link
            href={`/product/${product.id}`}
            className="block font-bold text-sm text-slate-900 dark:text-white leading-snug hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors line-clamp-2 mt-0.5"
          >
            {product.canonicalName}
          </Link>

          <div className="mt-1 flex items-center flex-wrap gap-x-2 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="font-medium text-slate-700 dark:text-slate-300">
              {product.packSize}
            </span>
            <span>•</span>
            <span>{bestOffer.unitPrice.formatted}</span>
          </div>
        </div>
      </div>

      {/* Best Available Store Price Highlight */}
      <div className="mx-3.5 my-1.5 p-2.5 rounded-xl bg-emerald-50/75 dark:bg-emerald-950/35 border border-emerald-200/70 dark:border-emerald-800/50 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-extrabold uppercase tracking-wider">
              LOWEST
            </span>
            <span
              className="text-xs font-extrabold truncate"
              style={{ color: bestOffer.retailer.brandColor }}
            >
              {bestOffer.retailer.name}
            </span>
            {bestOffer.usedLoyaltyCard && (
              <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                <CreditCard className="w-2.5 h-2.5 text-amber-600" />
                {bestOffer.retailer.loyaltyProgramName}
              </span>
            )}
          </div>
          {bestOffer.savingsVsRegularCents > 0 && (
            <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5">
              Save {formatZar(bestOffer.savingsVsRegularCents)} vs shelf price
            </div>
          )}
        </div>

        <div className="text-right shrink-0">
          <div className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-none">
            {formatZar(bestOffer.effectiveUnitCents)}
          </div>
          {showStrikeRegular && (
            <div className="text-[11px] text-slate-400 line-through mt-0.5">
              {formatZar(bestOffer.regularPriceCents)}
            </div>
          )}
        </div>
      </div>

      {/* Side-by-Side Available Stores Comparison Rows */}
      <div className="px-3.5 py-1.5 space-y-1">
        {availableOffers.slice(0, 4).map((offer, idx) => {
          const isPickedForItem =
            trolleyEntry?.selectedRetailerSlug === offer.retailer.slug;
          return (
            <button
              key={offer.retailer.slug}
              type="button"
              onClick={() => {
                if (qty === 0) {
                  addToTrolley(product.id, offer.retailer.slug);
                } else {
                  setItemStoreChoice(
                    product.id,
                    isPickedForItem ? null : offer.retailer.slug
                  );
                }
              }}
              className={cn(
                "w-full flex items-center justify-between gap-2 px-2 py-1 rounded-lg text-xs transition-colors",
                isPickedForItem
                  ? "bg-slate-900 text-white dark:bg-emerald-700"
                  : "hover:bg-slate-100 dark:hover:bg-slate-800/80 text-slate-700 dark:text-slate-300"
              )}
              title={`Buy from ${offer.retailer.name} at ${formatZar(offer.effectiveUnitCents)}`}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: offer.retailer.brandColor }}
                />
                <span className="font-semibold truncate">
                  {offer.retailer.name}
                </span>
                {offer.isSpecial && (
                  <span
                    className={cn(
                      "text-[9px] font-bold px-1.5 py-0.2 rounded",
                      isPickedForItem
                        ? "bg-white/20 text-white"
                        : "bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300"
                    )}
                  >
                    {offer.appliedPromo ?? "SPECIAL"}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {idx === 0 && !isPickedForItem && (
                  <span className="text-[9px] font-extrabold text-emerald-600 dark:text-emerald-400">
                    BEST
                  </span>
                )}
                <span className="font-bold">
                  {formatZar(offer.effectiveUnitCents)}
                </span>
              </div>
            </button>
          );
        })}

        {availableOffers.length > 4 && (
          <Link
            href={`/product/${product.id}`}
            className="block text-center text-[11px] font-semibold text-slate-500 hover:text-emerald-600 dark:text-slate-400 py-0.5"
          >
            +{availableOffers.length - 4} more available{" "}
            {availableOffers.length - 4 === 1 ? "store" : "stores"}
          </Link>
        )}
      </div>

      {/* Add to Trolley Action Footer */}
      <div className="p-3.5 pt-2 mt-auto">
        {qty === 0 ? (
          <button
            type="button"
            onClick={() => addToTrolley(product.id, null)}
            className="w-full py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-emerald-600 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Add to Trolley</span>
          </button>
        ) : (
          <div className="flex items-center justify-between gap-2 p-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700">
            <button
              type="button"
              onClick={() => decrementItem(product.id)}
              className="w-8 h-8 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-white flex items-center justify-center shadow-2xs hover:bg-slate-100"
              aria-label="Decrease quantity"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>

            <div className="text-center min-w-0">
              <div className="text-xs font-extrabold text-emerald-900 dark:text-emerald-200 leading-none">
                {qty} in Trolley
              </div>
              <div className="text-[10px] text-emerald-700 dark:text-emerald-400 truncate mt-0.5">
                {trolleyEntry?.selectedRetailerSlug
                  ? `Store: ${
                      availableOffers.find(
                        (o) =>
                          o.retailer.slug === trolleyEntry.selectedRetailerSlug
                      )?.retailer.name ?? trolleyEntry.selectedRetailerSlug
                    }`
                  : `Auto: ${bestOffer.retailer.name}`}
              </div>
            </div>

            <button
              type="button"
              onClick={() => incrementItem(product.id)}
              className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shadow-2xs hover:bg-emerald-700"
              aria-label="Increase quantity"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
