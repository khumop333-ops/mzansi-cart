"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Barcode,
  Camera,
  Check,
  CheckCircle2,
  ClipboardCopy,
  CreditCard,
  ExternalLink,
  Loader2,
  MessageCircle,
  RotateCcw,
  Share2,
  ShoppingCart,
  Sparkles,
} from "lucide-react";
import type { StoreCheckoutPlan } from "@/lib/pricing-engine";
import { ProductIllustration } from "@/components/product-illustration";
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

  const [checkOffMode, setCheckOffMode] = useState<boolean>(true);
  const [copiedList, setCopiedList] = useState<boolean>(false);
  const [savingLink, setSavingLink] = useState<boolean>(false);
  const [sharedPath, setSharedPath] = useState<string | null>(null);
  const [copiedShareLink, setCopiedShareLink] = useState<boolean>(false);
  const [showTextPreview, setShowTextPreview] = useState<boolean>(false);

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
      setTimeout(() => setCopiedList(false), 2400);
    } catch {
      setShowTextPreview(true);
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
          name: "My Mzansi Grocery List",
          availableRetailerSlugs: availableStores,
          items: trolley,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { shareToken: string };
        const fullUrl = `${window.location.origin}/shared/${data.shareToken}`;
        setSharedPath(fullUrl);
        await navigator.clipboard.writeText(fullUrl).catch(() => undefined);
        setCopiedShareLink(true);
        setTimeout(() => setCopiedShareLink(false), 2500);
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
    <div className="max-w-4xl mx-auto px-3 sm:px-5 py-5 pb-28 md:pb-16 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Link
            href="/trolley"
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Trolley &amp; Store Chooser
          </Link>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            Store-by-Store Grocery Checklists
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Grouped by each chosen store so you can walk in, check off items by
            aisle, and share on WhatsApp.
          </p>
        </div>

        {plan && plan.storeLists.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCheckOffMode((v) => !v)}
              className={cn(
                "px-3.5 py-2 rounded-xl text-xs font-bold border inline-flex items-center gap-1.5 cursor-pointer transition-colors",
                checkOffMode
                  ? "bg-emerald-600 text-white border-emerald-600"
                  : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800"
              )}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Check-Off Mode {checkOffMode ? "ON" : "OFF"}
            </button>
            {checkedOffKeys.length > 0 && (
              <button
                type="button"
                onClick={clearCheckedOff}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 inline-flex items-center gap-1 cursor-pointer"
                title="Uncheck all items"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            )}
          </div>
        )}
      </div>

      {/* Empty State */}
      {trolley.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center space-y-4">
          <ShoppingCart className="w-10 h-10 text-emerald-600 mx-auto" />
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              No items in your trolley yet
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto mt-1">
              Add items from the specials feed or load our sample Shoprite +
              Boxer trolley to generate your store-by-store shopping lists.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2.5">
            <Link
              href="/"
              className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
            >
              Browse Specials
            </Link>
            <button
              type="button"
              onClick={handleLoadSample}
              className="px-5 py-2.5 rounded-xl border border-emerald-500 text-emerald-700 dark:text-emerald-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Load Sample Shoprite + Boxer Checklist
            </button>
          </div>
        </div>
      ) : loading && !plan ? (
        <div className="p-10 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center gap-2 text-xs text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
          <span>Building your store-by-store shopping lists...</span>
        </div>
      ) : (
        plan && (
          <>
            {/* Top Summary + Share / Export Action Bar */}
            <section className="rounded-3xl bg-slate-900 dark:bg-slate-900 text-white p-5 shadow-md space-y-4 border border-slate-800">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-400">
                    Ready to Shop • {plan.storeLists.length}{" "}
                    {plan.storeLists.length === 1 ? "Store" : "Stores"}
                  </span>
                  <div className="text-2xl sm:text-3xl font-extrabold mt-0.5">
                    {formatZar(plan.assignedTrolleyTotalCents)}
                  </div>
                  {plan.assignedTrolleySavingsVsRegularCents > 0 && (
                    <p className="text-xs text-emerald-300 font-semibold mt-0.5">
                      Saving{" "}
                      {formatZar(plan.assignedTrolleySavingsVsRegularCents)} on
                      active specials &amp; loyalty deals
                    </p>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyFullList}
                    className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {copiedList ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-400" />
                        <span>Copied Full List!</span>
                      </>
                    ) : (
                      <>
                        <ClipboardCopy className="w-4 h-4" />
                        <span>Copy Full List</span>
                      </>
                    )}
                  </button>

                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2.5 rounded-xl bg-[#25D366] hover:opacity-95 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs transition-opacity"
                  >
                    <MessageCircle className="w-4 h-4 fill-slate-950" />
                    <span>Share on WhatsApp</span>
                  </a>

                  <button
                    type="button"
                    onClick={handleSaveShareableLink}
                    disabled={savingLink}
                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {savingLink ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Share2 className="w-4 h-4" />
                    )}
                    <span>
                      {copiedShareLink ? "Link Copied!" : "Get Share Link"}
                    </span>
                  </button>
                </div>
              </div>

              {sharedPath && (
                <div className="p-3 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-between gap-2 text-xs">
                  <span className="truncate text-emerald-200 font-mono">
                    {sharedPath}
                  </span>
                  <Link
                    href={sharedPath.replace(/^https?:\/\/[^/]+/, "")}
                    className="inline-flex items-center gap-1 font-bold text-white shrink-0 hover:underline"
                  >
                    <span>Open</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}

              <div className="pt-1 flex items-center justify-between text-xs text-slate-400">
                <button
                  type="button"
                  onClick={() => setShowTextPreview((v) => !v)}
                  className="text-emerald-400 hover:underline font-semibold cursor-pointer"
                >
                  {showTextPreview
                    ? "Hide formatted WhatsApp preview"
                    : "Preview formatted WhatsApp list"}
                </button>
                <span>Tap any item below to check it off in-store</span>
              </div>

              {showTextPreview && (
                <pre className="p-3.5 rounded-2xl bg-slate-950 text-slate-200 text-xs font-mono whitespace-pre-wrap border border-slate-800 leading-relaxed">
                  {whatsappText}
                </pre>
              )}
            </section>

            {/* Grouped Store-by-Store Shopping Lists */}
            <div className="space-y-4">
              {plan.storeLists.map((storeList) => {
                const storeKeys = storeList.items.map(
                  (i) => `${storeList.retailer.slug}:${i.productId}`
                );
                const checkedCount = storeKeys.filter((k) =>
                  checkedOffKeys.includes(k)
                ).length;
                const progressPct =
                  storeList.items.length > 0
                    ? Math.round((checkedCount / storeList.items.length) * 100)
                    : 0;

                return (
                  <section
                    key={storeList.retailer.slug}
                    className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs"
                  >
                    {/* Retailer Banner Header */}
                    <div
                      className="p-4 sm:px-5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      style={{ backgroundColor: storeList.retailer.brandColor }}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-base sm:text-lg font-extrabold tracking-tight">
                            {storeList.retailer.name} — Get these items
                          </h2>
                          <span className="px-2 py-0.5 rounded-full bg-black/25 text-xs font-bold">
                            {storeList.itemCount}{" "}
                            {storeList.itemCount === 1 ? "item" : "items"}
                          </span>
                        </div>
                        {storeList.requiresLoyaltyCard && (() => {
                          const programName =
                            storeList.retailer.loyaltyProgramName;
                          const savedCard = programName
                            ? findWalletCardForProgram(programName)
                            : null;
                          const targetSlug = programName
                            ? pricingNameToProgramSlug(programName)
                            : null;

                          return (
                            <div className="flex flex-wrap items-center gap-2 text-xs text-white/95 font-medium mt-1.5">
                              <span className="inline-flex items-center gap-1">
                                <CreditCard className="w-3.5 h-3.5" />
                                <span>
                                  Remember to swipe{" "}
                                  <strong>{programName}</strong> at the till
                                </span>
                              </span>

                              {savedCard ? (
                                <button
                                  type="button"
                                  onClick={() => openTillCard(savedCard)}
                                  className="px-3 py-1 rounded-full bg-white text-slate-950 hover:bg-slate-100 text-[11px] font-extrabold inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
                                >
                                  <Barcode className="w-3.5 h-3.5" />
                                  <span>Show {programName} Barcode</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => openScannerModal(targetSlug)}
                                  className="px-2.5 py-1 rounded-full bg-black/30 hover:bg-black/45 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Camera className="w-3 h-3" />
                                  <span>+ Scan {programName} Card</span>
                                </button>
                              )}
                            </div>
                          );
                        })()}
                      </div>

                      <div className="sm:text-right">
                        <div className="text-[11px] uppercase tracking-wider text-white/80 font-semibold">
                          Store Subtotal
                        </div>
                        <div className="text-xl font-extrabold leading-none">
                          {formatZar(storeList.subtotalCents)}
                        </div>
                      </div>
                    </div>

                    {/* In-Store Progress Bar */}
                    {checkOffMode && (
                      <div className="px-5 py-2 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-3 text-xs">
                        <span className="font-semibold text-slate-600 dark:text-slate-300">
                          In-store progress: {checkedCount} of{" "}
                          {storeList.items.length} checked off
                        </span>
                        <div className="w-32 h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-emerald-600 transition-all duration-300"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Store Checklist Items */}
                    <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                      {storeList.items.map((item) => {
                        const checkKey = `${storeList.retailer.slug}:${item.productId}`;
                        const isChecked = checkedOffKeys.includes(checkKey);

                        return (
                          <div
                            key={item.productId}
                            onClick={() => {
                              if (checkOffMode) toggleCheckOff(checkKey);
                            }}
                            className={cn(
                              "p-4 sm:px-5 flex items-center justify-between gap-3 transition-colors",
                              checkOffMode &&
                                "cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40",
                              isChecked &&
                                "bg-emerald-50/40 dark:bg-emerald-950/20 opacity-65"
                            )}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              {checkOffMode && (
                                <span
                                  className={cn(
                                    "w-6 h-6 rounded-lg border-2 flex items-center justify-center shrink-0 transition-colors",
                                    isChecked
                                      ? "bg-emerald-600 border-emerald-600 text-white"
                                      : "border-slate-300 dark:border-slate-600"
                                  )}
                                >
                                  {isChecked && (
                                    <Check className="w-4 h-4 stroke-[3]" />
                                  )}
                                </span>
                              )}

                              <ProductIllustration
                                imageUrl={item.imageUrl}
                                aisleSlug={item.aisleSlug}
                                brand={item.brand}
                                packSize={item.packSize}
                                size="sm"
                              />

                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-600 dark:text-slate-300">
                                    {item.aisleName}
                                  </span>
                                  {item.isSpecial && (
                                    <span className="px-2 py-0.5 rounded bg-rose-100 dark:bg-rose-950/80 text-[10px] font-extrabold text-rose-700 dark:text-rose-300">
                                      {item.promoApplied ?? "SPECIAL"}
                                    </span>
                                  )}
                                </div>
                                <div
                                  className={cn(
                                    "font-bold text-sm text-slate-900 dark:text-white mt-0.5",
                                    isChecked && "line-through"
                                  )}
                                >
                                  {item.quantity}x {item.name}
                                </div>
                                <div className="text-xs text-slate-500 dark:text-slate-400">
                                  {item.packSize} •{" "}
                                  {formatZar(item.unitPriceCents)} each
                                </div>
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <div className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                                {formatZar(item.lineTotalCents)}
                              </div>
                              {item.lineSavingsCents > 0 && (
                                <div className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                                  Saved {formatZar(item.lineSavingsCents)}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          </>
        )
      )}
    </div>
  );
}
