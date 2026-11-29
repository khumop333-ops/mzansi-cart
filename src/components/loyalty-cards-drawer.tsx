"use client";

import React from "react";
import Link from "next/link";
import {
  Barcode,
  Camera,
  CreditCard,
  ExternalLink,
  Plus,
  Trash2,
  X,
} from "lucide-react";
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
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="loyalty-drawer-title"
    >
      <div className="w-full max-w-md bg-white dark:bg-slate-900 h-full shadow-2xl flex flex-col border-l border-slate-200 dark:border-slate-800">
        {/* Header */}
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div>
            <h2
              id="loyalty-drawer-title"
              className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2"
            >
              <CreditCard className="w-5 h-5 text-emerald-600" />
              Loyalty Card Wallet
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Store your rewards barcodes for the till &amp; unlock member
              specials.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setLoyaltyDrawerOpen(false)}
            className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
            aria-label="Close loyalty drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Section 1: Saved Digital Cards Wallet */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Saved Cards ({walletCards.length})
              </span>

              <div className="flex items-center gap-2">
                <Link
                  href="/wallet"
                  onClick={() => setLoyaltyDrawerOpen(false)}
                  className="text-xs font-bold text-slate-500 hover:text-emerald-600 inline-flex items-center gap-1"
                >
                  <span>Full Wallet</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
                <button
                  type="button"
                  onClick={() => openScannerModal(null)}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Scan / Add Card</span>
                </button>
              </div>
            </div>

            {walletCards.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/30 p-4 text-center space-y-2.5">
                <Barcode className="w-7 h-7 text-emerald-600 mx-auto" />
                <div>
                  <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                    No physical barcodes saved yet
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Scan your Smart Shopper, Xtra Savings, WRewards, SPAR or
                    Boxer card so you can scan straight off your phone at the
                    till.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openScannerModal(null)}
                  className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-emerald-600 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Your First Card</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {walletCards.map((card) => {
                  const meta = getWalletProgramMeta(card.programSlug);
                  return (
                    <div
                      key={card.id}
                      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 overflow-hidden shadow-2xs"
                    >
                      <div
                        className="px-4 py-3 text-white flex items-center justify-between gap-2"
                        style={{ backgroundColor: meta.brandColor }}
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-extrabold truncate">
                            {card.cardLabel}
                          </div>
                          <div className="text-[11px] text-white/80 font-mono tracking-wider mt-0.5">
                            {maskCardNumber(card.cardNumber)}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => openTillCard(card)}
                          className="px-3 py-1.5 rounded-xl bg-white text-slate-950 hover:bg-slate-100 text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 shadow-xs cursor-pointer"
                        >
                          <Barcode className="w-3.5 h-3.5" />
                          <span>Show at Till</span>
                        </button>
                      </div>

                      <div className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs bg-slate-50/70 dark:bg-slate-900/60">
                        <button
                          type="button"
                          onClick={() => toggleWalletCardPricing(card.id)}
                          className="inline-flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
                        >
                          <span
                            className={cn(
                              "w-8 h-4.5 rounded-full p-0.5 transition-colors flex items-center",
                              card.isActiveForPricing
                                ? "bg-emerald-600 justify-end"
                                : "bg-slate-300 dark:bg-slate-700 justify-start"
                            )}
                          >
                            <span className="w-3.5 h-3.5 rounded-full bg-white" />
                          </span>
                          <span>
                            {card.isActiveForPricing
                              ? "Specials active"
                              : "Specials paused"}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => deleteWalletCard(card.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                          aria-label={`Remove ${card.cardLabel}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Section 2: Loyalty Pricing Switches */}
          <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Member Pricing Switches
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Automatically synced with your active wallet cards above, or
                toggle any program manually.
              </p>
            </div>

            {LOYALTY_PROGRAMS.map((prog) => {
              const active = activeLoyaltyCards.includes(prog.name);
              const savedCard = findWalletCardForProgram(prog.name);
              const targetSlug = pricingNameToProgramSlug(prog.name);

              return (
                <div
                  key={prog.name}
                  className={cn(
                    "w-full p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3",
                    active
                      ? "border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20"
                      : "border-slate-200 dark:border-slate-800 hover:border-slate-300"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => toggleLoyaltyCard(prog.name)}
                    className="flex items-center gap-3 text-left flex-1 min-w-0 cursor-pointer"
                  >
                    <div
                      className="w-3 h-9 rounded-full shrink-0"
                      style={{ backgroundColor: prog.color }}
                    />
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-slate-900 dark:text-white truncate">
                        {prog.name}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {prog.retailerNames}
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-2 shrink-0">
                    {savedCard ? (
                      <button
                        type="button"
                        onClick={() => openTillCard(savedCard)}
                        className="px-2.5 py-1 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-[11px] font-bold hover:opacity-90 cursor-pointer"
                      >
                        Till Barcode
                      </button>
                    ) : targetSlug ? (
                      <button
                        type="button"
                        onClick={() => openScannerModal(targetSlug)}
                        className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-emerald-500 hover:text-emerald-600 text-[11px] font-bold cursor-pointer"
                      >
                        + Scan
                      </button>
                    ) : null}

                    <button
                      type="button"
                      onClick={() => toggleLoyaltyCard(prog.name)}
                      aria-label={`Toggle ${prog.name} pricing`}
                      className={cn(
                        "w-11 h-6 rounded-full p-0.5 transition-colors flex items-center cursor-pointer",
                        active
                          ? "bg-emerald-600 justify-end"
                          : "bg-slate-300 dark:bg-slate-700 justify-start"
                      )}
                    >
                      <div className="w-5 h-5 rounded-full bg-white shadow-xs" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setLoyaltyDrawerOpen(false)}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer"
          >
            Apply Loyalty Settings
          </button>
        </div>
      </div>
    </div>
  );
}
