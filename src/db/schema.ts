import {
  pgTable,
  pgEnum,
  serial,
  uuid,
  text,
  integer,
  numeric,
  boolean,
  jsonb,
  timestamp,
  uniqueIndex,
  index,
  primaryKey,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import type { AdapterAccountType } from "next-auth/adapters";

// ---------------------------------------------------------------------------
// PostgreSQL Enums
// ---------------------------------------------------------------------------

export const unitTypeEnum = pgEnum("unit_type", ["g", "ml", "ea"]);

export const priceSourceTypeEnum = pgEnum("price_source_type", [
  "api_scrape",
  "leaflet_ocr",
  "crowdsourced_verified",
]);

export const saRegionEnum = pgEnum("sa_region", [
  "Gauteng",
  "Western Cape",
  "KwaZulu-Natal",
  "Eastern Cape",
  "Free State",
  "Limpopo",
  "Mpumalanga",
  "North West",
  "Northern Cape",
  "National",
]);

export const flyerStatusEnum = pgEnum("flyer_status", [
  "pending_ocr",
  "published",
  "expired",
]);

export const submissionStatusEnum = pgEnum("submission_status", [
  "pending",
  "approved",
  "rejected",
]);

// ---------------------------------------------------------------------------
// JSONB Domain Types
// ---------------------------------------------------------------------------

export interface MultiBuyRule {
  qty: number;
  totalCents: number;
}

export type UnitType = (typeof unitTypeEnum.enumValues)[number];
export type PriceSourceType = (typeof priceSourceTypeEnum.enumValues)[number];
export type SaRegion = (typeof saRegionEnum.enumValues)[number];
export type FlyerStatus = (typeof flyerStatusEnum.enumValues)[number];
export type SubmissionStatus = (typeof submissionStatusEnum.enumValues)[number];

// ---------------------------------------------------------------------------
// Auth.js v5 / User Profile Tables
// ---------------------------------------------------------------------------

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name"),
  email: text("email").unique(),
  emailVerified: timestamp("email_verified", { mode: "date" }),
  image: text("image"),
  preferredRegion: saRegionEnum("preferred_region").default("Gauteng").notNull(),
  availableRetailerSlugs: jsonb("available_retailer_slugs")
    .$type<string[]>()
    .default([
      "shoprite",
      "checkers",
      "pick-n-pay",
      "boxer",
      "woolworths",
      "spar",
    ])
    .notNull(),
  activeLoyaltyCards: jsonb("active_loyalty_cards")
    .$type<string[]>()
    .default(["Xtra Savings", "Smart Shopper", "B-Rewards"])
    .notNull(),
  role: text("role").default("shopper").notNull(),
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
});

export const accounts = pgTable(
  "accounts",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").$type<AdapterAccountType>().notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("provider_account_id").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (account) => [
    primaryKey({
      columns: [account.provider, account.providerAccountId],
    }),
  ]
);

export const sessions = pgTable("sessions", {
  sessionToken: text("session_token").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date" }).notNull(),
});

export const verificationTokens = pgTable(
  "verification_tokens",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { mode: "date" }).notNull(),
  },
  (verificationToken) => [
    primaryKey({
      columns: [verificationToken.identifier, verificationToken.token],
    }),
  ]
);

// ---------------------------------------------------------------------------
// 1. retailers
// ---------------------------------------------------------------------------

export const retailers = pgTable("retailers", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  brandColor: text("brand_color").notNull(),
  loyaltyProgramName: text("loyalty_program_name").notNull(),
  hasLiquorStore: boolean("has_liquor_store").default(true).notNull(),
  logoUrl: text("logo_url").notNull(),
});

// ---------------------------------------------------------------------------
// 2. aisles (Supermarket Aisles / Sections)
// ---------------------------------------------------------------------------

export const aisles = pgTable("aisles", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  iconKey: text("icon_key").notNull(),
  sortOrder: integer("sort_order").notNull(),
  isAgeRestricted: boolean("is_age_restricted").default(false).notNull(),
});

// ---------------------------------------------------------------------------
// 3. products (Canonical Master SKU Catalog)
// ---------------------------------------------------------------------------

export const products = pgTable(
  "products",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    barcode: text("barcode").notNull(),
    canonicalName: text("canonical_name").notNull(),
    brand: text("brand").notNull(),
    packSize: text("pack_size").notNull(),
    unitQuantity: numeric("unit_quantity", {
      precision: 10,
      scale: 2,
    }).notNull(),
    unitType: unitTypeEnum("unit_type").notNull(),
    aisleId: integer("aisle_id")
      .notNull()
      .references(() => aisles.id, { onDelete: "restrict" }),
    imageUrl: text("image_url").notNull(),
    isCombo: boolean("is_combo").default(false).notNull(),
    createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    index("products_barcode_idx").on(table.barcode),
    index("products_aisle_id_idx").on(table.aisleId),
  ]
);

// ---------------------------------------------------------------------------
// 4. store_prices (Current Active Prices & Specials per Retailer)
// ---------------------------------------------------------------------------

