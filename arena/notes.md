# Arena session notes

## MzansiCart marketing + HyperFrames video workflow (2026-12-08)

### Render toolchain in this sandbox (blocked hosts: apt, Google CDN)
- Chrome: `@sparticuz/chromium@158` npm tarball → `/tmp/chromium` (matches hyperframes' chrome-headless-shell 158). Requires `LD_LIBRARY_PATH=/tmp/al2023/lib` (extract `bin/al2023.tar.br` via package's `inflate`) and `FONTCONFIG_PATH=/tmp/fonts`.
- FFmpeg/ffprobe: `@ffmpeg-installer/ffmpeg` + `@ffprobe-installer/ffprobe` npm tarballs, symlinked to `/usr/local/bin`.
- Render env: `HYPERFRAMES_BROWSER_PATH=/tmp/chromium LD_LIBRARY_PATH=/tmp/al2023/lib FONTCONFIG_PATH=/tmp/fonts`.
- Tooling lives outside the repo in `/home/user/render-tools` (npm). Vendored GSAP + Geist fonts inside each project (no CDN).

### HyperFrames findings
- Check gates: `npx hyperframes check` = lint + runtime + layout + contrast + craft. Errors fail check; safe-zone/type-floor/line-unread are warnings but should be fixed.
- Safe zones (default = TikTok∩Reels∩Shorts intersection, scaled to 1080×1920): all reading text in y 288–1248; right edge ≤888 above y840, ≤780 below y840; left ≥120. Decorative SVG without text is exempt.
- Type floor 28px; readability floor ≈ 0.5s + 0.3s/word; closing line ≥2s before end; frame 0 must not be empty.
- CSS `transform: scale(0)` + GSAP scale tween = lint error — use `tl.fromTo` (exempt) instead.
- `z-index:-1` highlight behind opaque card bg = hidden — use `z-index:0` + positioned text spans above.
- Variables: `data-composition-variables='[{id,type,label,default}]'` on root + `window.__hyperframes.getVariables()` at script init; `--variables '{json}'` at render. Works (verified with item/price swap render).

### Repo layout added
- `marketing/launch/` — Prompt 1 deliverables (30-day plan, hero copy, 15s scripts, weekly calendar).
- `marketing/prompts/README.md` — the three reusable prompts + data guard.
- `marketing/video/` — HyperFrames projects (mzansi-cart-promo, mzansi-weekly-specials); renders/ and .hyperframes/ gitignored.
- Data guard: seed catalog supports "save up to R247/monthly trolley" (33-item comparison), not an unverified R180+ average.
