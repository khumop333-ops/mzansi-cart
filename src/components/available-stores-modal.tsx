"use client";

import React from "react";
import { Check, MapPin, Store, X } from "lucide-react";
import { useShopper } from "@/context/shopper-context";
import { DEFAULT_AVAILABLE_STORES, RETAILER_CATALOG } from "@/lib/constants";
import { cn } from "@/lib/format";

export function AvailableStoresModal() {
  const {
    availableStores,
    toggleStore,
    setAvailableStores,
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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="stores-modal-title"
    >
      <div className="w-full sm:max-w-lg bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-1">
              <MapPin className="w-3.5 h-3.5" />
              Store Availability Filter
            </div>
            <h2
              id="stores-modal-title"
              className="text-lg font-bold text-slate-900 dark:text-white"
            >
              Where can you shop?
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Only selected stores are included in specials, price comparisons,
              per-item trolley picks, and checkout checklists.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setStoresModalOpen(false)}
            className="p-2 rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Presets */}
        <div className="px-5 pt-3.5 pb-2 flex flex-wrap gap-2 bg-slate-50/70 dark:bg-slate-950/40 border-b border-slate-100 dark:border-slate-800/70">
          <button
            type="button"
            onClick={() => setAvailableStores(["shoprite", "boxer"])}
            className={cn(
              "px-3 py-1.5 rounded-full text-xs font-semibold border transition-all",
              isShopriteBoxerPreset
                ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-500"
            )}
          >
            Shoprite + Boxer Only
          </button>
          <button
            type="button"
            onClick={() => setAvailableStores(DEFAULT_AVAILABLE_STORES)}
            className={cn(
              "px-3 py-1.5 rounded-full text-xs font-semibold border transition-all",
              isAllSixPreset
                ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-500"
            )}
          >
            6 Major Chains
          </button>
          <button
            type="button"
            onClick={() =>
              setAvailableStores(RETAILER_CATALOG.map((r) => r.slug))
            }
            className={cn(
              "px-3 py-1.5 rounded-full text-xs font-semibold border transition-all",
              availableStores.length === RETAILER_CATALOG.length
                ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-500"
            )}
          >
            All 8 (+ Makro &amp; Game)
          </button>
        </div>

        {/* Store Selection Grid */}
        <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {RETAILER_CATALOG.map((retailer) => {
            const isSelected = availableStores.includes(retailer.slug);
            return (
              <button
                key={retailer.slug}
                type="button"
                onClick={() => toggleStore(retailer.slug)}
                className={cn(
                  "flex items-center justify-between gap-3 p-3 rounded-2xl border text-left transition-all",
                  isSelected
                    ? "border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30 shadow-xs"
                    : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 opacity-75 hover:opacity-100"
                )}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-extrabold text-xs shrink-0 shadow-xs"
                    style={{ backgroundColor: retailer.brandColor }}
                  >
                    {retailer.shortName.slice(0, 2).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                      <span className="truncate">{retailer.name}</span>
                      {!retailer.isDefaultActive && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-medium">
                          Optional
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {retailer.loyaltyProgramName}
                      {retailer.hasLiquorStore ? " • Liquor" : ""}
                    </div>
                  </div>
                </div>
                <span
                  className={cn(
                    "w-6 h-6 rounded-full flex items-center justify-center shrink-0 border transition-colors",
                    isSelected
                      ? "bg-emerald-600 border-emerald-600 text-white"
                      : "border-slate-300 dark:border-slate-700"
                  )}
                >
                  {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </span>
              </button>
            );
          })}
        </div>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <Store className="w-4 h-4 text-emerald-600" />
            <span>
              <strong>{availableStores.length}</strong>{" "}
              {availableStores.length === 1 ? "store" : "stores"} active
            </span>
          </div>
          <button
            type="button"
            onClick={() => setStoresModalOpen(false)}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm shadow-sm transition-colors"
          >
            Apply Stores
          </button>
        </div>
      </div>
    </div>
  );
}
