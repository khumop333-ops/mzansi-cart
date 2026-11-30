"use client";

import React from "react";
import Link from "next/link";
import { Barcode, Plus, Trash2, X } from "lucide-react";
import { useShopper } from "@/context/shopper-context";
import { LOYALTY_PROGRAMS } from "@/lib/constants";
import {
  getWalletProgramMeta,
  maskCardNumber,
  pricingNameToProgramSlug,
} from "@/lib/loyalty-scanner";
import { cn } from "@/lib/format";

export function LoyaltyCardsDrawer() {
  const {
    isLoyaltyDrawerOpen,
    setLoyaltyDrawerOpen,
    activeLoyaltyCards,
    toggleLoyaltyCard,
    walletCards,
    openScannerModal,
    openTillCard,
    toggleWalletCardPricing,
    deleteWalletCard,
    findWalletCardForProgram,
  } = useShopper();

  if (!isLoyaltyDrawerOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40"
      role="dialog"
      aria-modal="true"
      aria-labelledby="loyalty-drawer-title"
      onClick={() => setLoyaltyDrawerOpen(false)}
    >
      <div
        className="w-full max-w-md bg-white dark:bg-[#18181B] h-full flex flex-col border-l border-zinc-200 dark:border-zinc-800"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3">
          <div>
            <h2
              id="loyalty-drawer-title"
              className="text-[15px] font-semibold text-zinc-900 dark:text-zinc-100"
            >
              Rewards Cards
            </h2>
            <p className="text-[12px] text-zinc-500 dark:text-zinc-400">
              Till barcodes &amp; member pricing
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openScannerModal(null)}
              className="h-8 px-2.5 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-[12px] font-medium inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 stroke-[1.75]" />
              <span>Add Card</span>
            </button>
            <button
              type="button"
              onClick={() => setLoyaltyDrawerOpen(false)}
              className="w-8 h-8 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 inline-flex items-center justify-center cursor-pointer"
              aria-label="Close loyalty drawer"
            >
              <X className="w-4 h-4 stroke-[1.5]" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {/* Saved Barcodes */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-[12px] text-zinc-500 dark:text-zinc-400">
              <span>Saved cards ({walletCards.length})</span>
              <Link
                href="/wallet"
                onClick={() => setLoyaltyDrawerOpen(false)}
                className="hover:text-zinc-900 dark:hover:text-zinc-200 underline underline-offset-4"
              >
                Open wallet
              </Link>
            </div>

            {walletCards.length === 0 ? (
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-5 text-center space-y-2.5">
                <p className="text-[13px] text-zinc-600 dark:text-zinc-400">
                  No barcodes saved yet.
                </p>
                <button
                  type="button"
                  onClick={() => openScannerModal(null)}
                  className="h-8 px-3 rounded-lg border border-zinc-200 dark:border-zinc-700 text-[12px] font-medium text-zinc-800 dark:text-zinc-200 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[1.5]" />
                  <span>Scan or enter card</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {walletCards.map((card) => {
                  const meta = getWalletProgramMeta(card.programSlug);
                  return (
                    <div
                      key={card.id}
                      className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-3 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: meta.brandColor }}
                            />
                            <span className="text-[13px] font-medium text-zinc-900 dark:text-zinc-100 truncate">
                              {card.cardLabel}
                            </span>
                          </div>
                          <div className="text-[12px] text-zinc-500 dark:text-zinc-400 font-mono tabular-nums pl-4 mt-0.5">
                            {maskCardNumber(card.cardNumber)}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => openTillCard(card)}
                          className="h-8 px-2.5 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-[12px] font-medium inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                        >
                          <Barcode className="w-3.5 h-3.5 stroke-[1.5]" />
                          <span>Barcode</span>
                        </button>
                      </div>

                      <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-2 text-[12px]">
                        <button
                          type="button"
                          onClick={() => toggleWalletCardPricing(card.id)}
                          className="inline-flex items-center gap-2 text-zinc-600 dark:text-zinc-400 cursor-pointer"
                        >
                          <span
                            className={cn(
                              "w-7 h-4 rounded-full p-0.5 transition-colors flex items-center",
                              card.isActiveForPricing
                                ? "bg-[#15803D] justify-end"
                                : "bg-zinc-300 dark:bg-zinc-700 justify-start"
                            )}
                          >
                            <span className="w-3 h-3 rounded-full bg-white" />
                          </span>
                          <span>
                            {card.isActiveForPricing
                              ? "Pricing active"
                              : "Pricing paused"}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => deleteWalletCard(card.id)}
                          className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 p-1 cursor-pointer"
                          aria-label={`Remove ${card.cardLabel}`}
                        >
                          <Trash2 className="w-3.5 h-3.5 stroke-[1.5]" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Member Pricing Switches */}
          <div className="space-y-2 pt-3 border-t border-zinc-200 dark:border-zinc-800">
            <h3 className="text-[12px] font-medium text-zinc-500 dark:text-zinc-400">
              Member pricing included in comparisons
            </h3>

            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-800 overflow-hidden">
              {LOYALTY_PROGRAMS.map((prog) => {
                const active = activeLoyaltyCards.includes(prog.name);
                const savedCard = findWalletCardForProgram(prog.name);
                const targetSlug = pricingNameToProgramSlug(prog.name);

                return (
                  <div
                    key={prog.name}
                    className="px-3.5 py-2.5 flex items-center justify-between gap-3 bg-white dark:bg-[#18181B]"
                  >
                    <button
                      type="button"
                      onClick={() => toggleLoyaltyCard(prog.name)}
                      className="flex items-center gap-2.5 text-left flex-1 min-w-0 cursor-pointer"
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: prog.color }}
                      />
                      <div className="min-w-0">
                        <div className="text-[13px] font-medium text-zinc-900 dark:text-zinc-100 truncate">
                          {prog.name}
                        </div>
                        <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                          {prog.retailerNames}
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-2.5 shrink-0">
                      {savedCard ? (
                        <button
                          type="button"
                          onClick={() => openTillCard(savedCard)}
                          className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 underline underline-offset-2 cursor-pointer"
                        >
                          Show
                        </button>
                      ) : targetSlug ? (
                        <button
                          type="button"
                          onClick={() => openScannerModal(targetSlug)}
                          className="text-[11px] font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 cursor-pointer"
                        >
                          + Scan
                        </button>
                      ) : null}

                      <button
                        type="button"
                        role="switch"
                        aria-checked={active}
                        onClick={() => toggleLoyaltyCard(prog.name)}
                        aria-label={`Toggle ${prog.name} pricing`}
                        className={cn(
                          "w-8 h-4.5 rounded-full p-0.5 transition-colors flex items-center cursor-pointer",
                          active
                            ? "bg-[#15803D] justify-end"
                            : "bg-zinc-200 dark:bg-zinc-700 justify-start"
                        )}
                      >
                        <span className="w-3.5 h-3.5 rounded-full bg-white" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
