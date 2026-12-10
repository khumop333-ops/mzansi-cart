import Link from "next/link";
export default function AdminPage() {
  return <div className="max-w-2xl mx-auto px-4 py-8 space-y-3"><h1 className="text-xl font-semibold">Catalogue operations paused</h1><p className="text-sm text-zinc-600 dark:text-zinc-400">Automated ingestion and the web moderation dashboard are paused until a verified, regional catalogue process is in place. Existing prices in the legacy database are not published.</p><Link href="/" className="underline text-emerald-700">Browse offers</Link></div>;
}
