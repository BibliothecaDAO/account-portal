import { RpcProvider } from "starknet";

import type { PoolRewards, PoolWeek } from "./velords-pool";
import { POOL_WEEK_SECONDS, poolWeekStarts } from "./velords-pool";

/** The two provider calls the reader needs, so a caller can pass any provider. */
export interface PoolProvider {
  getBlockNumber(): Promise<number>;
  callContract(
    call: { contractAddress: string; entrypoint: string; calldata: string[] },
    blockIdentifier?: number,
  ): Promise<string[]>;
}

/**
 * Values the pool can no longer change, shared by every read in the process: an allocation once
 * its week is final, and a week's ve supply once the pool's time cursor has passed the week.
 * Nothing provisional is kept, so a read never mixes figures from two blocks.
 */
interface ImmutableWeek {
  allocationWei?: bigint;
  veSupplyWei?: bigint;
}

export type PoolWeekCache = Map<string, ImmutableWeek>;

export const sharedPoolWeekCache: PoolWeekCache = new Map();

/** Runs at most `limit` calls at once, queueing the rest in order. */
export interface RpcLimiter {
  run<T>(task: () => Promise<T>): Promise<T>;
}

export function createRpcLimiter(limit: number): RpcLimiter {
  let active = 0;
  const waiting: (() => void)[] = [];
  const release = () => {
    active--;
    waiting.shift()?.();
  };
  return {
    async run<T>(task: () => Promise<T>): Promise<T> {
      if (active >= limit) {
        await new Promise<void>((resolve) => waiting.push(resolve));
      }
      active++;
      try {
        return await task();
      } finally {
        release();
      }
    },
  };
}

export const MAX_CALLS_IN_FLIGHT = 6;

/** One limiter for the whole process, so overlapping requests share the six calls. */
export const sharedRpcLimiter = createRpcLimiter(MAX_CALLS_IN_FLIGHT);

const MAX_RETRIES = 3;
const RETRY_BASE_MS = 250;

/** The error a failed reply from the node is given, so its HTTP status survives the provider's rewrap. */
const httpStatusMessage = (status: number) => `HTTP ${status}`;

/** A throttled or failing node: HTTP 429 and 5xx, and the usual network failures. */
export function isTransient(error: unknown): boolean {
  const status = (error as { status?: unknown } | null)?.status;
  if (typeof status === "number") return status === 429 || status >= 500;
  const text = error instanceof Error ? error.message : String(error);
  return /\bHTTP (?:429|5\d\d)\b|\b429\b|too many requests|rate limit|timeout|timed out|fetch failed|ECONNRESET|socket hang up/i.test(
    text,
  );
}

const sleepFor = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** A reply that is not the shape the entrypoint returns. It is an error, and nothing is cached from it. */
export class MalformedPoolReply extends Error {
  constructor(entrypoint: string) {
    super(`Malformed reply from ${entrypoint}`);
    this.name = "MalformedPoolReply";
  }
}

const UINT128 = 1n << 128n;

/** A u256 is two felts, low then high, each below 2^128. */
function u256(reply: string[], entrypoint: string): bigint {
  if (reply.length !== 2) throw new MalformedPoolReply(entrypoint);
  try {
    const low = BigInt(reply[0] ?? "");
    const high = BigInt(reply[1] ?? "");
    if (low < 0n || high < 0n || low >= UINT128 || high >= UINT128) {
      throw new MalformedPoolReply(entrypoint);
    }
    return low + (high << 128n);
  } catch {
    throw new MalformedPoolReply(entrypoint);
  }
}

/** A u64 is exactly one felt. */
function u64(reply: string[], entrypoint: string): number {
  if (reply.length !== 1) throw new MalformedPoolReply(entrypoint);
  try {
    const value = BigInt(reply[0] ?? "");
    if (value < 0n || value >= 1n << 64n) throw new MalformedPoolReply(entrypoint);
    return Number(value);
  } catch {
    throw new MalformedPoolReply(entrypoint);
  }
}

/**
 * A starknet.js provider whose failed replies keep their HTTP status. Without it, a plain-text 503
 * from a gateway reaches the caller as a JSON parse error and looks permanent.
 */
export function createPoolProvider(
  nodeUrl: string,
  baseFetch: typeof fetch = fetch,
): PoolProvider {
  return new RpcProvider({
    nodeUrl,
    baseFetch: async (input, init) => {
      const response = await baseFetch(input, init);
      if (!response.ok) throw new Error(httpStatusMessage(response.status));
      return response;
    },
  });
}

