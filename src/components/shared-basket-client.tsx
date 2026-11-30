"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Download, Share2 } from "lucide-react";
import type { StoreCheckoutPlan } from "@/lib/pricing-engine";
import { useShopper } from "@/context/shopper-context";
import { formatZar } from "@/lib/format";

export function SharedBasketClient({
  basketName,
  availableRetailerSlugs,
  rawItems,
  plan,
  whatsappUrl,
}: {
  basketName: string;
  availableRetailerSlugs: string[];
  rawItems: {
    productId: string;
    quantity: number;
    selectedRetailerSlug: string | null;
  }[];
  plan: StoreCheckoutPlan;
  whatsappUrl: string;
}) {
  const router = useRouter();
  const { replaceTrolley } = useShopper();

  const handleImport = () => {
    replaceTrolley(
      rawItems.map((i) => ({
        productId: i.productId,
        quantity: i.quantity,
        selectedRetailerSlug: i.selectedRetailerSlug,
      })),
      availableRetailerSlugs
    );
    router.push("/trolley");
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 pb-28 md:pb-16 space-y-5">
      {/* Header */}
      <section className="rounded-xl bg-white dark:bg-[#18181B] border border-zinc-200 dark:border-zinc-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[18px] font-semibold text-zinc-900 dark:text-zinc-100">
            {basketName}
          </h1>
          <p className="text-[13px] text-zinc-500 dark:text-zinc-400 mt-0.5 tabular-nums">
            {plan.storeLists.length}{" "}
            {plan.storeLists.length === 1 ? "store" : "stores"} ·{" "}
            <strong className="font-semibold text-zinc-900 dark:text-zinc-100">
              {formatZar(plan.assignedTrolleyTotalCents)}
            </strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleImport}
            className="h-9 px-3.5 rounded-lg bg-[#15803D] hover:bg-emerald-800 text-white text-[13px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4 stroke-[1.5]" />
            <span>Import to Trolley</span>
          </button>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="h-9 px-3.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-[13px] font-medium text-zinc-800 dark:text-zinc-200 inline-flex items-center gap-1.5"
          >
            <Share2 className="w-4 h-4 stroke-[1.5]" />
            <span>WhatsApp</span>
          </a>
        </div>
      </section>

      {/* Receipt Cards */}
      <div className="space-y-4">
        {plan.storeLists.map((list) => (
          <section
            key={list.retailer.slug}
            className="rounded-xl bg-white dark:bg-[#18181B] border border-zinc-200 dark:border-zinc-800 overflow-hidden"
          >
            <div className="px-4 py-3.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2 tabular-nums">
              <div className="flex items-center gap-2">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: list.retailer.brandColor }}
                />
                <h2 className="text-[15px] font-semibold text-zinc-900 dark:text-zinc-100">
                  {list.retailer.name}
                </h2>
                <span className="text-[13px] text-zinc-500">
                  — {list.itemCount} {list.itemCount === 1 ? "item" : "items"}
                </span>
              </div>
              <span className="text-[15px] font-semibold text-zinc-900 dark:text-zinc-100">
                {formatZar(list.subtotalCents)}
              </span>
            </div>

            <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
              {list.items.map((item) => (
                <div
                  key={item.productId}
                  className="px-4 py-3 flex items-center justify-between gap-3 text-[14px] tabular-nums"
                >
                  <span className="text-zinc-900 dark:text-zinc-100">
                    <span className="font-medium">{item.quantity}×</span>{" "}
                    {item.name}{" "}
                    <span className="text-zinc-400 text-[13px]">
                      ({item.packSize})
                    </span>
                  </span>
                  <span className="font-medium text-zinc-900 dark:text-zinc-100 shrink-0">
                    {formatZar(item.lineTotalCents)}
                  </span>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
