"use client";

import { useEffect, useState } from "react";
import type { SaRegion } from "@/db/schema";
import { useShopper } from "@/context/shopper-context";
import { selectComparisons } from "@/lib/verified-comparisons";

function money(cents: number) { return `R${(cents / 100).toFixed(2)}`; }

export function PriceComparison({ region, stores, query }: { region: SaRegion; stores: string[]; query: string }) {
  const [now, setNow] = useState<Date | null>(null);
  const { setStoresModalOpen } = useShopper();
  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);
  if (!now) return null;
  const comparisons = selectComparisons(region, stores, now, query);
  return <section className="rounded-xl border border-blue-200 bg-blue-50/60 dark:bg-blue-950/20 dark:border-blue-900 p-4 space-y-3" aria-labelledby="compare-prices-heading">
    <div>
      <h2 id="compare-prices-heading" className="font-semibold text-base">Compare prices · Gauteng</h2>
      <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">A limited, manually checked comparison—not a live price feed. Select participating stores and check the branch, stock and conditions. Last checked 8 December 2026.</p>
    </div>
    {comparisons.length ? comparisons.map((comparison) => {
      const lowest = Math.min(...comparison.prices.map((price) => price.totalCents));
      return <article key={comparison.id} className="rounded-lg border border-blue-100 dark:border-blue-900 bg-white dark:bg-zinc-900 p-3 space-y-2">
        <h3 className="font-semibold text-sm">{comparison.title}</h3>
        <p className="text-xs text-zinc-600 dark:text-zinc-400">{comparison.notes}</p>
        <div className="grid sm:grid-cols-2 gap-2">{comparison.prices.map((price) => <div key={price.retailer} className="rounded-md border border-zinc-200 dark:border-zinc-700 p-2 text-xs space-y-1">
          <div className="flex justify-between gap-2"><strong>{price.retailerName}</strong><strong>{money(price.totalCents)} for {comparison.quantity}{price.totalCents === lowest ? " · Lowest listed" : ""}</strong></div>
          <p>{price.advertised}</p><p className="text-zinc-600 dark:text-zinc-400">{price.terms}</p><p className="text-zinc-500">Valid through {price.end}</p>
        </div>)}</div>
      </article>;
    }) : <p className="text-xs text-zinc-600 dark:text-zinc-400">No current verified comparisons match this search and selection. We need matching prices from at least two selected Gauteng stores; this does not mean other stores have no offers. <button type="button" onClick={() => setStoresModalOpen(true)} className="underline font-medium">Change stores or region</button>.</p>}
  </section>;
}
