# MzansiCart — Landing Page Hero Copy

> Built with the `copywriting` and `cro` skills from `khumop333-ops/marketingskills`.
> Context: `.agents/product-marketing.md`. Diagnosis: **Situation A** (blank brief with a
> stated value prop) — angle built from product context, facts locked to the seed catalog.

## The Locked Hero

**Headline**
> # Stop walking into the wrong store.

**Subheadline**
> Compare this week's Shoprite, Pick n Pay, and Boxer prices side by side in seconds, then split your list so every item lands at its lowest price.

**Three benefit bullets**
> - **Every special, one screen.** Shoprite, Pick n Pay, Boxer and 3 more chains, updated weekly — no six pamphlets, no six apps.
> - **Cheapest store per item.** Your trolley splits itself across the stores you can actually reach, then hands you one checkable list.
> - **Built for how SA shops.** Loyalty deals (Xtra Savings, Smart Shopper, B-Rewards) and 2-fors included. WhatsApp export and shareable links. No app store — it installs to your home screen.

**CTA (primary button)**
> **Build my cheapest trolley**

**CTA microcopy (under the button)**
> Free. No app store. Works in your browser.

**CTA (secondary, text link)**
> See this week's specials →

---

## Alternates (swap-test ready)

| Unit | Locked | Challenger | When to use it |
|------|--------|------------|----------------|
| Headline | Stop walking into the wrong store. | **Which store is cheaper? We checked all of them.** | If the brand name isn't known yet, the question version does the explaining itself. |
| Headline | Stop walking into the wrong store. | **Your same trolley. A smaller total.** | If testing a savings-led angle after the "wrong store" hook has had a week of data. |
| Subheadline | (locked) | One trolley, six stores, one list. See the cheapest price for every item before you leave the house. | Shorter, more product-mechanical. Good for paid traffic that already saw a video. |
| CTA | Build my cheapest trolley | **Start with my list** | If "build" tests as effortful; "start with my list" opens on the job-to-be-done. |
| CTA | Build my cheapest trolley | **Compare my basket** | Closer to the core verb. Keep as variant B in any A/B test. |

## Why These Lines (skill checks)
- **Picturable:** "walking into the wrong store" is a scene every shopper has lived; bullets name maize-meal-level objects (pamphlets, loyalty cards, home screen).
- **Falsifiable:** every claim maps to a feature in the README — 6 chains, store-split, WhatsApp export, PWA install, loyalty-aware.
- **Swap test:** no competitor retailer can use this exact headline — it argues *against* defaulting to one store, which retailer apps structurally can't say.
- **Customer language:** specials, trolley, cheapest, list, "where can you shop?" — from the glossary. No "platform", no "seamless", no em-dashes.
- **One punch:** the headline is the only punchy moment; bullets stay plain and specific.

## Claim Guardrails
| Claim | Status | Evidence / unlock |
|-------|--------|-------------------|
| "6 chains, updated weekly" | ✅ Supportable | README + seed catalog (43 products, 8 chains, 90-day history). |
| "Cheapest store per item" | ✅ Supportable | Store-split trolley feature with auto cheapest-available. |
| "Loyalty deals included" | ✅ Supportable | Xtra Savings, Smart Shopper, B-Rewards, WRewards, SPAR Rewards, mCard in seed offers. |
| "No app store, installs to home screen" | ✅ Supportable | PWA manifest (`src/app/manifest.ts`). |
| "Save R180+ / R247 per trolley" | ⚠️ Example only | Seed-data comparison of 33 items carried at Shoprite+PnP+Boxer: split = R2,168.71 vs R2,415.69 all-at-PnP (R246.98 gap) and R2,246.20 all-at-Shoprite (R77.49 gap). Never state as an average or guarantee. **Unlock:** real user trolley data → then the number can go in the hero. |
| Testimonials / "thousands of shoppers" | ❌ Declined | No users cited yet. **Unlock:** 5+ real quotes with permission, or install counts. |
