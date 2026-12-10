"use client";

import { useEffect, useState } from "react";
import { useShopper } from "@/context/shopper-context";
import { offerProductId } from "@/lib/offer-trolley";
import type { SaRegion } from "@/db/schema";
import { selectVerified, verifiedCatalogues, verifiedOffers } from "@/lib/verified-offers";

export function VerifiedCatalogues({ region, stores, query }: { region: SaRegion; stores: string[]; query: string }) {
  // Render only after hydration so the clock doesn't differ between server and client.
  const { addToTrolley, getItemQuantity } = useShopper();
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);
  if (!now) return null;
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const offers = selectVerified(verifiedOffers, region, stores, now).filter((offer) =>
    tokens.every((token) => `${offer.title} ${offer.retailerName} ${offer.terms}`.toLowerCase().includes(token))
  );
  const catalogues = selectVerified(verifiedCatalogues, region, stores, now);
  const activeOffers = selectVerified(verifiedOffers, region, stores, now);
  const withoutOffers = [...new Set(catalogues.filter((item) => !activeOffers.some((offer) => offer.retailer === item.retailer)).map((item) => item.retailerName))];
  return (
    <section className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/60 dark:bg-emerald-950/20 p-4 space-y-4" aria-label="Sourced catalogues and combo offers">
      <div>
        <h2 className="font-semibold text-sm text-emerald-900 dark:text-emerald-200">Offers & catalogues · {region}</h2>
        <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">Manually checked on 8 December 2026. Coverage is partial and prices can change; check stock, branch and terms with the retailer. Add a complete combo to your trolley; confirm conditions with the retailer.</p>
      </div>
      {offers.length > 0 ? <div className="grid sm:grid-cols-2 gap-2">{offers.map((offer) => (
        <article key={offer.id} className="rounded-lg bg-white dark:bg-zinc-900 p-3 border border-emerald-100 dark:border-emerald-900 text-xs space-y-1">
          <div className="flex justify-between gap-3"><strong>{offer.retailerName}</strong><strong className="text-emerald-700 dark:text-emerald-400">{offer.price}</strong></div>
          <p className="font-medium text-zinc-900 dark:text-zinc-100">{offer.title}</p>
          <p className="text-zinc-600 dark:text-zinc-400">{offer.terms}</p>
          <p className="text-zinc-500">Valid {offer.start} to {offer.end}</p>
          <button type="button" onClick={() => addToTrolley(offerProductId(offer.id), offer.retailer)} className="mt-2 rounded-lg bg-emerald-700 px-3 py-2 text-white font-semibold">Add combo{getItemQuantity(offerProductId(offer.id)) ? ` (${getItemQuantity(offerProductId(offer.id))} in trolley)` : ""}</button>
        </article>
      ))}</div> : <p className="text-xs text-zinc-600 dark:text-zinc-400">No sourced combo matches these filters. This does not mean there are no offers; check the retailer’s catalogue.</p>}
      {!tokens.length && withoutOffers.length > 0 && <p className="text-xs text-zinc-600 dark:text-zinc-400">No sourced combo currently listed for: {withoutOffers.join(", ")}. Check their catalogues for other offers.</p>}
      {!tokens.length && <div>
        <h3 className="font-semibold text-xs mb-2">Catalogues available for this region</h3>
        {catalogues.length ? <ul className="flex flex-wrap gap-2">{catalogues.map((catalogue) => <li key={catalogue.id}><a href={catalogue.source} target="_blank" rel="noopener noreferrer" className="inline-block text-xs rounded-lg border border-emerald-200 dark:border-emerald-900 bg-white dark:bg-zinc-900 px-3 py-2 underline">{catalogue.retailerName}: {catalogue.title} · until {catalogue.end}</a></li>)}</ul> : <p className="text-xs text-zinc-600 dark:text-zinc-400">No dated catalogues verified for your selected stores and region.</p>}
      </div>}
    </section>
  );
}
