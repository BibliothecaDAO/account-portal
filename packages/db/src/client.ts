import type { NeonQueryFunction } from "@neondatabase/serverless";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { neon, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

import { env } from "../env";
//import * as authSchema from "./schema/auth";
import * as schema from "./schema";

if (!env.VERCEL_ENV) {
  neonConfig.wsProxy = (/*host*/) => `127.0.0.1/v1`;
  neonConfig.useSecureWebSocket = false;
  neonConfig.pipelineTLS = false;
  neonConfig.pipelineConnect = false;
}

/** Stands in for the connection with no DATABASE_URL: the module loads and every query rejects. */
function createUnsetConnection(): NeonQueryFunction<false, false> {
  console.warn("DATABASE_URL is not set");
  const reject = () => Promise.reject(new Error("DATABASE_URL is not set"));
  return Object.assign(reject, {
    query: reject,
    transaction: reject,
  }) as unknown as NeonQueryFunction<false, false>;
}

export const neonSql = env.DATABASE_URL
  ? neon(env.DATABASE_URL)
  : createUnsetConnection();

export const db = drizzle(neonSql, { schema: { ...schema } });

export type Database = NodePgDatabase<typeof schema>;
