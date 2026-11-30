"use client";

import React from "react";
import { Check, MapPin, X } from "lucide-react";
import type { SaRegion } from "@/db/schema";
import { useShopper } from "@/context/shopper-context";
import {
  DEFAULT_AVAILABLE_STORES,
  RETAILER_CATALOG,
  SA_REGIONS,
} from "@/lib/constants";
import { cn } from "@/lib/format";

export function AvailableStoresModal() {
  const {
    availableStores,
    toggleStore,
    setAvailableStores,
    region,
    setRegion,
    isStoresModalOpen,
    setStoresModalOpen,
  } = useShopper();

  if (!isStoresModalOpen) return null;

  const isShopriteBoxerPreset =
    availableStores.length === 2 &&
    availableStores.includes("shoprite") &&
    availableStores.includes("boxer");

  const isAllSixPreset =
    availableStores.length === DEFAULT_AVAILABLE_STORES.length &&
    DEFAULT_AVAILABLE_STORES.every((s) => availableStores.includes(s));

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="stores-modal-title"
    >
      <div className="w-full sm:max-w-md bg-white dark:bg-[#18181B] rounded-t-2xl sm:rounded-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3">
          <div>
            <h2
              id="stores-modal-title"
              className="text-[15px] font-semibold text-zinc-900 dark:text-zinc-100"
            >
              Stores &amp; Region
            </h2>
            <p className="text-[12px] text-zinc-500 dark:text-zinc-400">
              Select nearby stores to compare
            </p>
          </div>
          <button
            type="button"
            onClick={() => setStoresModalOpen(false)}
            className="w-8 h-8 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 inline-flex items-center justify-center cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4 stroke-[1.5]" />
          </button>
        </div>

        {/* Province / Region Selector (Moved out of Top Header) */}
        <div className="px-4 py-3 border-b border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between gap-3">
          <label
            htmlFor="modal-region-select"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-zinc-700 dark:text-zinc-300"
          >
            <MapPin className="w-4 h-4 stroke-[1.5] text-zinc-400" />
            <span>Province</span>
          </label>
          <select
            id="modal-region-select"
            value={region}
            onChange={(e) => setRegion(e.target.value as SaRegion)}
            className="h-8 px-2.5 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-[13px] font-medium text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-zinc-400 cursor-pointer"
          >
            {SA_REGIONS.map((prov) => (
              <option key={prov} value={prov}>
                {prov}
              </option>
            ))}
          </select>
        </div>

        {/* Quick Presets */}
        <div className="px-4 py-2.5 flex flex-wrap gap-1.5 border-b border-zinc-100 dark:border-zinc-800/80">
          <button
            type="button"
            onClick={() => setAvailableStores(["shoprite", "boxer"])}
            className={cn(
              "px-2.5 py-1 rounded-md text-[12px] font-medium border transition-colors cursor-pointer",
              isShopriteBoxerPreset
                ? "bg-zinc-900 text-white border-zinc-900 dark:bg-zinc-100 dark:text-zinc-900 dark:border-zinc-100"
                : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-zinc-300"
            )}
          >
            Shoprite &amp; Boxer
          </button>
          <button
            type="button"
            onClick={() => setAvailableStores(DEFAULT_AVAILABLE_STORES)}
            className={cn(
              "px-2.5 py-1 rounded-md text-[12px] font-medium border transition-colors cursor-pointer",
              isAllSixPreset
                ? "bg-zinc-900 text-white border-zinc-900 dark:bg-zinc-100 dark:text-zinc-900 dark:border-zinc-100"
                : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-zinc-300"
            )}
          >
            Big 6 Chains
          </button>
          <button
            type="button"
            onClick={() =>
              setAvailableStores(RETAILER_CATALOG.map((r) => r.slug))
            }
            className={cn(
              "px-2.5 py-1 rounded-md text-[12px] font-medium border transition-colors cursor-pointer",
              availableStores.length === RETAILER_CATALOG.length
                ? "bg-zinc-900 text-white border-zinc-900 dark:bg-zinc-100 dark:text-zinc-900 dark:border-zinc-100"
                : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-zinc-300"
            )}
          >
            All 8 (+ Makro &amp; Game)
          </button>
        </div>

        {/* Store Selection List (8px Brand Dots, Clean 1px Borders) */}
        <div className="p-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2">
          {RETAILER_CATALOG.map((retailer) => {
            const isSelected = availableStores.includes(retailer.slug);
            return (
              <button
                key={retailer.slug}
                type="button"
                onClick={() => toggleStore(retailer.slug)}
                className={cn(
                  "flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl border text-left transition-colors cursor-pointer",
                  isSelected
                    ? "border-zinc-900 dark:border-zinc-200 bg-zinc-50/80 dark:bg-zinc-800/50"
                    : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 text-zinc-500 hover:border-zinc-300"
                )}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: retailer.brandColor }}
                  />
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium text-zinc-900 dark:text-zinc-100 truncate">
                      {retailer.name}
                    </div>
                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                      {retailer.loyaltyProgramName}
                    </div>
                  </div>
                </div>
                <span
                  className={cn(
                    "w-4 h-4 rounded flex items-center justify-center shrink-0 border transition-colors",
                    isSelected
                      ? "bg-[#15803D] border-[#15803D] text-white"
                      : "border-zinc-300 dark:border-zinc-700"
                  )}
                >
                  {isSelected && <Check className="w-3 h-3 stroke-[2]" />}
                </span>
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3">
          <span className="text-[12px] text-zinc-500 dark:text-zinc-400 tabular-nums">
            {availableStores.length} selected
          </span>
          <button
            type="button"
            onClick={() => setStoresModalOpen(false)}
            className="px-4 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 font-medium text-[13px] transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
