"use client";

import { useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { VerifiedCatalogues } from "@/components/verified-catalogues";
import { PriceComparison } from "@/components/price-comparison";
import { useShopper } from "@/context/shopper-context";

export function HomeCatalogView() {
  const { region, availableStores, totalTrolleyUnits } = useShopper();
  const [query, setQuery] = useState("");
  return <div className="max-w-5xl mx-auto px-4 pt-6 pb-32 space-y-5">
    <div><h1 className="text-xl font-semibold">Compare prices &amp; specials</h1><p className="text-sm text-zinc-500 mt-1">Compare verified offers and browse deals for your selected stores and region.</p></div>
    <label className="relative block"><span className="sr-only">Search offers</span><Search className="absolute left-3 top-3 w-4 h-4 text-zinc-400"/><input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search groceries, brands, pack sizes or stores" className="w-full h-10 pl-9 pr-3 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm"/></label>
    <PriceComparison region={region} stores={availableStores} query={query}/>
    <VerifiedCatalogues region={region} stores={availableStores} query={query}/>
    {totalTrolleyUnits > 0 && <Link href="/trolley" className="fixed bottom-16 md:bottom-4 right-4 z-30 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white shadow-lg">View trolley · {totalTrolleyUnits}</Link>}
  </div>;
}
