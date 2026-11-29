"use client";

import React from "react";
import { CreditCard, X } from "lucide-react";
import { useShopper } from "@/context/shopper-context";
import { LOYALTY_PROGRAMS } from "@/lib/constants";
import { cn } from "@/lib/format";

export function LoyaltyCardsDrawer() {
  const {
    activeLoyaltyCards,
    toggleLoyaltyCard,
    isLoyaltyDrawerOpen,
    setLoyaltyDrawerOpen,
  } = useShopper();

  if (!isLoyaltyDrawerOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="loyalty-drawer-title"
    >
      <div className="w-full sm:max-w-md bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[88vh] flex flex-col">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-1">
              <CreditCard className="w-3.5 h-3.5" />
              Instant Till Swipe Savings
            </div>
            <h2
              id="loyalty-drawer-title"
              className="text-lg font-bold text-slate-900 dark:text-white"
            >
              My Loyalty Cards
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Toggle the reward cards you carry. MzansiCart only applies swipe
              prices for cards you have switched on.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setLoyaltyDrawerOpen(false)}
            className="p-2 rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Close drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-2.5">
          {LOYALTY_PROGRAMS.map((card) => {
            const active = activeLoyaltyCards.includes(card.name);
            return (
              <button
                key={card.name}
                type="button"
                onClick={() => toggleLoyaltyCard(card.name)}
                className={cn(
                  "w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl border text-left transition-all",
                  active
                    ? "border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/25"
                    : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                )}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-3 h-10 rounded-full shrink-0"
                    style={{ backgroundColor: card.color }}
                  />
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-slate-900 dark:text-white">
                      {card.name}
                    </div>
                    <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      {card.retailerNames}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {card.description}
                    </div>
                  </div>
                </div>

                {/* Toggle Switch */}
                <span
                  className={cn(
                    "w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 flex items-center",
                    active
                      ? "bg-emerald-600 justify-end"
                      : "bg-slate-300 dark:bg-slate-700 justify-start"
                  )}
                >
                  <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
                </span>
              </button>
            );
          })}
        </div>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex items-center justify-between">
          <span className="text-xs text-slate-600 dark:text-slate-300">
            <strong>{activeLoyaltyCards.length}</strong> loyalty{" "}
            {activeLoyaltyCards.length === 1 ? "card" : "cards"} active
          </span>
          <button
            type="button"
            onClick={() => setLoyaltyDrawerOpen(false)}
            className="px-5 py-2 rounded-xl bg-slate-900 dark:bg-emerald-600 text-white font-semibold text-sm hover:opacity-95 transition-opacity"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
