"use client";

import React from "react";
import { Minus, Plus } from "lucide-react";
import type { RankedProductDeal } from "@/lib/pricing-engine";
import { ProductIllustration } from "@/components/product-illustration";
import { useShopper } from "@/context/shopper-context";
import { formatZar } from "@/lib/format";

export function ProductCard({
  deal,
  onInspect,
}: {
  deal: RankedProductDeal;
  onInspect: (deal: RankedProductDeal) => void;
}) {
  const { trolley, addToTrolley, incrementItem, decrementItem } = useShopper();

  const { product, availableOffers, bestOffer, hasActiveSpecial } = deal;
  if (!bestOffer) return null;

  const trolleyEntry = trolley.find((i) => i.productId === product.id);
  const qty = trolleyEntry?.quantity ?? 0;

  // Resolve displayed offer: user's chosen store if set, otherwise cheapest available
  const activeOffer =
    (trolleyEntry?.selectedRetailerSlug
      ? availableOffers.find(
          (o) => o.retailer.slug === trolleyEntry.selectedRetailerSlug
        )
      : null) ?? bestOffer;

  // Enforce strict 1 high-value signal max alongside active price + store name
  let singleSignal: string | null = null;
  if (activeOffer.savingsVsRegularCents > 0) {
    singleSignal = `Save ${formatZar(activeOffer.savingsVsRegularCents)}`;
  } else if (hasActiveSpecial) {
    singleSignal = "Special";
  }

  return (
    <article className="flex flex-col justify-between rounded-xl bg-white dark:bg-[#18181B] border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 p-4 transition-colors">
      {/* Tappable Product Identity Area -> Opens Detail Drawer */}
      <button
        type="button"
        onClick={() => onInspect(deal)}
        className="w-full flex items-start gap-3 text-left cursor-pointer group"
      >
        <ProductIllustration
          imageUrl={product.imageUrl}
          aisleSlug={product.aisleSlug}
          brand={product.brand}
          size="md"
        />

        <div className="min-w-0 flex-1">
          <h3 className="text-[15px] font-medium text-zinc-900 dark:text-zinc-100 leading-snug line-clamp-2 group-hover:text-[#15803D] dark:group-hover:text-emerald-400 transition-colors">
            {product.canonicalName}
          </h3>
          <p className="mt-0.5 text-[13px] text-zinc-500 dark:text-zinc-400">
            {product.packSize}
          </p>
        </div>
      </button>

      {/* Bottom Row: Active Price + Store Dot + Max 1 Signal + Clean Add/Stepper */}
      <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800/80 flex items-end justify-between gap-3">
        <button
          type="button"
          onClick={() => onInspect(deal)}
          className="min-w-0 text-left cursor-pointer"
        >
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="text-[18px] font-semibold tabular-nums tracking-tight text-zinc-900 dark:text-zinc-100 leading-none">
              {formatZar(activeOffer.effectiveUnitCents)}
            </span>
            {singleSignal && (
              <span className="text-[12px] font-medium tabular-nums text-[#15803D] dark:text-emerald-400">
                {singleSignal}
              </span>
            )}
          </div>

          <div className="mt-1.5 flex items-center gap-1.5 text-[12px] text-zinc-500 dark:text-zinc-400">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: activeOffer.retailer.brandColor }}
            />
            <span className="truncate">{activeOffer.retailer.name}</span>
          </div>
        </button>

        {/* Action Button or Compact Stepper */}
        <div className="shrink-0">
          {qty === 0 ? (
            <button
              type="button"
              onClick={() => addToTrolley(product.id, null)}
              className="h-8 px-3 rounded-lg bg-zinc-900 hover:bg-[#15803D] dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-900 text-[13px] font-medium inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 stroke-[1.75]" />
              <span>Add</span>
            </button>
          ) : (
            <div className="inline-flex items-center h-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 p-0.5 tabular-nums">
              <button
                type="button"
                onClick={() => decrementItem(product.id)}
                className="w-7 h-7 rounded-md hover:bg-white dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200 inline-flex items-center justify-center cursor-pointer"
                aria-label="Decrease quantity"
              >
                <Minus className="w-3.5 h-3.5 stroke-[1.5]" />
              </button>
              <span className="w-6 text-center text-[13px] font-semibold text-zinc-900 dark:text-zinc-100">
                {qty}
              </span>
              <button
                type="button"
                onClick={() => incrementItem(product.id)}
                className="w-7 h-7 rounded-md hover:bg-white dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200 inline-flex items-center justify-center cursor-pointer"
                aria-label="Increase quantity"
              >
                <Plus className="w-3.5 h-3.5 stroke-[1.5]" />
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
