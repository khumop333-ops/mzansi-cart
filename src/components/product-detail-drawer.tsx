"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight, Check, Minus, Plus, X } from "lucide-react";
import type { RankedProductDeal } from "@/lib/pricing-engine";
import { ProductIllustration } from "@/components/product-illustration";
import { useShopper } from "@/context/shopper-context";
import { cn, formatSpecialExpiry, formatZar } from "@/lib/format";

export function ProductDetailDrawer({
  deal,
  onClose,
}: {
  deal: RankedProductDeal | null;
  onClose: () => void;
}) {
  const {
    trolley,
    addToTrolley,
    incrementItem,
    decrementItem,
    setItemStoreChoice,
  } = useShopper();

  if (!deal || !deal.bestOffer) return null;

  const { product, availableOffers, bestOffer } = deal;
  const trolleyEntry = trolley.find((i) => i.productId === product.id);
  const qty = trolleyEntry?.quantity ?? 0;
  const expiry = formatSpecialExpiry(bestOffer.validUntil);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-drawer-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-white dark:bg-[#18181B] rounded-t-2xl sm:rounded-2xl border border-zinc-200 dark:border-zinc-800 max-h-[88vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <ProductIllustration
              imageUrl={product.imageUrl}
              aisleSlug={product.aisleSlug}
              brand={product.brand}
              size="md"
            />
            <div className="min-w-0">
              <h2
                id="product-drawer-title"
                className="text-[15px] font-semibold text-zinc-900 dark:text-zinc-100 leading-snug"
              >
                {product.canonicalName}
              </h2>
              <div className="mt-1 flex items-center flex-wrap gap-x-2 gap-y-0.5 text-[12px] text-zinc-500 dark:text-zinc-400 tabular-nums">
                <span>{product.packSize}</span>
                <span>·</span>
                <span>{bestOffer.unitPrice.formatted}</span>
                {product.barcode && (
                  <>
                    <span>·</span>
                    <span className="font-mono text-[11px]">
                      {product.barcode}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 inline-flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="Close product details"
          >
            <X className="w-4 h-4 stroke-[1.5]" />
          </button>
        </div>

        {/* Store Breakdown */}
        <div className="p-4 overflow-y-auto space-y-3">
          <div className="flex items-center justify-between text-[12px] text-zinc-500 dark:text-zinc-400">
            <span>Compare selected stores ({availableOffers.length})</span>
            {expiry && !expiry.expired && (
              <span className="tabular-nums">{expiry.label}</span>
            )}
          </div>

          <div className="divide-y divide-zinc-100 dark:divide-zinc-800 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
            {availableOffers.map((offer, idx) => {
              const isPicked =
                trolleyEntry?.selectedRetailerSlug === offer.retailer.slug ||
                (!trolleyEntry?.selectedRetailerSlug && idx === 0 && qty > 0);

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
                        trolleyEntry?.selectedRetailerSlug ===
                          offer.retailer.slug
                          ? null
                          : offer.retailer.slug
                      );
                    }
                  }}
                  className={cn(
                    "w-full px-3.5 py-3 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer",
                    isPicked
                      ? "bg-zinc-50 dark:bg-zinc-800/60"
                      : "bg-white dark:bg-[#18181B] hover:bg-zinc-50/70 dark:hover:bg-zinc-800/30"
                  )}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: offer.retailer.brandColor }}
                    />
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                        <span className="truncate">{offer.retailer.name}</span>
                        {idx === 0 && (
                          <span className="text-[11px] font-medium text-[#15803D] dark:text-emerald-400">
                            Lowest
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                        {offer.usedLoyaltyCard
                          ? `${offer.retailer.loyaltyProgramName} price`
                          : offer.isSpecial
                          ? offer.appliedPromo ?? "Special"
                          : "Shelf price"}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
                    <div className="text-right">
                      <div className="text-[14px] font-semibold text-zinc-900 dark:text-zinc-100">
                        {formatZar(offer.effectiveUnitCents)}
                      </div>
                      {offer.regularPriceCents > offer.effectiveUnitCents && (
                        <div className="text-[11px] text-zinc-400 line-through">
                          {formatZar(offer.regularPriceCents)}
                        </div>
                      )}
                    </div>
                    {isPicked && (
                      <Check className="w-4 h-4 stroke-[1.75] text-[#15803D] dark:text-emerald-400" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <Link
            href={`/product/${product.id}`}
            onClick={onClose}
            className="inline-flex items-center gap-1 text-[12px] font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 pt-1"
          >
            <span>90-day price history &amp; price alerts</span>
            <ArrowUpRight className="w-3.5 h-3.5 stroke-[1.5]" />
          </Link>
        </div>

        {/* Footer Action */}
        <div className="p-4 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3">
          <div className="tabular-nums">
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Best available ({bestOffer.retailer.name})
            </div>
            <div className="text-[18px] font-semibold text-zinc-900 dark:text-zinc-100">
              {formatZar(bestOffer.effectiveUnitCents)}
            </div>
          </div>

          {qty === 0 ? (
            <button
              type="button"
              onClick={() => addToTrolley(product.id, null)}
              className="h-9 px-4 rounded-lg bg-[#15803D] hover:bg-emerald-800 text-white text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[1.5]" />
              <span>Add to Trolley</span>
            </button>
          ) : (
            <div className="inline-flex items-center h-9 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 p-0.5 tabular-nums">
              <button
                type="button"
                onClick={() => decrementItem(product.id)}
                className="w-8 h-8 rounded-md hover:bg-white dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200 inline-flex items-center justify-center cursor-pointer"
                aria-label="Decrease quantity"
              >
                <Minus className="w-3.5 h-3.5 stroke-[1.5]" />
              </button>
              <span className="w-8 text-center text-[13px] font-semibold text-zinc-900 dark:text-zinc-100">
                {qty}
              </span>
              <button
                type="button"
                onClick={() => incrementItem(product.id)}
                className="w-8 h-8 rounded-md hover:bg-white dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200 inline-flex items-center justify-center cursor-pointer"
                aria-label="Increase quantity"
              >
                <Plus className="w-3.5 h-3.5 stroke-[1.5]" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
