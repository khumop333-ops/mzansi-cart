# Publish Runbook — MzansiCart Social Campaign

**Important:** This environment has **no social-media connectors** (Meta, Facebook, Instagram, TikTok,
X, LinkedIn, YouTube, Bluesky all returned `unsupported`). So publishing is done manually, by you, using
the kit below. This runbook turns the calendar in `CAMPAIGN.md` into a click-by-click publish list.

Everything you need is already in this folder:
- `posts.md` — Instagram captions (IG-1…8) and Facebook posts (FB-1…8)
- `reels-tiktok-scripts.md` — TikTok (TT-1…6) and Reels (REEL-1…4) scripts
- `carousels.md` — 3 Instagram carousels (CAR-1 Demo, CAR-2 Value-Stack, CAR-3 Hack List)
- `assets/` — 8 brand images (see `assets/README.md` for crop ratios)
- `.agents/brand.md` — colours, fonts, logo

---

## Pre-publish checklist (do once)
- [ ] Set the bio/link: add the MzansiCart URL to your Instagram bio and pin it on Facebook.
- [ ] Crop assets to ratio (see `assets/README.md`): IG feed/carousel 4:5 (1080×1350), Reels/TikTok 9:16 (1080×1920), FB 1.91:1 or 4:5.
- [ ] Overlay copy in Canva/Figma/CapCut: Geist font, min 28pt, emerald `#059669` for "cheapest", rose `#e11d48` for deals. No baked-in fake store logos/text.
- [ ] Decide your handle and keep it consistent across IG / TikTok / FB.

---

## A. Meta Business Suite (Facebook + Instagram)
Use one tool for both: business.facebook.com/latest/inbox/content
1. Click **Create Post** → choose Facebook, Instagram, or both.
2. Paste the caption from `posts.md` (IG-* or FB-*). Trim hashtags: IG 8–12, FB 1–3.
3. Attach the matching image/video from `assets/`. For carousels, add all slides (CAR-1/2/3) in order.
4. **Links:** Instagram → put URL in bio only. Facebook → paste URL in the *first comment*, write "link in first comment" in the post.
5. Click **Schedule** and pick the day/time from the calendar (SA times, CAT/UTC+2): IG 11:00–13:00 or 19:00–21:00; FB 13:00–16:00 weekdays.
6. Replies in the first hour matter most — be online to respond.

## B. TikTok (app or tiktok.com)
1. **Create** → upload the video you shot from a `TT-*` script (reels-tiktok-scripts.md).
2. Use the script's hook as the on-screen text on frame 1.
3. Caption: 3–5 hashtags (`#MzansiCart #SouthAfrica #GroceryHacks #SaveMoney #MonthEnd`). No link in caption (bio only).
4. Add a trending sound if the format fits.
5. **Schedule** (Pro account) or post live at 07:00–09:00, 12:00–15:00, or 19:00–23:00 CAT.
6. Reply to comments with short video replies to boost reach.

---

## Calendar → file/asset map (4 weeks)
Repeat the exact IDs from `CAMPAIGN.md`. Quick reference:

| Day | Platform | Use | Asset |
|-----|----------|-----|-------|
| W1 Mon | IG carousel | CAR-2 | `carousel-cover.png` (slide 1) |
| W1 Mon | FB | FB-1 | `hero-mzansicart.png` |
| W1 Tue | TikTok + IG Reel | TT-1 / REEL-1 | `store-split.png` |
| W1 Wed | IG | IG-1 | `price-comparison.png` |
| W1 Thu | FB | FB-2 | `month-end.png` |
| W1 Fri | TikTok | TT-2 | `month-end.png` |
| W1 Sat | IG | IG-2 | `month-end.png` |
| W1 Sun | FB | FB-7 | `pamphlets.png` |
| W2 Mon | IG carousel | CAR-1 | `store-split.png` |
| W2 Tue | TikTok + IG Reel | TT-3 / REEL-3 | `store-split.png` |
| W2 Wed | IG | IG-4 | `loyalty.png` |
| W2 Thu | FB | FB-4 | `loyalty.png` |
| W2 Fri | IG carousel | CAR-3 | `carousel-cover.png` |
| W2 Sat | TikTok | TT-4 | `loyalty.png` |
| W2 Sun | FB | FB-5 | `store-split.png` |
| W3 Mon | IG | IG-6 | `price-comparison.png` |
| W3 Tue | TikTok | TT-5 | `price-comparison.png` |
| W3 Wed | IG | IG-8 | `pamphlets.png` |
| W3 Thu | FB | FB-3 | `braai.png` |
| W3 Fri | TikTok | TT-6 | `braai.png` |
| W3 Sat | IG | IG-5 | `braai.png` |
| W3 Sun | FB | FB-6 | `hero-mzansicart.png` |
| W4 Mon | IG | IG-7 | `hero-mzansicart.png` |
| W4 Tue | FB | FB-8 | `hero-mzansicart.png` |
| W4 Wed | TikTok | top TT from W1/W2 | (reuse) |
| W4 Thu | IG Reel | top REEL from W1/W2 | (reuse) |
| W4 Fri | IG | IG-3 | `store-split.png` |
| W4 Sat | FB | FB-2 (repost) | `month-end.png` |
| W4 Sun | All (Story) | poll "Which store do you default to?" | `carousel-cover.png` bg |

---

## After you publish — measure (from `hashtags-and-posting.md`)
Track in a sheet: profile visits, link-in-bio clicks, saves/shares, Reel watch-time, TikTok views &
completion, FB reach, and PWA installs / first trolleys (wire in Supabase once live). Log wins and
flops in `.agents/product-marketing.md` under **Learnings** so the next campaign starts from evidence.
