# Product Marketing Context

**Document version:** v1
**Last updated:** 2026-12-07

> Auto-drafted from the MzansiCart codebase (README.md, manifest.ts, package.json, src/) by the
> `product-marketing` skill from `khumop333-ops/marketingskills`. Review, correct, and fill gaps,
> then run `/product-marketing` to update. Other marketing skills (social, copywriting, ads) read this file first.

## Product Overview
**One-liner:** MzansiCart compares weekly grocery and liquor specials across South Africa's biggest supermarkets so you can build one trolley and buy each item where it's cheapest.

**What it does:** A mobile-first web app that pulls in weekly specials from Shoprite, Checkers, Pick n Pay, Boxer, Woolworths, and SPAR (plus optional Makro and Game), lets you filter by the stores you can actually reach, then splits your shopping list store-by-store so you buy every item at its lowest price. It generates checkable shopping lists you can tick off, copy, export to WhatsApp, or share as a public link.

**Product category:** Grocery price-comparison / weekly-specials aggregator (consumer, South Africa).

**Product type:** PWA (Progressive Web App) — installs to the home screen, works like a native app, no app-store download.

**Business model:** Free consumer product (v1). Monetisation not yet defined in the repo — do not claim a pricing model in copy.

## Target Audience
**Target companies:** None (B2C).

**Decision-makers:** The shopper themselves — typically the person who plans and does the household grocery run.

**Primary use case:** "I want to save money on my weekly groceries without visiting six store websites or flipping through paper pamphlets."

**Jobs to be done:**
- Compare this week's specials across stores in one place.
- Know which store is cheapest for each item before I leave the house.
- Build a single shopping list split across the stores I can reach.
- Catch loyalty deals (Xtra Savings, Smart Shopper, B-Rewards, WRewards, SPAR Rewards, mCard) and multi-buys (e.g. 2 for R62, 4 for R60) before they expire.

**Use cases:**
- Month-end budgeting when money is tight.
- Planning a braai, school lunchbox, or bulk shop across multiple stores.
- Checking whether a "special" is actually the cheapest option this week.

## Personas
*B2C — personas omitted per the skill's guidance. Capture real shopper segments from user research if it becomes useful.*

## Problems & Pain Points
**Core problem:** Specials are scattered across six retailers' apps, websites, and paper pamphlets. Nobody has time to check them all, so shoppers overpay or miss the deal.

**Why alternatives fall short:**
- Each retailer's own app only shows that one store — no comparison.
- Paper pamphlets and store WhatsApp groups are fragmented and expire.
- Generic price-comparison sites rarely cover South African grocery loyalty mechanics and multi-buys.

**What it costs them:** Real rand-and-cent overspend every week, plus the time cost of manually cross-checking stores.

**Emotional tension:** The monthly squeeze — wanting to feed a family well without the trolley total climbing past what's in the account.

## Competitive Landscape
**Direct:** Individual retailer apps (Shoprite, Checkers Sixty60, Pick n Pay, etc.) — fall short because they only show their own prices; no cross-store comparison.

**Secondary:** Price-checker / pamphlet-aggregator sites and community WhatsApp/Telegram groups — fall short because they're fragmented, ad-heavy, or not structured for a store-split shopping list.

**Indirect:** Just "shopping the specials by memory" or sticking to one store — falls short because you only ever see one slice of the market.

## Differentiation
**Key differentiators:**
- Compares 6+ SA chains in one specials-first view.
- "Where can you shop?" filter restricts everything to the stores you can actually reach.
- Store-split trolley: auto-picks the cheapest available store per item, or lets you choose.
- Store-by-store checklists with subtotals, check-off mode, WhatsApp export, and shareable links.
- Loyalty-program and multi-buy aware (Xtra Savings, Smart Shopper, B-Rewards, WRewards, SPAR Rewards, mCard; 2-for / 4-for deals).
- PWA: installs to home screen, no app-store friction.

**How we do it differently:** We optimise for the *trolley total across stores*, not a single basket at one retailer.

**Why that's better:** Shoppers stop overpaying at the store they happened to walk into.

**Why customers choose us:** One screen, every special, cheapest store per item, a list they can actually shop from.

## Objections
| Objection | Response |
|-----------|----------|
| "Isn't this just the retailer apps?" | Those only show one store. MzansiCart shows all of them side by side and tells you the cheapest per item. |
| "Do I have to download something?" | No. It's a PWA — open the link, add to home screen, done. No app store. |
| "Is my data safe / do I need to sign up?" | Browse and build a trolley without friction; auth is optional for features like saved lists. |

