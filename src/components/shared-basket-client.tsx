"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Download, MessageCircle, Store } from "lucide-react";
import type { StoreCheckoutPlan } from "@/lib/pricing-engine";
import { ProductIllustration } from "@/components/product-illustration";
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
    <div className="max-w-4xl mx-auto px-3 sm:px-5 py-6 pb-28 md:pb-16 space-y-5">
      <section className="rounded-3xl bg-slate-900 text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500 text-slate-950 text-[11px] font-extrabold uppercase">
            <Store className="w-3 h-3" />
            Shared Mzansi Trolley
          </span>
          <h1 className="text-xl sm:text-2xl font-extrabold mt-2">
            {basketName}
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            Configured for:{" "}
            <strong>{availableRetailerSlugs.join(", ")}</strong> • Total:{" "}
            <strong>{formatZar(plan.assignedTrolleyTotalCents)}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleImport}
            className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Import to My Trolley
          </button>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <MessageCircle className="w-4 h-4" />
            WhatsApp
          </a>
        </div>
      </section>

      <div className="space-y-4">
        {plan.storeLists.map((list) => (
          <section
            key={list.retailer.slug}
            className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden"
          >
            <div
              className="p-4 text-white flex items-center justify-between"
              style={{ backgroundColor: list.retailer.brandColor }}
            >
              <h2 className="font-extrabold text-base">
                {list.retailer.name} — {list.itemCount}{" "}
                {list.itemCount === 1 ? "item" : "items"}
              </h2>
              <span className="font-extrabold text-lg">
                {formatZar(list.subtotalCents)}
              </span>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {list.items.map((item) => (
                <div
                  key={item.productId}
                  className="p-4 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <ProductIllustration
                      imageUrl={item.imageUrl}
                      aisleSlug={item.aisleSlug}
                      brand={item.brand}
                      packSize={item.packSize}
                      size="sm"
                    />
                    <div>
                      <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase">
                        {item.aisleName}
                      </span>
                      <div className="font-bold text-sm text-slate-900 dark:text-white">
                        {item.quantity}x {item.name}
                      </div>
                      <div className="text-xs text-slate-500">
                        {item.packSize}
                      </div>
                    </div>
                  </div>
                  <div className="font-extrabold text-sm text-slate-900 dark:text-white">
                    {formatZar(item.lineTotalCents)}
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
