"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ClipboardCheck,
  CreditCard,
  Percent,
  Wine,
  PlusCircle,
  ShoppingCart,
} from "lucide-react";
import { useShopper } from "@/context/shopper-context";
import { cn } from "@/lib/format";

export function BottomNav() {
  const pathname = usePathname();
  const { totalTrolleyUnits } = useShopper();

  const items = [
    {
      href: "/",
      label: "Specials",
      icon: Percent,
      active: pathname === "/",
    },
    {
      href: "/liquor",
      label: "Liquor 18+",
      icon: Wine,
      active: pathname === "/liquor",
    },
    {
      href: "/trolley",
      label: "Trolley",
      icon: ShoppingCart,
      active: pathname === "/trolley",
      badge: totalTrolleyUnits,
    },
    {
      href: "/checkout",
      label: "Lists",
      icon: ClipboardCheck,
      active: pathname === "/checkout",
    },
    {
      href: "/wallet",
      label: "Wallet",
      icon: CreditCard,
      active: pathname === "/wallet",
    },
  ];

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-[#09090B]/95 backdrop-blur-md border-t border-zinc-200 dark:border-zinc-800 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="max-w-md mx-auto grid grid-cols-5 px-2 py-1.5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative flex flex-col items-center justify-center py-1 rounded-lg text-[11px] font-medium transition-colors",
                item.active
                  ? "text-zinc-900 dark:text-zinc-100"
                  : "text-zinc-400 dark:text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300"
              )}
            >
              <div className="relative">
                <Icon className="w-4 h-4 stroke-[1.5]" />
                {typeof item.badge === "number" && item.badge > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[15px] h-[15px] px-1 rounded-full bg-[#15803D] text-white text-[9px] font-semibold tabular-nums flex items-center justify-center">
                    {item.badge}
                  </span>
                )}
              </div>
              <span className="mt-0.5">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
