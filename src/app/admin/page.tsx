"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Bot,
  Check,
  FileScan,
  Loader2,
  Play,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  X,
} from "lucide-react";
import { cn, formatZar } from "@/lib/format";

interface QueueSubmission {
  id: string;
  rawProductName: string;
  packSize: string | null;
  aisleSlug: string | null;
  submittedPriceCents: number;
  regularPriceCents: number | null;
  isSpecial: boolean;
  isLoyalty: boolean;
  submissionSource: string;
  proofImageUrl: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  retailer: {
    id: number;
    name: string;
    slug: string;
    brandColor: string;
  } | null;
  matchedProduct: {
    id: string;
    canonicalName: string;
  } | null;
}

export default function AdminModerationPage() {
  const [submissions, setSubmissions] = useState<QueueSubmission[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [moderatingId, setModeratingId] = useState<string | null>(null);
  const [runningJob, setRunningJob] = useState<string | null>(null);
  const [jobMessage, setJobMessage] = useState<string | null>(null);
  const [filterTab, setFilterTab] = useState<"pending" | "all">("pending");

  const loadQueue = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/review-queue");
      if (res.ok) {
        const data = (await res.json()) as { submissions: QueueSubmission[] };
        setSubmissions(data.submissions);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const handleModerate = async (
    id: string,
    decision: "approved" | "rejected"
  ) => {
    setModeratingId(id);
    try {
      const res = await fetch(`/api/admin/submissions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: decision }),
      });
      if (res.ok) {
        await loadQueue();
        setJobMessage(
          decision === "approved"
            ? "Submission approved and published to live store prices!"
            : "Submission marked as rejected."
        );
      }
    } finally {
      setModeratingId(null);
    }
  };

  const triggerPipelineJob = async (
    label: string,
    payload: Record<string, unknown>
  ) => {
    setRunningJob(label);
    setJobMessage(null);
    try {
      const res = await fetch("/api/admin/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok) {
        await loadQueue();
        setJobMessage(
          `${label} finished: ${JSON.stringify(data.result)}`
        );
      }
    } finally {
      setRunningJob(null);
    }
  };

  const visibleRows =
    filterTab === "pending"
      ? submissions.filter((s) => s.status === "pending")
      : submissions;

  const pendingCount = submissions.filter((s) => s.status === "pending").length;

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-5 py-6 pb-28 md:pb-16 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-900 dark:bg-emerald-950 text-white dark:text-emerald-300 text-[11px] font-extrabold uppercase tracking-wider mb-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            Moderation &amp; Ingestion Ops
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            Admin Price Verification &amp; Scraper Queue
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Approve weekly pamphlet OCR extractions and crowdsourced shopper
            submissions before they publish to live MzansiCart prices.
          </p>
        </div>

        <button
          type="button"
          onClick={loadQueue}
          className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-bold inline-flex items-center gap-1.5 self-start cursor-pointer"
        >
          <RefreshCw className={cn("w-3.5 h-3.5", loading && "animate-spin")} />
          Refresh Queue
        </button>
      </div>

      {/* Background Pipeline Runners */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3 shadow-2xs">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
          <Bot className="w-4 h-4 text-emerald-600" />
          Inngest Scraping &amp; Multimodal Pamphlet OCR Workers
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={runningJob !== null}
            onClick={() =>
              triggerPipelineJob("Boxer Flyer OCR", {
                job: "parse-weekly-leaflet-ocr",
                retailerSlug: "boxer",
              })
            }
            className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <FileScan className="w-3.5 h-3.5" />
            Extract Boxer Pamphlet (OCR)
          </button>

          <button
            type="button"
            disabled={runningJob !== null}
            onClick={() =>
              triggerPipelineJob("Shoprite Flyer OCR", {
                job: "parse-weekly-leaflet-ocr",
                retailerSlug: "shoprite",
              })
            }
            className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <FileScan className="w-3.5 h-3.5" />
            Extract Shoprite Pamphlet (OCR)
          </button>

          <button
            type="button"
            disabled={runningJob !== null}
            onClick={() =>
              triggerPipelineJob("Checkers Sixty60 Scrape", {
                job: "ingest-retailer-catalog",
                retailerSlug: "checkers",
              })
            }
            className="px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5" />
            Scrape Checkers Sixty60
          </button>

          <button
            type="button"
            disabled={runningJob !== null}
            onClick={() =>
              triggerPipelineJob("Pick n Pay Scrape", {
                job: "ingest-retailer-catalog",
                retailerSlug: "pick-n-pay",
              })
            }
            className="px-3.5 py-2 rounded-xl bg-blue-800 hover:bg-blue-900 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5" />
            Scrape Pick n Pay asap!
          </button>

          <button
            type="button"
            disabled={runningJob !== null}
            onClick={() =>
              triggerPipelineJob("Price-Drop Alert Sweep", {
                job: "check-price-alerts",
              })
            }
            className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            Sweep Price Alerts
          </button>
        </div>

        {runningJob && (
          <div className="text-xs text-emerald-600 font-semibold flex items-center gap-1.5">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            Running {runningJob}...
          </div>
        )}

        {jobMessage && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200 font-medium break-all">
            {jobMessage}
          </div>
        )}
      </section>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setFilterTab("pending")}
          className={cn(
            "px-4 py-2 rounded-xl text-xs font-bold cursor-pointer",
            filterTab === "pending"
              ? "bg-slate-900 dark:bg-emerald-600 text-white"
              : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800"
          )}
        >
          Pending Review ({pendingCount})
        </button>
        <button
          type="button"
          onClick={() => setFilterTab("all")}
          className={cn(
            "px-4 py-2 rounded-xl text-xs font-bold cursor-pointer",
            filterTab === "all"
              ? "bg-slate-900 dark:bg-emerald-600 text-white"
              : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800"
          )}
        >
          All Submissions ({submissions.length})
        </button>
      </div>

      {/* Moderation Table / Cards */}
      <section className="space-y-2.5">
        {loading ? (
          <div className="p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center gap-2 text-xs text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
            <span>Loading moderation queue...</span>
          </div>
        ) : visibleRows.length === 0 ? (
          <div className="p-10 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500">
            All caught up! Run a Pamphlet OCR job above or{" "}
            <Link href="/submit" className="text-emerald-600 font-bold underline">
              submit a shelf price
            </Link>{" "}
            to stage new items.
          </div>
        ) : (
          visibleRows.map((sub) => (
            <div
              key={sub.id}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  {sub.retailer && (
                    <span
                      className="px-2 py-0.5 rounded text-[10px] font-extrabold text-white"
                      style={{ backgroundColor: sub.retailer.brandColor }}
                    >
                      {sub.retailer.name}
                    </span>
                  )}
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold",
                      sub.submissionSource === "leaflet_ocr"
                        ? "bg-purple-100 text-purple-800 dark:bg-purple-950/70 dark:text-purple-300"
                        : "bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300"
                    )}
                  >
                    {sub.submissionSource === "leaflet_ocr" ? (
                      <>
                        <FileScan className="w-3 h-3" />
                        Leaflet OCR
                      </>
                    ) : (
                      <>
                        <UserCheck className="w-3 h-3" />
                        Shopper Tag
                      </>
                    )}
                  </span>
                  <span
                    className={cn(
                      "px-2 py-0.5 rounded text-[10px] font-bold uppercase",
                      sub.status === "pending" &&
                        "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
                      sub.status === "approved" &&
                        "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
                      sub.status === "rejected" &&
                        "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                    )}
                  >
                    {sub.status}
                  </span>
                </div>

                <div className="font-bold text-sm text-slate-900 dark:text-white">
                  {sub.rawProductName}{" "}
                  {sub.packSize && (
                    <span className="text-slate-500 font-normal">
                      ({sub.packSize})
                    </span>
                  )}
                </div>

                <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2 flex-wrap">
                  {sub.matchedProduct ? (
                    <span>
                      Linked SKU:{" "}
                      <Link
                        href={`/product/${sub.matchedProduct.id}`}
                        className="text-emerald-600 dark:text-emerald-400 font-semibold hover:underline"
                      >
                        {sub.matchedProduct.canonicalName}
                      </Link>
                    </span>
                  ) : (
                    <span>New SKU (will create canonical product on approve)</span>
                  )}
                  {sub.isLoyalty && <span>• Loyalty Card Required</span>}
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                <div className="text-right">
                  <div className="text-base font-extrabold text-slate-900 dark:text-white">
                    {formatZar(sub.submittedPriceCents)}
                  </div>
                  {sub.regularPriceCents && (
                    <div className="text-[11px] text-slate-400 line-through">
                      Was {formatZar(sub.regularPriceCents)}
                    </div>
                  )}
                </div>

                {sub.status === "pending" && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={moderatingId === sub.id}
                      onClick={() => handleModerate(sub.id, "approved")}
                      className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={moderatingId === sub.id}
                      onClick={() => handleModerate(sub.id, "rejected")}
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      Reject
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