**Anti-persona:** Shoppers who only ever use one store and never check specials; bulk/wholesale-only buyers who don't care about weekly retail specials; non-South-African grocery shoppers.

## Switching Dynamics
**Push:** Frustration at overspending, missing deals, and juggling multiple apps/pamphlets.

**Pull:** One screen that shows every special and the cheapest store per item.

**Habit:** Defaulting to the nearest store or the one loyalty card you have.

**Anxiety:** "Will this actually have the deals I need? Is it another app I'll forget to open?"

## Customer Language
**How they describe the problem (representative SA vernacular — confirm with real research):**
- "Why is everything so expensive lately?"
- "I only check Checkers specials, but maybe Shoprite is cheaper this week."
- "I'm tired of flipping through pamphlets."
- "Month-end I'm broke, I just need to stretch the grocery money."
- "Which store has the 2-for deal on mayo?"

**How they describe us (target phrasing):**
- "It shows me where stuff is cheapest."
- "One list, but I buy from different shops."
- "Saves me from checking six apps."

**Words to use:** specials, trolley, cheapest, save, braai, month-end, loyalty / rewards, "where can you shop?", compare, pamphlet, list.

**Words to avoid:** "platform", "algorithm", "disrupt", "revolutionise", "seamless" (too corporate for this audience), "empower".

**Glossary:**
| Term | Meaning |
|------|---------|
| Specials | Weekly promotional prices / flyer deals |
| Trolley | Your shopping cart / list |
| Store-split | Buying different items at different stores to get the lowest total |
| Xtra Savings / Smart Shopper / B-Rewards / WRewards / SPAR Rewards / mCard | Retailer loyalty programmes |
| Multi-buy | Bulk deals like "2 for R62" or "4 for R60" |

## Brand Voice
| Attribute | Means | Doesn't mean | Example line |
|-----------|-------|--------------|--------------|
| Practical | Useful, no fluff, saves you rands | Preachy or lecturing | "Checkers has the mayo 2-for this week. Shoprite doesn't." |
| Local | Sounds South African, not corporate | Trying too hard with slang | "Month-end shouldn't feel like a maths test." |
| Honest | States the cheapest store plainly | Hype or invented savings | "Woolies is cheaper on the yoghurt. We'll tell you." |
| Warm | On the shopper's side | Salesy or pushy | "We built this so you stop overpaying." |

**Tone by context:**
- Support: Calm, helpful, plain language.
- Launches: Excited but grounded, lead with the shopper benefit.
- Errors: Apologetic, brief, with a fix or workaround.
- Sales: Not applicable yet (free product).
- Social: Conversational, relatable, a bit cheeky is fine; never corporate.

**Terms we own:** MzansiCart, specials-first, store-split trolley, "where can you shop?".

**Never use (and why):** "platform" and "seamless" (corporate, alienates a mass-market SA audience); invented savings figures (we have no user data yet).

## Proof Points
**Metrics (real, from codebase seed):**
- Already maps **43 everyday SA products** across **8 chains** and **12 aisles**, with **90 days of price history**.
- Covers 6 major retailers (Shoprite, Checkers, Pick n Pay, Boxer, Woolworths, SPAR) + optional Makro and Game.

**Customers:** None cited yet — do not invent testimonials.

**Testimonials:** None yet.

**Value themes:**
| Theme | Proof |
|-------|-------|
| One screen for every special | 6+ chains in a single specials-first view |
| Cheapest store per item | Store-split trolley with auto cheapest-available |
| Built for how SA shops | Loyalty + multi-buy aware; WhatsApp export; shareable links |

## Goals
**Business goal (this campaign):** Brand awareness — make MzansiCart a known name for South African grocery price comparison.

**Conversion action:** Install the PWA to home screen / open and build a first trolley.

**Current metrics:** Not tracked yet. Capture baselines (profile visits, link-in-bio clicks, installs) before scaling spend.

## Paid Ads (optional)
Not running paid ads yet. Fill this section when campaigns start so the `ads` skill doesn't re-learn the account each session.

## Learnings
*Decisions and tested lessons. Newest first. Keep it to about 20 active entries.*
| Date | Learning | Evidence | Applies to | Status |
|------|----------|----------|------------|--------|
| | | | | |

## Changelog
*Newest first. One line per revision: what changed and why.*
- v1 (2026-12-07) — Initial context auto-drafted from the MzansiCart codebase for the social-awareness campaign.
