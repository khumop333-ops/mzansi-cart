# MzansiCart — South African Specials, Supermarket Aisles & Store-Split Trolley PWA

MzansiCart is a mobile-first South African grocery, liquor, and weekly specials price-comparison web application comparing **Shoprite, Checkers, Pick n Pay, Boxer, Woolworths, and SPAR** (plus optional **Makro** and **Game**).

## Core Design Pillars

1. **Specials-First Orientation:** Weekly flyer promotions, loyalty swipe deals (*Xtra Savings*, *Smart Shopper*, *B-Rewards*, *WRewards*, *SPAR Rewards*, *mCard*), multi-buys (*2 for R62*, *4 for R60*), and expiry countdowns sit front and center.
2. **Familiar Supermarket Aisles with Mini Icons:** Browse across 12 structured supermarket sections (*All Specials, Sweets & Snacks, Cleaning, Toiletries, Poultry & Meat, Bakery, Rice & Pantry, Cooking Oils, Spices & Condiments, Dairy & Fridge, Liquor & Drinks [18+], Combos*).
3. **Store-Availability Filtering + Per-Item Store Selection + Store-by-Store Checklists:**
   - Select **Where can you shop?** (e.g., *Shoprite + Boxer Only*) to filter comparisons, lowest-price winners, and item options strictly to accessible stores.
   - Pick which available store to buy each trolley item from (or auto-pick cheapest available).
   - Generate **grouped store-by-store shopping checklists** with subtotals, interactive **Check-Off Mode**, **Copy Full List**, **WhatsApp export**, and **public shareable trolley links**.

## Tech Stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript (`strict: true`)
- **Styling:** Tailwind CSS v4, Lucide React icons, `next-themes` dark/light mode
- **Database & ORM:** PostgreSQL + Drizzle ORM (`drizzle-orm/pg-core` + `drizzle-kit`) — connects to Supabase/Neon via `DATABASE_URL` and automatically boots & seeds an embedded PostgreSQL 16 (`@electric-sql/pglite`) instance in local development when `DATABASE_URL` is omitted
- **Caching & Rate Limiting:** Upstash Redis (`@upstash/redis`, `@upstash/ratelimit`) with bounded local LRU fallback
- **Background Jobs & OCR:** Inngest (`src/jobs/`) for Cheerio web catalog scrapers, multimodal LLM weekly pamphlet OCR staging, price-drop alerts, and special expiration sweeps
- **Authentication:** Auth.js / NextAuth v5 (`src/auth.ts`)

## Getting Started

```bash
npm install
npm run db:generate   # Generate Drizzle SQL migrations
npm run db:seed       # Seed 43 SA products, 8 chains, 12 aisles & 90-day history
npm test              # Run Vitest unit tests
npm run dev           # Start server at http://0.0.0.0:3000
```
