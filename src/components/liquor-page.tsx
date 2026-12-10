"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useShopper } from "@/context/shopper-context";
import { groupLiquorComparisons, selectLiquorSpecials } from "@/lib/verified-liquor";

export function LiquorPage() {
  const { hydrated, isAgeVerified, confirmAge18Plus, region, availableStores, setStoresModalOpen } = useShopper();
  const [now, setNow] = useState<Date | null>(null);
  const [query, setQuery] = useState("");
  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  if (!hydrated || !now) return <div className="max-w-5xl mx-auto p-4">Loading…</div>;
  if (!isAgeVerified) return <div className="max-w-lg mx-auto px-4 py-12"><section aria-labelledby="liquor-age-title" className="rounded-xl border border-zinc-200 dark:border-zinc-700 p-6 space-y-4">
    <h1 id="liquor-age-title" className="text-xl font-semibold">Liquor · 18+</h1>
    <p className="text-sm text-zinc-600 dark:text-zinc-400">Alcohol is not for sale to persons under 18. Are you 18 years or older?</p>
    <div className="flex gap-2"><button type="button" onClick={confirmAge18Plus} className="rounded-lg bg-zinc-900 dark:bg-zinc-100 dark:text-zinc-900 text-white px-4 py-2 text-sm font-semibold">Yes, I am 18 or older</button><Link href="/" className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-sm">No, go back</Link></div>
    <p className="text-xs text-zinc-500">This is a self-declaration, not proof of age. Retailers may require identification. Drink responsibly.</p>
  </section></div>;

  const offers = selectLiquorSpecials(region, availableStores, now, query);
  const comparisons = groupLiquorComparisons(offers);
  return <div className="max-w-5xl mx-auto px-4 pt-6 pb-32 space-y-5">
    <div><h1 className="text-xl font-semibold">Liquor prices &amp; specials · Gauteng</h1><p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">For adults 18+. Drink responsibly. Manually checked catalogue highlights, not live prices or complete coverage. Check licensed branch, stock, dates and card conditions.</p></div>
    <label className="block"><span className="sr-only">Search liquor offers</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search liquor or store" className="w-full h-10 px-3 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm" /></label>
    <section aria-labelledby="liquor-comparison-heading" className="rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/60 dark:bg-blue-950/20 p-4 space-y-3">
      <h2 id="liquor-comparison-heading" className="font-semibold">Compare liquor prices</h2>
      <p className="text-xs text-zinc-600 dark:text-zinc-400">Matching brand, variant and pack only. Both listed prices require their retailer's loyalty card. Last checked 8 December 2026.</p>
      {comparisons.length ? comparisons.map((group) => <article key={group[0].matchKey} className="rounded-lg border border-blue-100 dark:border-blue-900 bg-white dark:bg-zinc-900 p-3 space-y-2"><h3 className="font-semibold text-sm">{group[0].title}</h3><div className="grid sm:grid-cols-2 gap-2">{group.map((offer) => <div key={offer.id} className="rounded-lg border border-zinc-200 dark:border-zinc-700 p-2 text-xs space-y-1"><div className="flex justify-between gap-2"><strong>{offer.retailerName}</strong><strong>{offer.priceLabel}</strong></div><p>{offer.terms}</p><p className="text-zinc-500">Valid through {offer.end}</p></div>)}</div></article>) : <p className="text-xs text-zinc-600 dark:text-zinc-400">No current matching liquor prices for your search and selected Gauteng stores. Comparisons require at least two verified prices. <button type="button" onClick={() => setStoresModalOpen(true)} className="underline">Change stores or region</button>.</p>}
    </section>
    <section aria-labelledby="liquor-specials-heading" className="space-y-3"><h2 id="liquor-specials-heading" className="font-semibold">Liquor specials</h2><p className="text-xs text-zinc-600 dark:text-zinc-400">{offers.length} listed · coverage currently limited to Shoprite LiquorShop and Pick n Pay Liquor. Select both stores to compare.</p>
      {offers.length ? <div className="grid sm:grid-cols-2 gap-2">{offers.map((offer) => <article key={offer.id} className="rounded-lg border border-zinc-200 dark:border-zinc-700 p-3 text-xs space-y-1"><div className="flex justify-between gap-2"><strong>{offer.retailerName}</strong><strong>{offer.priceLabel}</strong></div><p className="font-medium">{offer.title}</p><p className="text-zinc-600 dark:text-zinc-400">{offer.terms}</p><p className="text-zinc-500">Valid {offer.start} to {offer.end}</p></article>)}</div> : <p className="text-sm text-zinc-600 dark:text-zinc-400">No current verified liquor specials match this selection. This does not mean there are no deals. <button type="button" onClick={() => setStoresModalOpen(true)} className="underline">Change stores or region</button>.</p>}
    </section>
  </div>;
}
