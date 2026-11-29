"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BadgePercent,
  ClipboardCheck,
  PlusCircle,
  ShieldCheck,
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
      icon: BadgePercent,
      active: pathname === "/",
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
      label: "Store Lists",
      icon: ClipboardCheck,
      active: pathname === "/checkout",
    },
    {
      href: "/submit",
      label: "Submit",
      icon: PlusCircle,
      active: pathname === "/submit",
    },
    {
      href: "/admin",
      label: "Admin",
      icon: ShieldCheck,
      active: pathname === "/admin",
    },
  ];

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="max-w-md mx-auto grid grid-cols-5 px-1 py-1.5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative flex flex-col items-center justify-center py-1 rounded-xl text-[11px] font-semibold transition-colors",
                item.active
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
              )}
            >
              <div className="relative">
                <Icon className="w-5 h-5" />
                {typeof item.badge === "number" && item.badge > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[17px] h-[17px] px-1 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold flex items-center justify-center">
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
