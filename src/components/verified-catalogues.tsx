"use client";

import { useEffect, useMemo, useState } from "react";
import { useShopper } from "@/context/shopper-context";
import { offerProductId } from "@/lib/offer-trolley";
import type { SaRegion } from "@/db/schema";
import { filterCatalogueOffers, selectVerified, verifiedCatalogues, verifiedOffers } from "@/lib/verified-offers";

const PAGE_SIZE = 6;

export function VerifiedCatalogues({ region, stores, query }: { region: SaRegion; stores: string[]; query: string }) {
  const { addToTrolley, getItemQuantity, setStoresModalOpen } = useShopper();
  const [now, setNow] = useState<Date | null>(null);
  const [retailer, setRetailer] = useState("all");
  const [limit, setLimit] = useState(PAGE_SIZE);
  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => { setLimit(PAGE_SIZE); }, [query, region, retailer, stores]);

  const activeOffers = useMemo(() => now ? selectVerified(verifiedOffers, region, stores, now) : [], [now, region, stores]);
  const offers = useMemo(() => filterCatalogueOffers(activeOffers, query, retailer), [activeOffers, query, retailer]);
  const retailers = useMemo(() => [...new Map(activeOffers.map((offer) => [offer.retailer, offer.retailerName])).entries()].sort((a, b) => a[1].localeCompare(b[1])), [activeOffers]);
  useEffect(() => {
    if (retailer !== "all" && !retailers.some(([slug]) => slug === retailer)) setRetailer("all");
  }, [retailer, retailers]);
  const catalogues = now ? selectVerified(verifiedCatalogues, region, stores, now) : [];
  const withoutOffers = [...new Set(catalogues.filter((item) => !activeOffers.some((offer) => offer.retailer === item.retailer)).map((item) => item.retailerName))];
  if (!now) return null;
  return (
    <div className="space-y-5">
      <section id="more-combos" className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/60 dark:bg-emerald-950/20 p-4 space-y-4" aria-labelledby="more-combos-heading">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="more-combos-heading" className="font-semibold text-base text-emerald-900 dark:text-emerald-200">More combos · {region}</h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">Gauteng-only dated bundle and multi-buy deals from selected catalogues. Coverage is partial, not every catalogue offer. To include Game and Makro, select All 8 stores. Last checked 8 December 2026; confirm branch, stock and terms before shopping.</p>
          </div>
          <label className="text-xs text-zinc-600 dark:text-zinc-300">Store
            <select aria-label="Filter combos by store" value={retailer} onChange={(event) => setRetailer(event.target.value)} className="ml-2 rounded-lg border border-emerald-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 py-2 text-xs">
              <option value="all">All selected stores</option>
              {retailers.map(([slug, name]) => <option key={slug} value={slug}>{name}</option>)}
            </select>
          </label>
        </div>
        <p className="text-xs text-zinc-500" role="status">{offers.length} matching {offers.length === 1 ? "combo" : "combos"} · One trolley item is one complete advertised bundle.</p>
        {offers.length > 0 ? <div className="grid sm:grid-cols-2 gap-2">{offers.slice(0, limit).map((offer) => (
          <article key={offer.id} className="rounded-lg bg-white dark:bg-zinc-900 p-3 border border-emerald-100 dark:border-emerald-900 text-xs space-y-1">
            <div className="flex justify-between gap-3"><strong>{offer.retailerName}</strong><strong className="text-emerald-700 dark:text-emerald-400">{offer.price}</strong></div>
            <p className="font-medium text-zinc-900 dark:text-zinc-100">{offer.title}</p>
            <p className="text-zinc-600 dark:text-zinc-400">{offer.terms}</p>
            <p className="text-zinc-500">Valid {offer.start} to {offer.end}</p>
            <button type="button" onClick={() => addToTrolley(offerProductId(offer.id), offer.retailer)} className="mt-2 rounded-lg bg-emerald-700 px-3 py-2 text-white font-semibold" aria-label={`Add ${offer.title} to trolley`}>Add combo{getItemQuantity(offerProductId(offer.id)) ? ` (${getItemQuantity(offerProductId(offer.id))} in trolley)` : ""}</button>
          </article>
        ))}</div> : <p className="text-xs text-zinc-600 dark:text-zinc-400">Only Gauteng combos are covered. No combos match your search, region and selected stores. This does not mean there are no offers. <button onClick={() => setStoresModalOpen(true)} type="button" className="underline font-medium">Change stores or region</button>.</p>}
        {offers.length > limit && <button type="button" onClick={() => setLimit((current) => current + PAGE_SIZE)} className="rounded-lg border border-emerald-700 px-3 py-2 text-sm font-semibold text-emerald-800 dark:text-emerald-300 dark:border-emerald-400">Show more combos ({offers.length - limit} remaining)</button>}
        {!query.trim() && withoutOffers.length > 0 && <p className="text-xs text-zinc-600 dark:text-zinc-400">No combo currently listed for: {withoutOffers.join(", ")}. Check their catalogues for other offers.</p>}
      </section>
      {!query.trim() && <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4" aria-labelledby="catalogues-heading">
        <h2 id="catalogues-heading" className="font-semibold text-sm mb-2">Catalogues available for {region}</h2>
        {catalogues.length ? <ul className="flex flex-wrap gap-2">{catalogues.map((catalogue) => <li key={catalogue.id}><a href={catalogue.source} target="_blank" rel="noopener noreferrer" className="inline-block text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 underline">{catalogue.retailerName}: {catalogue.title} · until {catalogue.end}</a></li>)}</ul> : <p className="text-xs text-zinc-600 dark:text-zinc-400">Catalogue coverage is Gauteng only; none are available for your selected stores and region.</p>}
      </section>}
    </div>
  );
}
