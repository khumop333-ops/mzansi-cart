"use client";

import { useEffect, useMemo, useState } from "react";
import { useShopper } from "@/context/shopper-context";
import type { SaRegion } from "@/db/schema";
import { selectProducts } from "@/lib/verified-comparisons";
import { comparisonProductId } from "@/lib/comparison-trolley";

const aisles = ["All products", "Frozen & dairy", "Pantry & drinks", "Meat & fish", "Household"];
const money = (cents: number) => `R${(cents / 100).toFixed(2)}`;

export function PriceComparison({ region, stores, query }: { region: SaRegion; stores: string[]; query: string }) {
  const { addToTrolley, getItemQuantity, setStoresModalOpen } = useShopper();
  const [now, setNow] = useState<Date | null>(null);
  const [aisle, setAisle] = useState("All products");
  const [sort, setSort] = useState("matching");
  useEffect(() => { setNow(new Date()); const timer = setInterval(() => setNow(new Date()), 60_000); return () => clearInterval(timer); }, []);
  const products = useMemo(() => {
    if (!now) return [];
    const filtered = selectProducts(region, stores, now, query).filter(product => aisle === "All products" || product.aisle === aisle);
    return filtered.sort((a, b) => sort === "price" ? Math.min(...a.prices.map(p => p.totalCents)) - Math.min(...b.prices.map(p => p.totalCents)) : sort === "name" ? a.title.localeCompare(b.title) : b.prices.length - a.prices.length);
  }, [now, region, stores, query, aisle, sort]);
  if (!now) return null;
  return <section className="space-y-4" aria-labelledby="compare-prices-heading">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 id="compare-prices-heading" className="text-base font-semibold">Browse &amp; compare products</h2><p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">Gauteng only · manually checked prices, not a live feed. Matching prices compare the same pack and quantity. Check branch, stock and loyalty terms. Last checked 8 December 2026.</p></div>
      <label className="text-xs">Sort <select value={sort} onChange={e => setSort(e.target.value)} className="ml-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 py-2"><option value="matching">Most stores</option><option value="price">Lowest listed total</option><option value="name">Name A–Z</option></select></label></div>
    <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Product categories">{aisles.map(name => <button key={name} type="button" aria-pressed={aisle === name} onClick={() => setAisle(name)} className={`whitespace-nowrap rounded-lg px-3 py-2 text-xs font-medium ${aisle === name ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900" : "border border-zinc-200 dark:border-zinc-700"}`}>{name}</button>)}</div>
    <p className="text-xs text-zinc-500" role="status">{products.length} {products.length === 1 ? "product" : "products"} · {products.filter(p => p.prices.length > 1).length} with multiple selected stores</p>
    {products.length ? <div className="grid sm:grid-cols-2 gap-3">{products.map(product => {
      const lowest = Math.min(...product.prices.map(price => price.totalCents));
      return <article key={product.id} className="rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-4 space-y-3">
        <div><p className="text-xs text-zinc-500">{product.aisle} · {product.quantity === 1 ? "1 item" : `${product.quantity} packs`}</p><h3 className="text-sm font-semibold mt-1">{product.title}</h3><p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">{product.prices.length > 1 ? product.notes : "One verified store price available; no comparison for the current selection."}</p></div>
        <div className="space-y-2">{[...product.prices].sort((a, b) => a.totalCents - b.totalCents).map(price => {
          const id = comparisonProductId(product.id, price.retailer);
          return <div key={price.retailer} className="rounded-lg border border-zinc-100 dark:border-zinc-800 p-2 text-xs space-y-1"><div className="flex justify-between gap-2"><strong>{price.retailerName}</strong><strong>{money(price.totalCents)}{product.prices.length > 1 && price.totalCents === lowest ? " · Lowest listed" : ""}</strong></div><p>{price.advertised}</p><p className="text-zinc-600 dark:text-zinc-400">{price.terms}</p><div className="flex items-center justify-between gap-2"><span className="text-zinc-500">Until {price.end}</span><button type="button" onClick={() => addToTrolley(id, price.retailer)} className="rounded-lg bg-zinc-900 dark:bg-zinc-100 dark:text-zinc-900 text-white px-3 py-1.5 font-semibold" aria-label={`Add ${product.title} from ${price.retailerName} to trolley`}>Add {product.quantity > 1 ? `${product.quantity} packs` : "item"}{getItemQuantity(id) ? ` (${getItemQuantity(id)})` : ""}</button></div></div>;
        })}</div>
      </article>;
    })}</div> : <p className="text-sm text-zinc-600 dark:text-zinc-400">No verified products match this search, category, region and selected stores. This does not mean other stores have no offers. <button type="button" onClick={() => setStoresModalOpen(true)} className="underline">Change stores or region</button>.</p>}
  </section>;
}
