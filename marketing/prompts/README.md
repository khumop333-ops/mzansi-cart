# MzansiCart — Reusable Agent Prompts

> Three prompts for the launch workflow: positioning/hooks first (marketingskills), then video production (HyperFrames).
> **Resources:** skills live in [`khumop333-ops/marketingskills`](https://github.com/khumop333-ops/marketingskills) (fork of coreyhaines31/marketingskills) · HyperFrames compositions in [`khumop333-ops/vision`](https://github.com/khumop333-ops/vision) (labeled *vision*) · HyperFrames CLI: `npx hyperframes` ([heygen-com/hyperframes](https://github.com/heygen-com/hyperframes)).

## Recommended workflow
1. Run **Prompt 1** so marketingskills outputs positioning, hooks, and exact Rand-saving examples.
2. Feed the best hook and item prices from that output into **Prompt 2** or **Prompt 3** to batch-render launch videos.

---

## Prompt 1 — Marketing Manager (marketingskills)

*Paste into Claude Code, Cursor, or Codex inside the repo where marketingskills is installed:*

```
Act as my Chief Marketing Officer using the installed marketingskills (specifically focusing on launch strategy, copywriting, CRO, and paid/organic social).

Product: Mzansi Cart — a South African mobile/web app where shoppers compare grocery prices and specials across major chains like Shoprite, Pick n Pay, and Boxer before they buy.

Target Audience: Budget-conscious South African shoppers, households, and students trying to stretch their Rands every month.

Core Value Prop: Stop walking into the wrong store and overpaying. Compare your basket across Shoprite, Pick n Pay, and Boxer in seconds and see where it's cheapest.

Deliverables I need from you:

1. A 30-day launch & growth plan focused on organic TikTok/Reels, WhatsApp community sharing, and local SEO.
2. Landing page hero copy (headline, subheadline, 3 bullet benefits, and CTA) optimized for conversion.
3. 5 short-form video ad scripts (15 seconds each) with strong 3-second visual hooks tailored to South African grocery shoppers (e.g., comparing 10kg maize meal, 2L cooking oil, or monthly trolley totals).
4. A weekly content calendar I can execute solo.
```

**Status in this repo:** run — outputs in `marketing/launch/` (30-day-launch-plan.md, landing-hero-copy.md, short-form-ad-scripts.md, weekly-content-calendar.md).

---

## Prompt 2 — Promo Video (HyperFrames)

*Once Prompt 1 gives you your hooks, generate a 9:16 (1080×1920) vertical video:*

```
Build a 15-second vertical (1080×1920, 30fps) promotional video for Mzansi Cart using HyperFrames (HTML/CSS + GSAP). Use a clean, modern, high-contrast retail UI aesthetic (crisp white/dark slate background, bold sans-serif typography, and vibrant emerald green for savings).

Scene Breakdown:

0s–3s (The Hook): Bold kinetic text slams in: "Still guessing which store is cheaper?" with a subtle shaking/red price tag icon.

3s–9s (The Comparison): Animate a clean mobile card UI showing 2L Cooking Oil and 10kg Maize Meal side-by-side across Shoprite, Pick n Pay, and Boxer. Animate the prices counting/settling, then highlight the lowest price in bright green with a "BEST PRICE" badge.

9s–12s (The Payoff): Transition to a shopping cart summary counter ticking up: "Save R180+ on one monthly trolley."

12s–15s (The CTA): Clean brand lockup for Mzansi Cart with the tagline "Compare. Save. Shop Smart." and a pulsing button: "Try Mzansi Cart Free".

Render the final output to MP4 and ensure all text stays inside safe margins for TikTok/Reels UI overlays.
```

**Status in this repo:** run — composition in `marketing/video/mzansi-cart-promo/` (passes `hyperframes check`: safe zones, contrast, readability), rendered to `marketing/video/mzansi-cart-promo/renders/mzansi-cart-promo-15s.mp4` (gitignored). The payoff scene uses the data-guard figure **"Save up to R247 on one monthly trolley"** with an on-screen *example basket* label instead of an unverified "R180+" — see the data guard below.

---

## Prompt 3 — Reusable "Weekly Specials" Ad (HyperFrames)

*Use whenever you want a quick 8-second ad for specific weekly deals:*

```
Create an 8-second, 1080×1920 HyperFrames video template for Mzansi Cart Weekly Specials.

Top banner: "THIS WEEK'S CHEAPEST BASKET"

Middle: A 3-row animated price comparison table for [INSERT ITEM, e.g., 2kg Jungle Oats] across Shoprite (R__), Pick n Pay (R__), and Boxer (R__). Highlight the winning store in green and show the Rand difference saved.

Bottom CTA: "Check your full list on Mzansi Cart."
```

**Status in this repo:** run — template in `marketing/video/mzansi-weekly-specials/` with `data-composition-variables` for `item` / three prices (winner + savings computed automatically). Passes `hyperframes check`. Demo renders: `renders/weekly-specials-ricoffy.mp4` (defaults) and `renders/weekly-specials-maize.mp4` (override via `--variables`). Swap command: see `marketing/video/README.md`.

---

## Data guard (read before rendering)

The brand guardrails in `.agents/product-marketing.md` forbid invented savings figures. Anchor every rendered number to the seed catalog (re-check in-app the day you render):

| Figure | Source (seed catalog, this week's example specials) |
|--------|------------------------------------------------------|
| 10kg Ace maize meal | Boxer **R99.99** · Shoprite R104.99 · Pick n Pay R114.99 → spread **R15.00** |
| 2L Sunfoil cooking oil | Boxer **R44.00** · Shoprite R47.99 · Pick n Pay R49.99 → spread **R5.99** |
| "Save R180+ on one monthly trolley" (Prompt 2, as written) | **Not directly supported as an average.** Computed on 33 items carried at all three chains: store-split R2,168.71 vs all-at-Pick n Pay R2,415.69 (**save R246.98**) vs all-at-Shoprite R2,246.20 (save R77.49). Safe render options: *"Save up to R247 on one monthly trolley"* or keep R180+ with an on-screen *example basket* label. Unlock a hard claim: real user trolley data. |

Recompute anytime with:

```bash
npx tsx -e "import('./src/db/seed-data').then(({SEED_PRODUCTS})=>{const T=['shoprite','pick-n-pay','boxer'];let s=0,a=0,b=0,c=0,n=0;for(const p of SEED_PRODUCTS){const g=T.map(t=>p.offers.find(o=>o.retailerSlug===t)?.currentPriceCents);if(g.some(v=>v==null))continue;n++;s+=Math.min(...g);a+=g[0];b+=g[1];c+=g[2];}console.log({n,split:s/100,shoprite:a/100,pnp:b/100,boxer:c/100})})"
```

**On-screen disclaimer for any Rand figure in video:** *Example prices · check this week in-app.*
