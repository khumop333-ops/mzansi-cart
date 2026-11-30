"use client";

import React, { useState } from "react";
import { ShieldAlert } from "lucide-react";
import { AisleIcon } from "@/components/aisle-icon";
import { useShopper } from "@/context/shopper-context";
import { AISLE_DEFINITIONS } from "@/lib/constants";
import { cn } from "@/lib/format";

const CONCISE_AISLE_LABELS: Record<string, string> = {
  "all-specials": "All Specials",
  "sweets-snacks": "Sweets",
  cleaning: "Cleaning",
  toiletries: "Toiletries",
  "poultry-meat": "Meat & Poultry",
  bakery: "Bakery",
  "pantry-staples": "Rice & Pantry",
  "cooking-oils": "Oils",
  "spices-condiments": "Spices",
  "dairy-eggs": "Dairy",
  "liquor-beverages": "Drinks & Liquor",
  "combo-deals": "Combos",
};

export function AisleIconStrip({
  activeAisle,
  onSelectAisle,
}: {
  activeAisle: string;
  onSelectAisle: (slug: string) => void;
}) {
  const { isAgeVerified, confirmAge18Plus } = useShopper();
  const [pendingLiquorSlug, setPendingLiquorSlug] = useState<string | null>(
    null
  );

  const handleAisleClick = (slug: string, isAgeRestricted: boolean) => {
    if (isAgeRestricted && !isAgeVerified) {
      setPendingLiquorSlug(slug);
      return;
    }
    onSelectAisle(slug);
  };

  return (
    <>
      <div className="bg-white dark:bg-[#09090B] border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-5xl mx-auto px-4">
          <div
            role="tablist"
            aria-label="Supermarket aisles"
            className="flex items-center gap-1 overflow-x-auto no-scrollbar py-2"
          >
            {AISLE_DEFINITIONS.map((aisle) => {
              const isSelected = activeAisle === aisle.slug;
              const label =
                CONCISE_AISLE_LABELS[aisle.slug] ?? aisle.shortLabel;

              return (
                <button
                  key={aisle.slug}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() =>
                    handleAisleClick(aisle.slug, aisle.isAgeRestricted)
                  }
                  className={cn(
                    "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-medium whitespace-nowrap transition-colors shrink-0 cursor-pointer",
                    isSelected
                      ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                      : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100/80 dark:hover:bg-zinc-900"
                  )}
                >
                  <AisleIcon
                    iconKey={aisle.iconKey}
                    className={cn(
                      "w-4 h-4 shrink-0",
                      isSelected
                        ? "text-current"
                        : "text-zinc-400 dark:text-zinc-500"
                    )}
                  />
                  <span>{label}</span>
                  {aisle.isAgeRestricted && (
                    <span className="text-[10px] opacity-65 tabular-nums">
                      18+
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 18+ Liquor Verification Gate Modal */}
      {pendingLiquorSlug && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#18181B] border border-zinc-200 dark:border-zinc-800 p-5 space-y-4">
            <div className="flex items-center gap-2.5 text-zinc-900 dark:text-zinc-100">
              <ShieldAlert className="w-5 h-5 stroke-[1.5] text-zinc-500 shrink-0" />
              <h3 className="text-[15px] font-semibold">
                Age Verification (18+)
              </h3>
            </div>
            <p className="text-[13px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Alcohol promotions are restricted to persons 18 years or older
              under the South African Liquor Act.
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPendingLiquorSlug(null)}
                className="py-2 px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 text-[13px] font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  confirmAge18Plus();
                  onSelectAisle(pendingLiquorSlug);
                  setPendingLiquorSlug(null);
                }}
                className="py-2 px-3 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-[13px] font-medium cursor-pointer"
              >
                Confirm 18+
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