export const storePrices = pgTable(
  "store_prices",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    retailerId: integer("retailer_id")
      .notNull()
      .references(() => retailers.id, { onDelete: "cascade" }),
    regularPriceCents: integer("regular_price_cents").notNull(),
    currentPriceCents: integer("current_price_cents").notNull(),
    loyaltyPriceCents: integer("loyalty_price_cents"),
    isOnSpecial: boolean("is_on_special").default(false).notNull(),
    discountPercent: integer("discount_percent"),
    multiBuyRule: jsonb("multi_buy_rule").$type<MultiBuyRule | null>(),
    specialTag: text("special_tag"),
    validFrom: timestamp("valid_from", { mode: "date" }).defaultNow().notNull(),
    validUntil: timestamp("valid_until", { mode: "date" }),
    sourceType: priceSourceTypeEnum("source_type")
      .default("api_scrape")
      .notNull(),
    inStock: boolean("in_stock").default(true).notNull(),
    lastVerifiedAt: timestamp("last_verified_at", { mode: "date" })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("store_prices_product_retailer_uidx").on(
      table.productId,
      table.retailerId
    ),
    index("store_prices_is_special_idx").on(table.isOnSpecial),
    index("store_prices_retailer_id_idx").on(table.retailerId),
  ]
);

// ---------------------------------------------------------------------------
// 5. price_history
// ---------------------------------------------------------------------------

export const priceHistory = pgTable(
  "price_history",
  {
    id: serial("id").primaryKey(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    retailerId: integer("retailer_id")
      .notNull()
      .references(() => retailers.id, { onDelete: "cascade" }),
    recordedPriceCents: integer("recorded_price_cents").notNull(),
    wasSpecial: boolean("was_special").default(false).notNull(),
    wasLoyaltyPrice: boolean("was_loyalty_price").default(false).notNull(),
    recordedAt: timestamp("recorded_at", { mode: "date" })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("price_history_product_recorded_idx").on(
      table.productId,
      table.recordedAt
    ),
  ]
);

// ---------------------------------------------------------------------------
// 6. flyers_and_specials
// ---------------------------------------------------------------------------

export const flyersAndSpecials = pgTable("flyers_and_specials", {
  id: uuid("id").defaultRandom().primaryKey(),
  retailerId: integer("retailer_id")
    .notNull()
    .references(() => retailers.id, { onDelete: "cascade" }),
  region: saRegionEnum("region").default("National").notNull(),
  title: text("title").notNull(),
  pdfOrImageUrl: text("pdf_or_image_url").notNull(),
  validFrom: timestamp("valid_from", { mode: "date" }).notNull(),
  validUntil: timestamp("valid_until", { mode: "date" }).notNull(),
  status: flyerStatusEnum("status").default("published").notNull(),
});

// ---------------------------------------------------------------------------
// 7. saved_baskets & basket_items
// ---------------------------------------------------------------------------

export const savedBaskets = pgTable("saved_baskets", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  availableRetailerSlugs: jsonb("available_retailer_slugs")
    .$type<string[]>()
    .notNull(),
  shareToken: text("share_token").notNull().unique(),
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
});

export const basketItems = pgTable("basket_items", {
  id: serial("id").primaryKey(),
  basketId: uuid("basket_id")
    .notNull()
    .references(() => savedBaskets.id, { onDelete: "cascade" }),
  productId: uuid("product_id")
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  selectedRetailerSlug: text("selected_retailer_slug"),
  quantity: integer("quantity").default(1).notNull(),
});

// ---------------------------------------------------------------------------
// 8. price_alerts
// ---------------------------------------------------------------------------

export const priceAlerts = pgTable("price_alerts", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
  contactEmail: text("contact_email"),
  productId: uuid("product_id")
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  targetPriceCents: integer("target_price_cents").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  lastTriggeredAt: timestamp("last_triggered_at", { mode: "date" }),
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
});

// ---------------------------------------------------------------------------
// 9. crowdsourced_submissions
// ---------------------------------------------------------------------------

export const crowdsourcedSubmissions = pgTable("crowdsourced_submissions", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  retailerId: integer("retailer_id")
    .notNull()
    .references(() => retailers.id, { onDelete: "cascade" }),
  productId: uuid("product_id").references(() => products.id, {
    onDelete: "set null",
  }),
  rawProductName: text("raw_product_name").notNull(),
  packSize: text("pack_size"),
  aisleSlug: text("aisle_slug"),
  submittedPriceCents: integer("submitted_price_cents").notNull(),
  regularPriceCents: integer("regular_price_cents"),
  isSpecial: boolean("is_special").default(false).notNull(),
  isLoyalty: boolean("is_loyalty").default(false).notNull(),
  submissionSource: text("submission_source").default("shopper").notNull(),
  proofImageUrl: text("proof_image_url").notNull(),
  status: submissionStatusEnum("status").default("pending").notNull(),
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
});

