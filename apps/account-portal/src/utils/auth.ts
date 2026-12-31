import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { env } from "env";

import { db } from "@realms-world/db/client";

import { siws } from "./auth/auth-siws-plugin";

/**
 * With no secret set, Better Auth falls back to one published in its source, or refuses to run in
 * production. A random one per process keeps the pages up and session cookies unforgeable;
 * sessions then end with the process.
 */
function getFallbackSecret() {
  const { AUTH_SECRET, BETTER_AUTH_SECRET, BETTER_AUTH_SECRETS } = process.env;
  if (BETTER_AUTH_SECRET || BETTER_AUTH_SECRETS || AUTH_SECRET) return undefined;
  console.warn("BETTER_AUTH_SECRET is not set");
  return crypto.randomUUID() + crypto.randomUUID();
}

export const auth = betterAuth({
  secret: getFallbackSecret(),
  baseURL: env.VITE_BASE_URL ?? "http://localhost:3000",
  database: drizzleAdapter(db, {
    provider: "pg",
  }),

  // https://www.better-auth.com/docs/concepts/session-management#session-caching
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 60 * 60, // 60 minutes
    },
  },

  plugins: [siws({ domain: env.VITE_BASE_URL ?? "http://localhost:3000" })],
});
