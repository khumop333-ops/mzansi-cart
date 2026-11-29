"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Camera,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";
import { AISLE_DEFINITIONS, RETAILER_CATALOG } from "@/lib/constants";
import type { RankedProductDeal } from "@/lib/pricing-engine";
import { cn } from "@/lib/format";

export default function SubmitPricePage() {
  const [retailerSlug, setRetailerSlug] = useState<string>("shoprite");
  const [linkedProductId, setLinkedProductId] = useState<string>("");
  const [rawProductName, setRawProductName] = useState<string>("");
  const [packSize, setPackSize] = useState<string>("2kg");
  const [aisleSlug, setAisleSlug] = useState<string>("pantry-staples");
  const [submittedPriceRands, setSubmittedPriceRands] = useState<string>("46.99");
  const [regularPriceRands, setRegularPriceRands] = useState<string>("64.99");
  const [isSpecial, setIsSpecial] = useState<boolean>(true);
  const [isLoyalty, setIsLoyalty] = useState<boolean>(false);
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [catalogOptions, setCatalogOptions] = useState<RankedProductDeal[]>([]);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submittedSuccess, setSubmittedSuccess] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/products/search?aisle=all-specials")
      .then((res) => (res.ok ? res.json() : Promise.reject(res.statusText)))
      .then((data: { deals: RankedProductDeal[] }) => {
        setCatalogOptions(data.deals);
      })
      .catch(() => undefined);
  }, []);

  const handleProductPick = (prodId: string) => {
    setLinkedProductId(prodId);
    const match = catalogOptions.find((d) => d.product.id === prodId);
    if (match) {
      setRawProductName(match.product.canonicalName);
      setPackSize(match.product.packSize);
      setAisleSlug(match.product.aisleSlug);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setProofFile(file);
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setPreviewUrl(typeof reader.result === "string" ? reader.result : null);
      };
      reader.readAsDataURL(file);
    } else {
      setPreviewUrl(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);

    try {
      const formData = new FormData();
      formData.set("retailerSlug", retailerSlug);
      if (linkedProductId) formData.set("productId", linkedProductId);
      formData.set("rawProductName", rawProductName);
      formData.set("packSize", packSize);
      formData.set("aisleSlug", aisleSlug);
      formData.set("submittedPriceRands", submittedPriceRands);
      if (regularPriceRands.trim()) {
        formData.set("regularPriceRands", regularPriceRands);
      }
      formData.set("isSpecial", String(isSpecial));
      formData.set("isLoyalty", String(isLoyalty));
      if (proofFile) {
        formData.set("proofImage", proofFile);
      }

      const res = await fetch("/api/submissions", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? "Submission failed");
      }

      setSubmittedSuccess(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not submit price");
    } finally {
      setSubmitting(false);
    }
  };

  const selectableAisles = AISLE_DEFINITIONS.filter(
    (a) => a.slug !== "all-specials"
  );

  return (
    <div className="max-w-2xl mx-auto px-3 sm:px-5 py-6 pb-28 md:pb-16 space-y-5">
      <div>
        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 text-[11px] font-extrabold uppercase tracking-wider mb-1.5">
          <Sparkles className="w-3.5 h-3.5" />
          Community Price Watch
        </div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
          Spotted an In-Store Special or Shelf Price?
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
          Submit a shelf-tag or till-slip special from your local Shoprite,
          Boxer, Checkers, Pick n Pay, Woolworths, or SPAR to help fellow Mzansi
          shoppers save.
        </p>
      </div>

      {submittedSuccess ? (
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-800 p-8 text-center space-y-4 shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            Enkosi! Price Submitted for Verification
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Your spotted price for <strong>{rawProductName}</strong> (R{" "}
            {submittedPriceRands}) is now in the moderation queue. Once approved,
            it updates live across MzansiCart.
          </p>
          <div className="flex flex-wrap justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                setSubmittedSuccess(false);
                setRawProductName("");
                setLinkedProductId("");
              }}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
            >
              Submit Another Price
            </button>
            <Link
              href="/admin"
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Review in Admin Queue
            </Link>
          </div>
        </section>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4 shadow-xs"
        >
          {/* 1. Store Picker */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-2">
              1. Which store did you spot this price at?
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {RETAILER_CATALOG.map((r) => (
                <button
                  key={r.slug}
                  type="button"
                  onClick={() => setRetailerSlug(r.slug)}
                  className={cn(
                    "p-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 transition-all cursor-pointer",
                    retailerSlug === r.slug
                      ? "border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-slate-900 dark:text-white"
                      : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
                  )}
                >
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: r.brandColor }}
                  />
                  <span className="truncate">{r.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 2. Match Existing Catalog Item (Optional) */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              2. Match an existing catalog product (or leave blank for a new item)
            </label>
            <select
              value={linkedProductId}
              onChange={(e) => handleProductPick(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-xs text-slate-900 dark:text-white"
            >
              <option value="">-- Enter new or custom item below --</option>
              {catalogOptions.map((d) => (
                <option key={d.product.id} value={d.product.id}>
                  {d.product.canonicalName} ({d.product.packSize})
                </option>
              ))}
            </select>
          </div>

          {/* 3. Product Name, Pack Size & Aisle */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                Product Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Tastic Parboiled Rice"
                value={rawProductName}
                onChange={(e) => setRawProductName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                Pack Size *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. 2kg, 750ml"
                value={packSize}
                onChange={(e) => setPackSize(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                Supermarket Aisle
              </label>
              <select
                value={aisleSlug}
                onChange={(e) => setAisleSlug(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
              >
                {selectableAisles.map((a) => (
                  <option key={a.slug} value={a.slug}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                Spotted Price (ZAR) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.5"
                required
                value={submittedPriceRands}
                onChange={(e) => setSubmittedPriceRands(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                Regular Shelf Price (Optional)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.5"
                value={regularPriceRands}
                onChange={(e) => setRegularPriceRands(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {/* Promo Switches */}
          <div className="flex flex-wrap gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={isSpecial}
                onChange={(e) => setIsSpecial(e.target.checked)}
                className="rounded accent-emerald-600 w-4 h-4"
              />
              <span>This is a promotional / special price</span>
            </label>

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={isLoyalty}
                onChange={(e) => setIsLoyalty(e.target.checked)}
                className="rounded accent-emerald-600 w-4 h-4"
              />
              <span>Requires store loyalty card swipe</span>
            </label>
          </div>

          {/* Shelf-Tag / Till-Slip Photo Upload */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              Shelf-Tag or Till-Slip Photo (Optional)
            </label>
            <label className="flex flex-col items-center justify-center p-4 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-emerald-500 cursor-pointer bg-slate-50/60 dark:bg-slate-950/50 transition-colors">
              {previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewUrl}
                  alt="Shelf tag preview"
                  className="h-28 rounded-xl object-contain mb-2"
                />
              ) : (
                <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs font-semibold">
                  <Camera className="w-4 h-4 text-emerald-600" />
                  <span>Snap shelf tag or upload till slip (JPG/PNG)</span>
                  <Upload className="w-3.5 h-3.5" />
                </div>
              )}
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs font-semibold">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Submitting Price...</span>
              </>
            ) : (
              <span>Submit Spotted Price</span>
            )}
          </button>
        </form>
      )}
    </div>
  );
}
