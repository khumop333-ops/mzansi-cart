import Link from "next/link";
export default function SubmitPricePage() {
  return <div className="max-w-2xl mx-auto px-4 py-8 space-y-3"><h1 className="text-xl font-semibold">Price submissions paused</h1><p className="text-sm text-zinc-600 dark:text-zinc-400">We are not accepting new price submissions until the verification process is ready. Browse the dated offers in the meantime.</p><Link href="/" className="inline-block underline text-emerald-700">Browse offers</Link></div>;
}
