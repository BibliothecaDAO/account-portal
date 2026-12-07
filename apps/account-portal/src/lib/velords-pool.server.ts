import type { PoolWeek } from "./velords-pool";
import { POOL_WEEK_SECONDS, poolWeekKey, poolWeekStarts } from "./velords-pool";

/** The one starknet.js call the reader needs, so a caller can pass any provider. */
export interface PoolProvider {
  callContract(call: {
    contractAddress: string;
    entrypoint: string;
    calldata: string[];
  }): Promise<string[]>;
}

interface CachedWeek {
  tokensWei: bigint;
  veSupplyWei: bigint;
  /** The pool's last checkpoint is past the week's end, so these figures cannot change. */
  final: boolean;
  fetchedAtMs: number;
}

export type PoolWeekCache = Map<string, CachedWeek>;

export const sharedPoolWeekCache: PoolWeekCache = new Map();

/** How long a week that can still change is trusted. */
export const OPEN_WEEK_TTL_MS = 60_000;

const MAX_WEEKS_IN_FLIGHT = 6;

const u256 = ([low = "0x0", high = "0x0"]: string[]) =>
  BigInt(low) + (BigInt(high) << 128n);

/** Runs `run` over every item, with at most `MAX_WEEKS_IN_FLIGHT` running at once. */
async function forEachLimited<T>(
  items: T[],
  run: (item: T) => Promise<void>,
): Promise<void> {
  const queue = [...items];
  const worker = async () => {
    for (let item = queue.shift(); item !== undefined; item = queue.shift()) {
      await run(item);
    }
  };
  await Promise.all(
    Array.from({ length: Math.min(MAX_WEEKS_IN_FLIGHT, items.length) }, worker),
  );
}

/**
 * The LORDS the reward pool distributes each week, and its ve supply that week, read from
 * the pool's own ledger for every pool week touching `[startSeconds, endSeconds]`.
 */
export async function readPoolWeeks({
  provider,
  poolAddress,
  startSeconds,
  endSeconds,
  nowMs = Date.now(),
  cache = sharedPoolWeekCache,
}: {
  provider: PoolProvider;
  poolAddress: string;
  startSeconds: number;
  endSeconds: number;
  nowMs?: number;
  cache?: PoolWeekCache;
}): Promise<PoolWeek[]> {
  const call = async (entrypoint: string, calldata: string[]) =>
    provider.callContract({ contractAddress: poolAddress, entrypoint, calldata });

  const starts = poolWeekStarts(startSeconds, endSeconds);
  const keyOf = (start: number) => `${poolAddress}:${start}`;
  const isFresh = (start: number) => {
    const hit = cache.get(keyOf(start));
    return hit !== undefined && (hit.final || nowMs - hit.fetchedAtMs < OPEN_WEEK_TTL_MS);
  };

  const missing = starts.filter((start) => !isFresh(start));
  if (missing.length > 0) {
    const lastTokenTime = Number(BigInt((await call("get_last_token_time", []))[0] ?? "0x0"));
    await forEachLimited(missing, async (start) => {
      const calldata = [String(start)];
      const [tokens, supply] = await Promise.all([
        call("get_tokens_per_week", calldata),
        call("get_ve_supply", calldata),
      ]);
      cache.set(keyOf(start), {
        tokensWei: u256(tokens),
        veSupplyWei: u256(supply),
        final: start + POOL_WEEK_SECONDS < lastTokenTime,
        fetchedAtMs: nowMs,
      });
    });
  }

  const nowSeconds = Math.floor(nowMs / 1000);
  return starts.map((start) => {
    const week = cache.get(keyOf(start));
    if (!week) throw new Error(`Pool week ${poolWeekKey(start)} was not read`);
    return {
      week: poolWeekKey(start),
      tokensWei: week.tokensWei.toString(),
      veSupplyWei: week.veSupplyWei.toString(),
      inProgress: start + POOL_WEEK_SECONDS > nowSeconds,
    };
  });
}
