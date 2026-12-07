import type { PoolRewards, PoolWeek } from "./velords-pool";
import {
  POOL_WEEK_SECONDS,
  poolWeekStarts,
  weeklyApyPercent,
} from "./velords-pool";

/** The two provider calls the reader needs, so a caller can pass any provider. */
export interface PoolProvider {
  getBlockNumber(): Promise<number>;
  callContract(
    call: { contractAddress: string; entrypoint: string; calldata: string[] },
    blockIdentifier?: number,
  ): Promise<string[]>;
}

interface CachedWeek {
  allocationWei: bigint;
  /** The pool has booked all it will allocate to the week, so the figure cannot change. */
  allocationFinal: boolean;
  allocationFetchedAtMs: number;
  veSupplyWei?: bigint;
}

export type PoolWeekCache = Map<string, CachedWeek>;

export const sharedPoolWeekCache: PoolWeekCache = new Map();

/** How long a figure that can still change is trusted. */
export const OPEN_WEEK_TTL_MS = 60_000;

const MAX_CALLS_IN_FLIGHT = 6;
const MAX_RETRIES = 3;
const RETRY_BASE_MS = 250;

const u256 = ([low = "0x0", high = "0x0"]: string[]) =>
  BigInt(low) + (BigInt(high) << 128n);

const u64 = ([value = "0x0"]: string[]) => Number(BigInt(value));

/** A throttled or failing node: HTTP 429 and 5xx, as starknet.js and fetch report them. */
function isTransient(error: unknown): boolean {
  const status = (error as { status?: number | string } | null)?.status;
  const text = `${error instanceof Error ? error.message : String(error)} ${
    typeof status === "number" || typeof status === "string" ? status : ""
  }`;
  return /\b429\b|\b5\d\d\b|rate limit|too many requests|timeout|timed out|fetch failed/i.test(
    text,
  );
}

const sleepFor = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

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
    Array.from({ length: Math.min(MAX_CALLS_IN_FLIGHT, items.length) }, worker),
  );
}

/**
 * The reward pool's weekly ledger for every pool week that starts in `[startSeconds, endSeconds]`,
 * read at one accepted block.
 *
 * - A week's allocation is final when `weekEnd <= get_last_token_time`.
 * - A week's supply is read only once `weekStart < get_time_cursor`.
 * - Final allocations and recorded supplies are kept for the life of the process; the rest for 60 s.
 * - If any read fails the whole read fails: there are no partial bars.
 */
export async function readPoolRewards({
  provider,
  poolAddress,
  startSeconds,
  endSeconds,
  nowMs = Date.now(),
  cache = sharedPoolWeekCache,
  sleep = sleepFor,
}: {
  provider: PoolProvider;
  poolAddress: string;
  startSeconds: number;
  endSeconds: number;
  nowMs?: number;
  cache?: PoolWeekCache;
  sleep?: (ms: number) => Promise<void>;
}): Promise<PoolRewards> {
  const blockNumber = await provider.getBlockNumber();

  const call = async (entrypoint: string, calldata: string[]) => {
    for (let attempt = 0; ; attempt++) {
      try {
        return await provider.callContract(
          { contractAddress: poolAddress, entrypoint, calldata },
          blockNumber,
        );
      } catch (error) {
        if (attempt >= MAX_RETRIES || !isTransient(error)) throw error;
        await sleep(RETRY_BASE_MS * 2 ** attempt);
      }
    }
  };

  const [lastTokenTime, timeCursor] = await Promise.all([
    call("get_last_token_time", []).then(u64),
    call("get_time_cursor", []).then(u64),
  ]);

  const starts = poolWeekStarts(startSeconds, endSeconds);
  const keyOf = (start: number) => `${poolAddress}:${start}`;
  const entries = new Map<number, CachedWeek>();

  await forEachLimited(starts, async (start) => {
    const key = keyOf(start);
    let entry = cache.get(key);
    const allocationFinal = start + POOL_WEEK_SECONDS <= lastTokenTime;
    // A figure read before the week turned final may be missing what the checkpoint booked.
    const fresh =
      entry !== undefined &&
      (entry.allocationFinal ||
        (!allocationFinal &&
          nowMs - entry.allocationFetchedAtMs < OPEN_WEEK_TTL_MS));
    if (!entry || !fresh) {
      const allocationWei = u256(await call("get_tokens_per_week", [String(start)]));
      entry = {
        allocationWei,
        allocationFinal,
        allocationFetchedAtMs: nowMs,
        veSupplyWei: entry?.veSupplyWei,
      };
      cache.set(key, entry);
    }
    if (start < timeCursor && entry.veSupplyWei === undefined) {
      const veSupplyWei = u256(await call("get_ve_supply", [String(start)]));
      entry = { ...entry, veSupplyWei };
      cache.set(key, entry);
    }
    entries.set(start, entry);
  });

  const weeks: PoolWeek[] = starts.map((start) => {
    const entry = entries.get(start);
    if (!entry) throw new Error(`Pool week ${start} was not read`);
    // A week is final by the checkpoint as read now, even if the cached figure predates it.
    const allocationFinal = start + POOL_WEEK_SECONDS <= lastTokenTime;
    const supplyReady = start < timeCursor && entry.veSupplyWei !== undefined;
    return {
      weekStart: start,
      weekEnd: start + POOL_WEEK_SECONDS,
      allocationWei: entry.allocationWei.toString(),
      allocationFinal,
      veSupplyWei: supplyReady ? (entry.veSupplyWei ?? 0n).toString() : null,
      apyPercent: weeklyApyPercent(
        entry.allocationWei,
        supplyReady ? (entry.veSupplyWei ?? 0n) : null,
      ),
    };
  });

  return { weeks, blockNumber, asOf: Math.floor(nowMs / 1000) };
}
