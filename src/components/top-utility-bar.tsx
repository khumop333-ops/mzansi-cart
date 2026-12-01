"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import {
  ChevronDown,
  CreditCard,
  Moon,
  ShoppingBag,
  ShoppingCart,
  Sun,
} from "lucide-react";
import { useShopper } from "@/context/shopper-context";
import { RETAILER_CATALOG } from "@/lib/constants";
import { cn } from "@/lib/format";

export function TopUtilityBar() {
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  const {
    availableStores,
    walletCards,
    totalTrolleyUnits,
    setStoresModalOpen,
    setLoyaltyDrawerOpen,
  } = useShopper();

  useEffect(() => {
    setMounted(true);
  }, []);

  const selectedMeta = RETAILER_CATALOG.filter((r) =>
    availableStores.includes(r.slug)
  );

  const storesTriggerLabel =
    selectedMeta.length <= 2
      ? selectedMeta.map((s) => s.shortName).join(" & ")
      : `Stores (${selectedMeta.length})`;

  return (
    <header className="sticky top-0 z-40 h-14 bg-white/95 dark:bg-[#09090B]/95 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800">
      <div className="max-w-5xl mx-auto h-full px-4 flex items-center justify-between gap-3">
        {/* Left: Brand Mark + Minimal Desktop Nav */}
        <div className="flex items-center gap-5 min-w-0">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-zinc-900 dark:text-zinc-100 shrink-0"
          >
            <img
              src="/logo.jpg"
              alt="MzansiCart"
              className="w-6 h-6 rounded-md object-cover"
            />
            <span className="text-[15px] font-semibold tracking-tight">
              MzansiCart
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1 text-[13px]">
            {[
              { href: "/", label: "Specials" },
              { href: "/checkout", label: "Store Lists" },
              { href: "/wallet", label: "Wallet" },
              { href: "/submit", label: "Submit" },
              { href: "/admin", label: "Admin" },
            ].map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "px-2.5 py-1.5 rounded-md font-medium transition-colors",
                    active
                      ? "text-zinc-900 dark:text-zinc-100 bg-zinc-100 dark:bg-zinc-800/80"
                      : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right: Single-Row Utility Triggers (Stores, Cards, Theme, Trolley) */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* 1. Stores & Province Trigger Pill */}
          <button
            type="button"
            onClick={() => setStoresModalOpen(true)}
            className="h-8 px-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 text-[13px] font-medium text-zinc-800 dark:text-zinc-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span className="flex items-center -space-x-0.5">
              {selectedMeta.slice(0, 3).map((r) => (
                <span
                  key={r.slug}
                  className="w-2 h-2 rounded-full ring-1 ring-white dark:ring-zinc-900"
                  style={{ backgroundColor: r.brandColor }}
                />
              ))}
            </span>
            <span className="tabular-nums truncate max-w-[120px]">
              {storesTriggerLabel}
            </span>
            <ChevronDown className="w-3.5 h-3.5 stroke-[1.5] text-zinc-400" />
          </button>

          {/* 2. Loyalty Card Wallet Trigger */}
          <button
            type="button"
            onClick={() => setLoyaltyDrawerOpen(true)}
            className="h-8 px-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 text-[13px] font-medium text-zinc-700 dark:text-zinc-300 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            aria-label="Open loyalty card wallet"
          >
            <CreditCard className="w-4 h-4 stroke-[1.5] text-zinc-500 dark:text-zinc-400" />
            <span className="hidden sm:inline">Cards</span>
            {walletCards.length > 0 && (
              <span className="text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
                {walletCards.length}
              </span>
            )}
          </button>

          {/* 3. Theme Toggle */}
          <button
            type="button"
            onClick={() =>
              setTheme(resolvedTheme === "dark" ? "light" : "dark")
            }
            className="w-8 h-8 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 inline-flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Toggle color theme"
          >
            {mounted && resolvedTheme === "dark" ? (
              <Sun className="w-4 h-4 stroke-[1.5]" />
            ) : (
              <Moon className="w-4 h-4 stroke-[1.5]" />
            )}
          </button>

          {/* 4. Trolley Trigger */}
          <Link
            href="/trolley"
            className="h-8 px-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors"
            aria-label="Open trolley"
          >
            <ShoppingCart className="w-4 h-4 stroke-[1.5]" />
            <span className="tabular-nums font-semibold">
              {totalTrolleyUnits}
            </span>
          </Link>
        </div>
      </div>
    </header>
  );
}
