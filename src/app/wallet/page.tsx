"use client";

import React from "react";
import { Barcode, CreditCard, Plus, Trash2 } from "lucide-react";
import { useShopper } from "@/context/shopper-context";
import {
  LOYALTY_WALLET_PROGRAMS,
  formatCardNumberForDisplay,
  getWalletProgramMeta,
  maskCardNumber,
} from "@/lib/loyalty-scanner";
import { cn } from "@/lib/format";

export default function LoyaltyWalletPage() {
  const {
    walletCards,
    openScannerModal,
    openTillCard,
    toggleWalletCardPricing,
    deleteWalletCard,
  } = useShopper();

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 pb-28 md:pb-16 space-y-6">
      {/* Compact Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-[18px] font-semibold text-zinc-900 dark:text-zinc-100">
            Card Wallet
          </h1>
          <p className="text-[13px] text-zinc-500 dark:text-zinc-400">
            Till barcodes &amp; member pricing
          </p>
        </div>

        <button
          type="button"
          onClick={() => openScannerModal(null)}
          className="h-9 px-3.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[1.5]" />
          <span>Add Card</span>
        </button>
      </div>

      {/* Saved Cards */}
      {walletCards.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {walletCards.map((card) => {
            const meta = getWalletProgramMeta(card.programSlug);
            return (
              <div
                key={card.id}
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-4 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: meta.brandColor }}
                      />
                      <h2 className="text-[15px] font-medium text-zinc-900 dark:text-zinc-100 truncate">
                        {card.cardLabel}
                      </h2>
                    </div>
                    <p className="text-[12px] text-zinc-500 dark:text-zinc-400 truncate pl-4 mt-0.5">
                      {card.retailerName || meta.retailerNames}
                    </p>
                    <p
                      className="font-mono text-[13px] text-zinc-700 dark:text-zinc-300 tabular-nums pl-4 mt-2"
                      title={formatCardNumberForDisplay(card.cardNumber)}
                    >
                      {maskCardNumber(card.cardNumber)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => openTillCard(card)}
                    className="h-8 px-3 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-[12px] font-medium inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Barcode className="w-3.5 h-3.5 stroke-[1.5]" />
                    <span>Show</span>
                  </button>
                </div>

                <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-3 text-[12px]">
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
                        ? "Active for pricing"
                        : "Paused"}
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
      ) : (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-10 text-center space-y-3">
          <CreditCard className="w-6 h-6 stroke-[1.5] text-zinc-400 mx-auto" />
          <div className="space-y-1">
            <h2 className="text-[15px] font-medium text-zinc-900 dark:text-zinc-100">
              No saved cards
            </h2>
            <p className="text-[13px] text-zinc-500 dark:text-zinc-400">
              Scan a plastic card barcode or enter your member number.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openScannerModal(null)}
            className="h-9 px-4 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-[13px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[1.5]" />
            <span>Add Card</span>
          </button>
        </div>
      )}

      {/* Quick-Add Programs */}
      <div className="space-y-2.5">
        <h2 className="text-[12px] font-medium text-zinc-500 dark:text-zinc-400">
          Supported programs
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {LOYALTY_WALLET_PROGRAMS.filter((p) => p.slug !== "custom").map(
            (prog) => (
              <button
                key={prog.slug}
                type="button"
                onClick={() => openScannerModal(prog.slug)}
                className="px-3 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] hover:border-zinc-300 dark:hover:border-zinc-700 text-left flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: prog.brandColor }}
                  />
                  <span className="text-[13px] font-medium text-zinc-900 dark:text-zinc-100 truncate">
                    {prog.shortName}
                  </span>
                </span>
                <Plus className="w-3.5 h-3.5 stroke-[1.5] text-zinc-400 shrink-0" />
              </button>
            )
          )}
        </div>
      </div>
    </div>
  );
}
