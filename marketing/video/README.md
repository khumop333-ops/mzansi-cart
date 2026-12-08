# MzansiCart — HyperFrames Video Projects

Vertical (1080×1920, 30fps) promo videos built with [HyperFrames](https://github.com/heygen-com/hyperframes) (HTML/CSS + GSAP), following the reusable prompts in `marketing/prompts/README.md`.

| Project | Video | Status |
|---------|-------|--------|
| `mzansi-cart-promo/` | 15s launch promo (Prompt 2) — hook → price comparison → R247 payoff → CTA | ✅ rendered: `mzansi-cart-promo/renders/mzansi-cart-promo-15s.mp4` (local only) |
| `mzansi-weekly-specials/` | 8s recurring deals ad (Prompt 3) — banner → 3-store price table → savings → CTA | ✅ rendered: `renders/weekly-specials-ricoffy.mp4` + `renders/weekly-specials-maize.mp4` (variable override demo) |

## Weekly Specials template — swapping the item

The composition declares four variables (`item`, `shoprite`, `picknpay`, `boxer`); the winner row,
BEST PRICE tag and `SAVE R…` pill are computed from them at load. Render any week's deal with:

```bash
cd mzansi-weekly-specials
npx hyperframes render -o renders/this-week.mp4 -f 30 \
  --variables '{"item":"Ace Super Maize Meal 10kg","shoprite":104.99,"picknpay":114.99,"boxer":99.99}'
```

Re-check prices in-app before every render (seed example: Ricoffy 750g — R99.99 / R109.99 / R96.99 → Boxer, save R13.00).

## Working on a composition

```bash
cd mzansi-cart-promo
npm install                      # gsap + geist vendored locally (no CDN needed)
npx hyperframes check            # lint + runtime + layout + contrast — fix errors first
npx hyperframes snapshot --at 0.6,4.5,7.2,11.2,14.2   # PNG frames + contact sheet
npx hyperframes render -o renders/out.mp4 -f 30       # → MP4
```

**Sandbox render environment (this repo's CI-less setup):** Chrome and FFmpeg can't be downloaded from Google/apt here, so both come from npm tarballs (allowed host):

```bash
# one-time (outside the repo): npm install in a tools dir
#   @sparticuz/chromium@158  → binary at /tmp/chromium (+ libs at /tmp/al2023/lib, fonts at /tmp/fonts)
#   @ffmpeg-installer/ffmpeg + @ffprobe-installer/ffprobe → symlinked to /usr/local/bin
export HYPERFRAMES_BROWSER_PATH=/tmp/chromium
export LD_LIBRARY_PATH=/tmp/al2023/lib
export FONTCONFIG_PATH=/tmp/fonts
```

## Rules the composition must keep passing
- **Safe zones (TikTok + Reels + Shorts intersection):** all reading text inside y 288–1248; right edge ≤888 above y840, ≤780 below; left ≥120. Decorative (text-free) art may sit lower.
- **Type floor:** ≥28px reading text; closing line ≥2s before end; word-count readability floors.
- **Contrast:** WCAG AA on every text/background pair.
- **No invented savings figures** — Rand values come from the seed catalog; on-screen "example prices" labels required (see `marketing/prompts/README.md` data guard).
- Always re-run `npx hyperframes check` after edits; snapshot the moments you changed before rendering.
