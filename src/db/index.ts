import path from "path";
import fs from "fs";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePglite, type PgliteDatabase } from "drizzle-orm/pglite";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import postgres from "postgres";
import {
  drizzle as drizzlePostgres,
  type PostgresJsDatabase,
} from "drizzle-orm/postgres-js";
import { count } from "drizzle-orm";
import * as schema from "@/db/schema";
import { seedDatabase } from "@/db/seed-runner";

export type AppDatabase =
  | PostgresJsDatabase<typeof schema>
  | PgliteDatabase<typeof schema>;

declare global {
  // eslint-disable-next-line no-var
  var __mzansiDbPromise: Promise<PgliteDatabase<typeof schema>> | undefined;
  // eslint-disable-next-line no-var
  var __mzansiPgDb: PostgresJsDatabase<typeof schema> | undefined;
}

async function initEmbeddedPostgres(): Promise<PgliteDatabase<typeof schema>> {
  const migrationsFolder = path.join(process.cwd(), "drizzle");
  const isTest = Boolean(process.env.VITEST);
  const isServerless = Boolean(process.env.VERCEL);

  let client: PGlite;
  if (isTest || isServerless) {
    client = new PGlite();
    await client.waitReady;
  } else {
    const dataDir = path.join(process.cwd(), ".local", "pgdata");
    try {
      fs.mkdirSync(path.dirname(dataDir), { recursive: true });
      client = new PGlite(dataDir);
      await client.waitReady;
    } catch {
      // Fallback to in-memory Postgres if parallel static build workers contend on lock
      client = new PGlite();
      await client.waitReady;
    }
  }

  const db = drizzlePglite(client, { schema });

  await migratePglite(db, { migrationsFolder });

  const existing = await db.select({ value: count() }).from(schema.retailers);
  if ((existing[0]?.value ?? 0) === 0) {
    await seedDatabase(db);
  }

  return db;
}

/**
 * Returns a connected PostgreSQL Drizzle instance:
 * - Uses `DATABASE_URL` (Supabase / Neon / managed PostgreSQL) when configured
 * - Automatically boots & seeds an embedded PostgreSQL 16 (PGlite) database locally otherwise
 */
export async function getDb(): Promise<PgliteDatabase<typeof schema>> {
  const databaseUrl = process.env.DATABASE_URL?.trim();

  if (databaseUrl) {
    if (!globalThis.__mzansiPgDb) {
      const sql = postgres(databaseUrl, {
        max: 10,
        prepare: false,
      });
      globalThis.__mzansiPgDb = drizzlePostgres(sql, { schema });
    }
    return globalThis.__mzansiPgDb as unknown as PgliteDatabase<typeof schema>;
  }

  if (!globalThis.__mzansiDbPromise) {
    globalThis.__mzansiDbPromise = initEmbeddedPostgres();
  }

  return globalThis.__mzansiDbPromise;
}
