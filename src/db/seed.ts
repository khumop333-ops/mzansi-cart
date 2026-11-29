import { getDb } from "@/db";
import { seedDatabase } from "@/db/seed-runner";
import { count } from "drizzle-orm";
import * as schema from "@/db/schema";

async function main(): Promise<void> {
  console.log("🇿🇦 Connecting to MzansiCart PostgreSQL database...");
  const db = await getDb();

  // Ensure idempotent seed even when invoked manually after bootstrap
  await seedDatabase(db);

  const [retailerTotal] = await db.select({ value: count() }).from(schema.retailers);
  const [aisleTotal] = await db.select({ value: count() }).from(schema.aisles);
  const [productTotal] = await db.select({ value: count() }).from(schema.products);
  const [priceTotal] = await db.select({ value: count() }).from(schema.storePrices);
  const [historyTotal] = await db
    .select({ value: count() })
    .from(schema.priceHistory);

  console.log("✅ Seed complete:");
  console.log(`   • Retailers:      ${retailerTotal?.value ?? 0}`);
  console.log(`   • Aisles:         ${aisleTotal?.value ?? 0}`);
  console.log(`   • SA Products:    ${productTotal?.value ?? 0}`);
  console.log(`   • Store Prices:   ${priceTotal?.value ?? 0}`);
  console.log(`   • 90d History:    ${historyTotal?.value ?? 0}`);
}

main()
  .then(() => {
    process.exit(0);
  })
  .catch((err) => {
    console.error("❌ Failed to seed database:", err);
    process.exit(1);
  });
