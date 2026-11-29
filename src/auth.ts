import NextAuth, { type DefaultSession } from "next-auth";
import Google from "next-auth/providers/google";
import Resend from "next-auth/providers/resend";
import Credentials from "next-auth/providers/credentials";
import type { Provider } from "next-auth/providers";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { users } from "@/db/schema";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: string;
    } & DefaultSession["user"];
  }
}

const providers: Provider[] = [
  Credentials({
    id: "mzansi-email",
    name: "Instant Shopper Sign-In",
    credentials: {
      email: {
        label: "Email address",
        type: "email",
        placeholder: "thabo@mzansicart.co.za",
      },
      name: {
        label: "Display name",
        type: "text",
        placeholder: "Thabo Mokoena",
      },
    },
    async authorize(credentials) {
      const email =
        typeof credentials?.email === "string"
          ? credentials.email.trim().toLowerCase()
          : "";
      if (!email || !email.includes("@")) {
        return null;
      }

      const displayName =
        typeof credentials?.name === "string" && credentials.name.trim()
          ? credentials.name.trim()
          : email.split("@")[0] ?? "Mzansi Shopper";

      const db = await getDb();
      const existing = await db
        .select()
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

      let record = existing[0];
      if (!record) {
        const [created] = await db
          .insert(users)
          .values({
            email,
            name: displayName,
            role: email.endsWith("@mzansicart.co.za") ? "admin" : "shopper",
          })
          .returning();
        record = created;
      }

      if (!record) return null;

      return {
        id: record.id,
        name: record.name ?? displayName,
        email: record.email,
      };
    },
  }),
];

if (process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET) {
  providers.unshift(
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
    })
  );
}

if (process.env.AUTH_RESEND_KEY) {
  providers.unshift(
    Resend({
      apiKey: process.env.AUTH_RESEND_KEY,
      from: process.env.AUTH_EMAIL_FROM ?? "specials@mzansicart.co.za",
    })
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  secret:
    process.env.AUTH_SECRET ??
    "mzansi-cart-local-dev-secret-change-in-production-32chars",
  session: {
    strategy: "jwt",
  },
  providers,
  callbacks: {
    async jwt({ token, user }) {
      if (user?.id) {
        token.sub = user.id;
      }
      if (user?.email) {
        const db = await getDb();
        const found = await db
          .select({ role: users.role, id: users.id })
          .from(users)
          .where(eq(users.email, user.email))
          .limit(1);
        if (found[0]) {
          token.sub = found[0].id;
          token.role = found[0].role;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = typeof token.sub === "string" ? token.sub : "";
        session.user.role =
          typeof token.role === "string" ? token.role : "shopper";
      }
      return session;
    },
  },
});