// ---------------------------------------------------------------------------
// 10. loyalty_cards (Shopper Rewards Card Wallet)
// ---------------------------------------------------------------------------

export const loyaltyCards = pgTable(
  "loyalty_cards",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
    guestDeviceId: text("guest_device_id"),
    programSlug: text("program_slug").notNull(),
    cardLabel: text("card_label").notNull(),
    retailerName: text("retailer_name"),
    cardNumber: text("card_number").notNull(),
    barcodeFormat: text("barcode_format").default("CODE_128").notNull(),
    cardPhotoDataUrl: text("card_photo_data_url"),
    isActiveForPricing: boolean("is_active_for_pricing")
      .default(true)
      .notNull(),
    createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    index("loyalty_cards_user_id_idx").on(table.userId),
    index("loyalty_cards_guest_device_idx").on(table.guestDeviceId),
  ]
);

// ---------------------------------------------------------------------------
// Drizzle Relations
// ---------------------------------------------------------------------------

export const retailersRelations = relations(retailers, ({ many }) => ({
  storePrices: many(storePrices),
  priceHistory: many(priceHistory),
  flyers: many(flyersAndSpecials),
  submissions: many(crowdsourcedSubmissions),
}));

export const aislesRelations = relations(aisles, ({ many }) => ({
  products: many(products),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  aisle: one(aisles, {
    fields: [products.aisleId],
    references: [aisles.id],
  }),
  storePrices: many(storePrices),
  priceHistory: many(priceHistory),
  basketItems: many(basketItems),
  priceAlerts: many(priceAlerts),
}));

export const storePricesRelations = relations(storePrices, ({ one }) => ({
  product: one(products, {
    fields: [storePrices.productId],
    references: [products.id],
  }),
  retailer: one(retailers, {
    fields: [storePrices.retailerId],
    references: [retailers.id],
  }),
}));

export const priceHistoryRelations = relations(priceHistory, ({ one }) => ({
  product: one(products, {
    fields: [priceHistory.productId],
    references: [products.id],
  }),
  retailer: one(retailers, {
    fields: [priceHistory.retailerId],
    references: [retailers.id],
  }),
}));

export const flyersAndSpecialsRelations = relations(
  flyersAndSpecials,
  ({ one }) => ({
    retailer: one(retailers, {
      fields: [flyersAndSpecials.retailerId],
      references: [retailers.id],
    }),
  })
);

export const savedBasketsRelations = relations(
  savedBaskets,
  ({ one, many }) => ({
    user: one(users, {
      fields: [savedBaskets.userId],
      references: [users.id],
    }),
    items: many(basketItems),
  })
);

export const basketItemsRelations = relations(basketItems, ({ one }) => ({
  basket: one(savedBaskets, {
    fields: [basketItems.basketId],
    references: [savedBaskets.id],
  }),
  product: one(products, {
    fields: [basketItems.productId],
    references: [products.id],
  }),
}));

export const priceAlertsRelations = relations(priceAlerts, ({ one }) => ({
  user: one(users, {
    fields: [priceAlerts.userId],
    references: [users.id],
  }),
  product: one(products, {
    fields: [priceAlerts.productId],
    references: [products.id],
  }),
}));

export const crowdsourcedSubmissionsRelations = relations(
  crowdsourcedSubmissions,
  ({ one }) => ({
    user: one(users, {
      fields: [crowdsourcedSubmissions.userId],
      references: [users.id],
    }),
    retailer: one(retailers, {
      fields: [crowdsourcedSubmissions.retailerId],
      references: [retailers.id],
    }),
    product: one(products, {
      fields: [crowdsourcedSubmissions.productId],
      references: [products.id],
    }),
  })
);

export const loyaltyCardsRelations = relations(loyaltyCards, ({ one }) => ({
  user: one(users, {
    fields: [loyaltyCards.userId],
    references: [users.id],
  }),
}));

// ---------------------------------------------------------------------------
// Inferred Model Types
// ---------------------------------------------------------------------------

export type Retailer = typeof retailers.$inferSelect;
export type NewRetailer = typeof retailers.$inferInsert;

export type Aisle = typeof aisles.$inferSelect;
export type NewAisle = typeof aisles.$inferInsert;

export type Product = typeof products.$inferSelect;
export type NewProduct = typeof products.$inferInsert;

export type StorePrice = typeof storePrices.$inferSelect;
export type NewStorePrice = typeof storePrices.$inferInsert;

export type PriceHistoryPoint = typeof priceHistory.$inferSelect;
export type FlyerSpecial = typeof flyersAndSpecials.$inferSelect;
export type SavedBasket = typeof savedBaskets.$inferSelect;
export type BasketItem = typeof basketItems.$inferSelect;
export type PriceAlert = typeof priceAlerts.$inferSelect;
export type CrowdsourcedSubmission =
  typeof crowdsourcedSubmissions.$inferSelect;
export type LoyaltyCardRecord = typeof loyaltyCards.$inferSelect;
export type NewLoyaltyCardRecord = typeof loyaltyCards.$inferInsert;
