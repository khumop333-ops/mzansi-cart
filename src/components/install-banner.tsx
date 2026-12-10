"use client";

import { useEffect, useState } from "react";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

export function InstallBanner() {
  const [visible, setVisible] = useState(false);
  const [prompt, setPrompt] = useState<InstallEvent | null>(null);
  const [instructions, setInstructions] = useState(false);
  const [ios, setIos] = useState(false);
  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)");
    const isInstalled = () => standalone.matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    setVisible(!isInstalled());
    setIos(/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
    const onPrompt = (event: Event) => { event.preventDefault(); setPrompt(event as InstallEvent); };
    const onInstalled = () => { setVisible(false); setPrompt(null); };
    const onModeChange = () => setVisible(!isInstalled());
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    standalone.addEventListener("change", onModeChange);
    return () => { window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled); standalone.removeEventListener("change", onModeChange); };
  }, []);
  if (!visible) return null;
  return <aside aria-label="Install MzansiCart" className="mx-auto max-w-5xl px-4 pt-3"><div className="flex flex-wrap items-center gap-3 rounded-xl bg-emerald-800 text-white px-4 py-3 text-sm"><div className="flex-1 min-w-[180px]"><strong>Install MzansiCart</strong><p className="text-emerald-100 text-xs">Keep your shopping list close at hand.</p>{instructions && <p className="text-xs mt-2">{ios ? "In Safari, tap Share, then Add to Home Screen." : "Open your browser menu and choose Install app or Add to Home screen, if available."}</p>}</div><button type="button" className="rounded-lg bg-white text-emerald-900 px-3 py-2 font-semibold" onClick={async () => { if (!prompt) { setInstructions(true); return; } await prompt.prompt(); await prompt.userChoice; setPrompt(null); }}>Install</button><button type="button" aria-label="Dismiss install banner for this visit" onClick={() => setVisible(false)} className="px-2 py-2 text-lg">×</button></div></aside>;
}