/**
 * The reward pool's weekly ledger for every pool week that starts in `[startSeconds, endSeconds]`,
 * read at one accepted block.
 *
 * - A week's allocation is final when `weekEnd <= get_last_token_time`.
 * - A week's supply is read only once `weekStart < get_time_cursor`.
 * - Only final allocations and recorded supplies are shared between reads. Every other value is
 *   read at this read's block, so one read never mixes blocks.
 * - Every node call, the block lookup included, goes through one shared limiter and the same
 *   bounded retry with backoff.
 * - If any read fails the whole read fails: there are no partial bars.
 */
export async function readPoolRewards({
  provider,
  poolAddress,
  startSeconds,
  endSeconds,
  nowMs = Date.now(),
  cache = sharedPoolWeekCache,
  limiter = sharedRpcLimiter,
  sleep = sleepFor,
}: {
  provider: PoolProvider;
  poolAddress: string;
  startSeconds: number;
  endSeconds: number;
  nowMs?: number;
  cache?: PoolWeekCache;
  limiter?: RpcLimiter;
  sleep?: (ms: number) => Promise<void>;
}): Promise<PoolRewards> {
  /** One node call: a slot while it runs, none while it waits to retry. */
  const withRetry = async <T>(task: () => Promise<T>): Promise<T> => {
    for (let attempt = 0; ; attempt++) {
      try {
        return await limiter.run(task);
      } catch (error) {
        if (attempt >= MAX_RETRIES || !isTransient(error)) throw error;
        await sleep(RETRY_BASE_MS * 2 ** attempt);
      }
    }
  };

  const blockNumber = await withRetry(() => provider.getBlockNumber());

  const call = (entrypoint: string, calldata: string[]) =>
    withRetry(() =>
      provider.callContract(
        { contractAddress: poolAddress, entrypoint, calldata },
        blockNumber,
      ),
    );

  const [lastTokenTime, timeCursor] = await Promise.all([
    call("get_last_token_time", []).then((r) => u64(r, "get_last_token_time")),
    call("get_time_cursor", []).then((r) => u64(r, "get_time_cursor")),
  ]);

  const starts = poolWeekStarts(startSeconds, endSeconds);
  const keyOf = (start: number) => `${poolAddress}:${start}`;

  const weeks: PoolWeek[] = await Promise.all(
    starts.map(async (start) => {
      const key = keyOf(start);
      const allocationFinal = start + POOL_WEEK_SECONDS <= lastTokenTime;
      const supplyReady = start < timeCursor;
      const kept = cache.get(key);

      // A kept value is used only where this read's block agrees it can no longer change.
      let allocationWei = allocationFinal ? kept?.allocationWei : undefined;
      let veSupplyWei = supplyReady ? kept?.veSupplyWei : undefined;

      const [allocation, supply] = await Promise.all([
        allocationWei === undefined
          ? call("get_tokens_per_week", [String(start)]).then((r) =>
              u256(r, "get_tokens_per_week"),
            )
          : allocationWei,
        supplyReady && veSupplyWei === undefined
          ? call("get_ve_supply", [String(start)]).then((r) =>
              u256(r, "get_ve_supply"),
            )
          : veSupplyWei,
      ]);
      allocationWei = allocation;
      veSupplyWei = supply;

      if (allocationFinal || supplyReady) {
        cache.set(key, {
          allocationWei: allocationFinal ? allocationWei : kept?.allocationWei,
          veSupplyWei: supplyReady ? veSupplyWei : kept?.veSupplyWei,
        });
      }

      return {
        weekStart: start,
        weekEnd: start + POOL_WEEK_SECONDS,
        allocationWei: allocationWei.toString(),
        allocationFinal,
        veSupplyWei: veSupplyWei === undefined ? null : veSupplyWei.toString(),
      };
    }),
  );

  return { weeks, blockNumber, asOf: Math.floor(nowMs / 1000) };
}

/** The only error text the browser receives from a failed pool read. */
export const PUBLIC_POOL_ERROR = "Pool rewards could not be read.";

/** Removes anything URL-shaped, since a provider's message can carry the node's address and key. */
export function redactUrls(text: string): string {
  return text.replace(/\bhttps?:\/\/\S+/gi, "[url]");
}

/**
 * `readPoolRewards`, but a failure reaches the caller as one fixed error. The cause is logged on the
 * server with any URL removed.
 */
export async function readPoolRewardsPublic(
  args: Parameters<typeof readPoolRewards>[0],
  log: (message: string) => void = (message) => console.error(message),
): Promise<PoolRewards> {
  try {
    return await readPoolRewards(args);
  } catch (error) {
    const name = error instanceof Error ? error.name : "Error";
    const message = error instanceof Error ? error.message : String(error);
    log(`Pool rewards read failed: ${name}: ${redactUrls(message)}`);
    throw new Error(PUBLIC_POOL_ERROR);
  }
}
