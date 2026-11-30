"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Barcode,
  Check,
  Copy,
  Link2,
  Loader2,
  RotateCcw,
  Share2,
  ShoppingCart,
} from "lucide-react";
import type { StoreCheckoutPlan } from "@/lib/pricing-engine";
import { useShopper } from "@/context/shopper-context";
import { pricingNameToProgramSlug } from "@/lib/loyalty-scanner";
import { cn, formatZar } from "@/lib/format";

export default function CheckoutPage() {
  const {
    trolley,
    availableStores,
    activeLoyaltyCards,
    hydrated,
    checkedOffKeys,
    toggleCheckOff,
    clearCheckedOff,
    replaceTrolley,
    findWalletCardForProgram,
    openTillCard,
    openScannerModal,
  } = useShopper();

  const [plan, setPlan] = useState<StoreCheckoutPlan | null>(null);
  const [whatsappText, setWhatsappText] = useState<string>("");
  const [whatsappUrl, setWhatsappUrl] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);

  const [copiedList, setCopiedList] = useState<boolean>(false);
  const [savingLink, setSavingLink] = useState<boolean>(false);
  const [copiedShareLink, setCopiedShareLink] = useState<boolean>(false);

  useEffect(() => {
    if (!hydrated) return;
    if (trolley.length === 0) {
      setPlan(null);
      return;
    }

    const controller = new AbortController();
    setLoading(true);

    fetch("/api/trolley/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: trolley,
        availableRetailerSlugs: availableStores,
        activeLoyaltyCards,
      }),
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : Promise.reject(res.statusText)))
      .then(
        (data: {
          plan: StoreCheckoutPlan;
          whatsappText: string;
          whatsappUrl: string;
        }) => {
          setPlan(data.plan);
          setWhatsappText(data.whatsappText);
          setWhatsappUrl(data.whatsappUrl);
        }
      )
      .catch((err) => {
        if (err?.name !== "AbortError") {
          console.error("Checkout plan failed", err);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [hydrated, trolley, availableStores, activeLoyaltyCards]);

  const handleCopyFullList = async () => {
    if (!whatsappText) return;
    try {
      await navigator.clipboard.writeText(whatsappText);
      setCopiedList(true);
      setTimeout(() => setCopiedList(false), 2200);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleSaveShareableLink = async () => {
    if (trolley.length === 0) return;
    setSavingLink(true);
    try {
      const res = await fetch("/api/baskets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "MzansiCart List",
          availableRetailerSlugs: availableStores,
          items: trolley,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { shareToken: string };
        const fullUrl = `${window.location.origin}/shared/${data.shareToken}`;
        await navigator.clipboard.writeText(fullUrl).catch(() => undefined);
        setCopiedShareLink(true);
        setTimeout(() => setCopiedShareLink(false), 2400);
      }
    } finally {
      setSavingLink(false);
    }
  };

  const handleLoadSample = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/baskets/month-end-mzansi");
      if (res.ok) {
        const data = (await res.json()) as {
          basket: { availableRetailerSlugs: string[] };
          rawItems: {
            productId: string;
            quantity: number;
            selectedRetailerSlug: string | null;
          }[];
        };
        replaceTrolley(data.rawItems, data.basket.availableRetailerSlugs);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 pb-28 md:pb-16 space-y-5">
      {/* Compact Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <Link
            href="/trolley"
            className="inline-flex items-center gap-1 text-[12px] font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5 stroke-[1.5]" />
            <span>Trolley</span>
          </Link>
          <h1 className="text-[18px] font-semibold text-zinc-900 dark:text-zinc-100">
            Store Lists
          </h1>
        </div>

        {checkedOffKeys.length > 0 && (
          <button
            type="button"
            onClick={clearCheckedOff}
            className="h-8 px-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] text-[12px] font-medium text-zinc-600 dark:text-zinc-300 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 stroke-[1.5]" />
            <span>Uncheck all</span>
          </button>
        )}
      </div>

      {/* Empty State */}
      {trolley.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-[#18181B] border border-zinc-200 dark:border-zinc-800 p-10 text-center space-y-4">
          <ShoppingCart className="w-6 h-6 stroke-[1.5] text-zinc-400 mx-auto" />
          <div className="space-y-1">
            <h2 className="text-[15px] font-medium text-zinc-900 dark:text-zinc-100">
              No store lists yet
            </h2>
            <p className="text-[13px] text-zinc-500 dark:text-zinc-400">
              Add items to your trolley first.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            <Link
              href="/"
              className="h-9 px-4 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-[13px] font-medium inline-flex items-center"
            >
              Browse Specials
            </Link>
            <button
              type="button"
              onClick={handleLoadSample}
              className="h-9 px-4 rounded-lg border border-zinc-200 dark:border-zinc-800 text-[13px] font-medium text-zinc-700 dark:text-zinc-300 cursor-pointer"
            >
              Load sample list
            </button>
          </div>
        </div>
      ) : loading && !plan ? (
        <div className="p-10 rounded-xl bg-white dark:bg-[#18181B] border border-zinc-200 dark:border-zinc-800 flex items-center justify-center gap-2 text-[13px] text-zinc-500">
          <Loader2 className="w-4 h-4 stroke-[1.5] animate-spin" />
          <span>Preparing store lists...</span>
        </div>
      ) : (
        plan && (
          <>
            {/* Printable Receipt-Style Store Cards */}
            <div className="space-y-4">
              {plan.storeLists.map((storeList) => {
                const programName = storeList.retailer.loyaltyProgramName;
                const savedCard = programName
                  ? findWalletCardForProgram(programName)
                  : null;
                const targetSlug = programName
                  ? pricingNameToProgramSlug(programName)
                  : null;

                return (
                  <section
                    key={storeList.retailer.slug}
                    className="rounded-xl bg-white dark:bg-[#18181B] border border-zinc-200 dark:border-zinc-800 overflow-hidden"
                  >
                    {/* Plain Receipt Header */}
                    <div className="px-4 py-3.5 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{
                            backgroundColor: storeList.retailer.brandColor,
                          }}
                        />
                        <h2 className="text-[15px] font-semibold text-zinc-900 dark:text-zinc-100">
                          {storeList.retailer.name}
                        </h2>
                        <span className="text-[13px] text-zinc-500 dark:text-zinc-400 tabular-nums">
                          — {storeList.itemCount}{" "}
                          {storeList.itemCount === 1 ? "item" : "items"} ·{" "}
                          <strong className="font-semibold text-zinc-900 dark:text-zinc-100">
                            {formatZar(storeList.subtotalCents)}
                          </strong>
                        </span>
                      </div>

                      {storeList.requiresLoyaltyCard && programName && (
                        <div>
                          {savedCard ? (
                            <button
                              type="button"
                              onClick={() => openTillCard(savedCard)}
                              className="h-7 px-2.5 rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:border-zinc-300 text-[12px] font-medium text-zinc-800 dark:text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Barcode className="w-3.5 h-3.5 stroke-[1.5]" />
                              <span>{programName} barcode</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openScannerModal(targetSlug)}
                              className="h-7 px-2.5 rounded-md border border-zinc-200 dark:border-zinc-700 text-[12px] font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 cursor-pointer"
                            >
                              Swipe {programName} · + Add card
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Simple Checkable Receipt Rows */}
                    <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                      {storeList.items.map((item) => {
                        const checkKey = `${storeList.retailer.slug}:${item.productId}`;
                        const isChecked = checkedOffKeys.includes(checkKey);

                        return (
                          <button
                            key={item.productId}
                            type="button"
                            onClick={() => toggleCheckOff(checkKey)}
                            className={cn(
                              "w-full px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors hover:bg-zinc-50/80 dark:hover:bg-zinc-800/30 cursor-pointer",
                              isChecked && "opacity-50"
                            )}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span
                                className={cn(
                                  "w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors",
                                  isChecked
                                    ? "bg-zinc-900 border-zinc-900 dark:bg-zinc-100 dark:border-zinc-100 text-white dark:text-zinc-900"
                                    : "border-zinc-300 dark:border-zinc-600"
                                )}
                              >
                                {isChecked && (
                                  <Check className="w-3 h-3 stroke-[2.25]" />
                                )}
                              </span>

                              <div className="min-w-0">
                                <span
                                  className={cn(
                                    "text-[14px] text-zinc-900 dark:text-zinc-100 tabular-nums",
                                    isChecked && "line-through"
                                  )}
                                >
                                  <span className="font-medium">
                                    {item.quantity}×
                                  </span>{" "}
                                  {item.name}{" "}
                                  <span className="text-zinc-400 text-[13px]">
                                    ({item.packSize})
                                  </span>
                                </span>
                              </div>
                            </div>

                            <span
                              className={cn(
                                "text-[14px] font-medium text-zinc-900 dark:text-zinc-100 tabular-nums shrink-0",
                                isChecked && "line-through"
                              )}
                            >
                              {formatZar(item.lineTotalCents)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>

            {/* Quiet Receipt Total + Utility Actions */}
            <div className="rounded-xl bg-white dark:bg-[#18181B] border border-zinc-200 dark:border-zinc-800 p-4 space-y-4">
              <div className="flex items-baseline justify-between gap-3 tabular-nums">
                <div>
                  <span className="text-[14px] font-medium text-zinc-700 dark:text-zinc-300">
                    Combined Total
                  </span>
                  {plan.assignedTrolleySavingsVsRegularCents > 0 && (
                    <span className="block text-[12px] text-[#15803D] dark:text-emerald-400">
                      Saving{" "}
                      {formatZar(plan.assignedTrolleySavingsVsRegularCents)} vs
                      regular shelf prices
                    </span>
                  )}
                </div>
                <span className="text-[20px] font-semibold text-zinc-900 dark:text-zinc-100">
                  {formatZar(plan.assignedTrolleyTotalCents)}
                </span>
              </div>

              <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyFullList}
                    className="h-9 px-3.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-[13px] font-medium text-zinc-800 dark:text-zinc-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {copiedList ? (
                      <>
                        <Check className="w-4 h-4 stroke-[1.5] text-[#15803D]" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 stroke-[1.5]" />
                        <span>Copy List</span>
                      </>
                    )}
                  </button>

                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-9 px-3.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Share2 className="w-4 h-4 stroke-[1.5]" />
                    <span>Share to WhatsApp</span>
                  </a>
                </div>

                <button
                  type="button"
                  onClick={handleSaveShareableLink}
                  disabled={savingLink}
                  className="h-9 px-2.5 text-[12px] font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 inline-flex items-center gap-1 cursor-pointer"
                >
                  {savingLink ? (
                    <Loader2 className="w-3.5 h-3.5 stroke-[1.5] animate-spin" />
                  ) : (
                    <Link2 className="w-3.5 h-3.5 stroke-[1.5]" />
                  )}
                  <span>
                    {copiedShareLink ? "Web link copied" : "Copy web link"}
                  </span>
                </button>
              </div>
            </div>
          </>
        )
      )}
    </div>
  );
}
