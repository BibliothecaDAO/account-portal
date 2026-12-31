import type { Config } from "drizzle-kit";

import { env } from "./env";

if (!env.DATABASE_URL) throw new Error("DATABASE_URL is not set");

export default {
  schema: "./src/schema/index.ts",
  dialect: "postgresql",
  dbCredentials: {
    url: env.DATABASE_URL,
    ssl: true,
  },
} satisfies Config;
