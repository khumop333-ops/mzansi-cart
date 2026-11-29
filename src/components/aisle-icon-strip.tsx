"use client";

import React, { useState } from "react";
import { ShieldAlert } from "lucide-react";
import { AisleIcon } from "@/components/aisle-icon";
import { useShopper } from "@/context/shopper-context";
import { AISLE_DEFINITIONS } from "@/lib/constants";
import { cn } from "@/lib/format";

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
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-5xl mx-auto px-3 sm:px-5 py-2.5">
          <div
            role="tablist"
            aria-label="Supermarket aisles"
            className="flex items-center gap-2 overflow-x-auto no-scrollbar"
          >
            {AISLE_DEFINITIONS.map((aisle) => {
              const isSelected = activeAisle === aisle.slug;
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
                    "group flex flex-col items-center justify-center min-w-[78px] sm:min-w-[86px] px-2.5 py-2 rounded-2xl border text-center transition-all shrink-0",
                    isSelected
                      ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                      : "bg-slate-50/90 dark:bg-slate-950/60 text-slate-700 dark:text-slate-300 border-slate-200/80 dark:border-slate-800 hover:border-emerald-400 dark:hover:border-emerald-600"
                  )}
                >
                  <div
                    className={cn(
                      "w-8 h-8 rounded-xl flex items-center justify-center mb-1 transition-colors relative",
                      isSelected
                        ? "bg-white/20 text-white"
                        : "bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-2xs"
                    )}
                  >
                    <AisleIcon iconKey={aisle.iconKey} className="w-4 h-4" />
                    {aisle.isAgeRestricted && (
                      <span
                        className={cn(
                          "absolute -top-1 -right-1.5 px-1 rounded text-[9px] font-extrabold leading-tight",
                          isSelected
                            ? "bg-amber-400 text-slate-950"
                            : "bg-rose-600 text-white"
                        )}
                      >
                        18+
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-semibold leading-tight whitespace-nowrap">
                    {aisle.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 18+ Liquor Verification Gate Modal */}
      {pendingLiquorSlug && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl text-center">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto mb-3">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-rose-600 text-white mb-2">
              18+ Age Verification
            </span>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Liquor &amp; Alcohol Specials
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
              Under South African Liquor Act regulations, alcohol promotions are
              strictly not for persons under the age of 18. Confirm you are 18
              years or older to browse LiquorShop, TOPS, and Boxer Liquors deals.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setPendingLiquorSlug(null)}
                className="py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Under 18 / Back
              </button>
              <button
                type="button"
                onClick={() => {
                  confirmAge18Plus();
                  onSelectAisle(pendingLiquorSlug);
                  setPendingLiquorSlug(null);
                }}
                className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs"
              >
                I am 18 or older
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
