"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import {
  Camera,
  ChevronDown,
  ClipboardCheck,
  CreditCard,
  MapPin,
  Moon,
  PlusCircle,
  ShieldCheck,
  ShoppingCart,
  Store,
  Sun,
} from "lucide-react";
import { useShopper } from "@/context/shopper-context";
import { RETAILER_CATALOG, SA_REGIONS } from "@/lib/constants";
import type { SaRegion } from "@/db/schema";
import { cn } from "@/lib/format";

export function TopUtilityBar() {
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  const {
    availableStores,
    activeLoyaltyCards,
    walletCards,
    region,
    setRegion,
    totalTrolleyUnits,
    setStoresModalOpen,
    setLoyaltyDrawerOpen,
    openScannerModal,
  } = useShopper();

  useEffect(() => {
    setMounted(true);
  }, []);

  const selectedMeta = RETAILER_CATALOG.filter((r) =>
    availableStores.includes(r.slug)
  );

  const storesSummaryLabel =
    selectedMeta.length <= 2
      ? selectedMeta.map((s) => s.shortName).join(" + ")
      : `${selectedMeta.length} Stores`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80">
      <div className="max-w-5xl mx-auto px-3 sm:px-5 py-2.5 flex flex-col gap-2">
        {/* Top Row: Brand + Desktop Nav + Theme + Trolley */}
        <div className="flex items-center justify-between gap-2">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
              <ShoppingCart className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-base sm:text-lg tracking-tight text-slate-900 dark:text-white leading-none">
                  Mzansi<span className="text-emerald-600 dark:text-emerald-400">Cart</span>
                </span>
                <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                  ZA Specials
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:block">
                Compare weekly specials, pick stores per item &amp; split your trolley
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <nav className="hidden md:flex items-center gap-1 mr-1">
              <Link
                href="/"
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors",
                  pathname === "/"
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                )}
              >
                Specials &amp; Aisles
              </Link>
              <Link
                href="/checkout"
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors",
                  pathname === "/checkout"
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                )}
              >
                <ClipboardCheck className="w-3.5 h-3.5" />
                Store Lists
              </Link>
              <Link
                href="/wallet"
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors",
                  pathname === "/wallet"
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                )}
              >
                <CreditCard className="w-3.5 h-3.5" />
                Card Wallet
              </Link>
              <Link
                href="/submit"
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors",
                  pathname === "/submit"
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                )}
              >
                <PlusCircle className="w-3.5 h-3.5" />
                Submit Price
              </Link>
              <Link
                href="/admin"
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors",
                  pathname === "/admin"
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                )}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Admin
              </Link>
            </nav>

            <button
              type="button"
              onClick={() =>
                setTheme(resolvedTheme === "dark" ? "light" : "dark")
              }
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="Toggle color theme"
            >
              {mounted && resolvedTheme === "dark" ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            <Link
              href="/trolley"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 dark:bg-emerald-600 text-white text-xs font-bold shadow-xs hover:opacity-95 transition-opacity"
            >
              <ShoppingCart className="w-4 h-4" />
              <span className="hidden sm:inline">Trolley</span>
              <span className="px-1.5 py-0.5 rounded-full bg-emerald-500 dark:bg-slate-950 text-white text-[11px] leading-none">
                {totalTrolleyUnits}
              </span>
            </Link>
          </div>
        </div>

        {/* Utility Filter Pills: Available Stores, Loyalty Cards, Province */}
        <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {/* 1. Available Stores Picker */}
          <button
            type="button"
            onClick={() => setStoresModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/80 text-emerald-900 dark:text-emerald-200 text-xs font-semibold shrink-0 hover:border-emerald-500 transition-colors"
          >
            <Store className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span className="text-slate-500 dark:text-slate-400 font-normal hidden sm:inline">
              Where can you shop?
            </span>
            <span className="flex items-center -space-x-1">
              {selectedMeta.slice(0, 4).map((r) => (
                <span
                  key={r.slug}
                  className="w-3 h-3 rounded-full ring-1 ring-white dark:ring-slate-900"
                  style={{ backgroundColor: r.brandColor }}
                />
              ))}
            </span>
            <span className="font-bold">{storesSummaryLabel}</span>
            <ChevronDown className="w-3.5 h-3.5 opacity-70" />
          </button>

          {/* 2. Loyalty Cards Wallet & Scanner Triggers */}
          <button
            type="button"
            onClick={() => setLoyaltyDrawerOpen(true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold shrink-0 hover:border-slate-400 transition-colors cursor-pointer"
          >
            <CreditCard className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <span>
              Cards ({walletCards.length > 0 ? `${walletCards.length} saved` : `${activeLoyaltyCards.length} active`})
            </span>
            <ChevronDown className="w-3.5 h-3.5 opacity-70" />
          </button>

          <button
            type="button"
            onClick={() => openScannerModal(null)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-200 text-xs font-bold shrink-0 hover:border-amber-400 transition-colors cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <span>Scan Card</span>
          </button>

          {/* 3. Province / Region Selector */}
          <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold shrink-0">
            <MapPin className="w-3.5 h-3.5 text-rose-500" />
            <select
              value={region}
              onChange={(e) => setRegion(e.target.value as SaRegion)}
              aria-label="Select South African province"
              className="bg-transparent focus:outline-none text-xs font-semibold cursor-pointer pr-1"
            >
              {SA_REGIONS.map((prov) => (
                <option
                  key={prov}
                  value={prov}
                  className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                >
                  {prov}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
    </header>
  );
}
