"use client";

import React from "react";
import Link from "next/link";
import {
  Barcode,
  Camera,
  CreditCard,
  Plus,
  ShoppingCart,
  Sparkles,
  Trash2,
} from "lucide-react";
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
    activeLoyaltyCards,
    openScannerModal,
    openTillCard,
    toggleWalletCardPricing,
    deleteWalletCard,
  } = useShopper();

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 sm:py-8 space-y-6">
      {/* Hero Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950 text-white p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 shadow-lg">
        <div className="space-y-2 max-w-xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-extrabold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            Till-Ready Digital Wallet
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            My SA Loyalty &amp; Rewards Cards
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Scan your physical Smart Shopper, Xtra Savings, WRewards, SPAR
            Rewards, Boxer B-Rewards or Makro mCard once. Unlock member specials
            across MzansiCart and pull up high-contrast barcodes right at the
            till.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => openScannerModal(null)}
            className="px-5 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm inline-flex items-center gap-2 shadow-md transition-colors cursor-pointer"
          >
            <Camera className="w-4 h-4" />
            <span>Scan or Add Card</span>
          </button>

          <Link
            href="/checkout"
            className="px-4 py-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs sm:text-sm inline-flex items-center gap-2 transition-colors"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>Go to Checkout List</span>
          </Link>
        </div>
      </div>

      {/* Saved Wallet Cards Grid */}
      {walletCards.length > 0 ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
              Saved Cards ({walletCards.length})
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {activeLoyaltyCards.length} member pricing programs active
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {walletCards.map((card) => {
              const meta = getWalletProgramMeta(card.programSlug);
              return (
                <div
                  key={card.id}
                  className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs flex flex-col justify-between"
                >
                  {/* Card Face */}
                  <div
                    className="p-5 text-white space-y-4"
                    style={{ backgroundColor: meta.brandColor }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-black/25">
                          {meta.shortName}
                        </span>
                        <h3 className="text-lg font-extrabold truncate mt-1">
                          {card.cardLabel}
                        </h3>
                        <p className="text-xs text-white/80 truncate">
                          {card.retailerName || meta.retailerNames}
                        </p>
                      </div>

                      <CreditCard className="w-6 h-6 text-white/75 shrink-0" />
                    </div>

                    <div className="flex items-end justify-between gap-3 pt-1">
                      <div>
                        <div className="text-[10px] uppercase tracking-wider text-white/70 font-bold">
                          Card Number
                        </div>
                        <div
                          className="font-mono font-bold text-sm tracking-wider"
                          title={formatCardNumberForDisplay(card.cardNumber)}
                        >
                          {maskCardNumber(card.cardNumber)}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => openTillCard(card)}
                        className="px-4 py-2 rounded-xl bg-white text-slate-950 hover:bg-slate-100 text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
                      >
                        <Barcode className="w-4 h-4" />
                        <span>Show Barcode at Till</span>
                      </button>
                    </div>
                  </div>

                  {/* Card Controls */}
                  <div className="px-5 py-3 bg-slate-50/70 dark:bg-slate-950/60 flex items-center justify-between gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() => toggleWalletCardPricing(card.id)}
                      className="inline-flex items-center gap-2 font-bold text-slate-700 dark:text-slate-300 cursor-pointer"
                    >
                      <span
                        className={cn(
                          "w-9 h-5 rounded-full p-0.5 transition-colors flex items-center",
                          card.isActiveForPricing
                            ? "bg-emerald-600 justify-end"
                            : "bg-slate-300 dark:bg-slate-700 justify-start"
                        )}
                      >
                        <span className="w-4 h-4 rounded-full bg-white" />
                      </span>
                      <span>
                        {card.isActiveForPricing
                          ? "Used for loyalty pricing"
                          : "Paused for pricing"}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteWalletCard(card.id)}
                      className="inline-flex items-center gap-1 text-slate-400 hover:text-rose-600 font-semibold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="rounded-3xl border-2 border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 sm:p-10 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 flex items-center justify-center mx-auto">
            <Barcode className="w-7 h-7" />
          </div>
          <div className="max-w-md mx-auto space-y-1">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Your Digital Card Wallet is Empty
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Scan any South African supermarket rewards card with your camera,
              upload a screenshot, or type your card number below.
            </p>
          </div>

          <button
            type="button"
            onClick={() => openScannerModal(null)}
            className="px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Your First Rewards Card</span>
          </button>
        </div>
      )}

      {/* Quick-Add South African Supermarket Programs */}
      <div className="space-y-3 pt-2">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Quick-Add Supermarket Program
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {LOYALTY_WALLET_PROGRAMS.filter((p) => p.slug !== "custom").map(
            (prog) => (
              <button
                key={prog.slug}
                type="button"
                onClick={() => openScannerModal(prog.slug)}
                className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-emerald-500 transition-all text-left space-y-2 cursor-pointer"
              >
                <div
                  className="w-8 h-2 rounded-full"
                  style={{ backgroundColor: prog.brandColor }}
                />
                <div>
                  <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                    {prog.shortName}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {prog.retailerNames}
                  </div>
                </div>
                <div className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1">
                  <Plus className="w-3 h-3" />
                  <span>Scan Card</span>
                </div>
              </button>
            )
          )}
        </div>
      </div>
    </div>
  );
}
