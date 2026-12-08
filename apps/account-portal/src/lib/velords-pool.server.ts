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
  /**
   * A finished call passes its slot straight to the oldest waiter, and `active` does not change.
   * `active` falls only when nobody is waiting, so there is no moment at which a slot is free
   * but unclaimed for a newcomer to take.
   */
  const release = () => {
    const next = waiting.shift();
    if (next) next();
    else active--;
  };
  return {
    async run<T>(task: () => Promise<T>): Promise<T> {
      if (active >= limit || waiting.length > 0) {
        // Woken with the slot already ours: it is counted in `active` and is not counted again.
        await new Promise<void>((resolve) => waiting.push(resolve));
      } else {
        active++;
      }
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

/** The block lookup returned something that is not a block: starknet.js would send every later call to `latest`. */
export class BlockLookupError extends Error {
  constructor() {
    super("Block lookup returned no usable block number");
    this.name = "BlockLookupError";
  }
}

/** A queued call that did not start because its read had already failed. It is never the cause. */
class ReadAborted extends Error {
  constructor() {
    super("Read aborted");
    this.name = "ReadAborted";
  }
}

/** A block number is a non-negative safe integer; anything else is an error before any contract call. */
function requireBlockNumber(value: unknown): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    throw new BlockLookupError();
  }
  return value;
}

const UINT128 = 1n << 128n;
const UINT64 = 1n << 64n;
/** The Starknet field prime, 2^251 + 17 * 2^192 + 1. A felt is below it. */
const FIELD_PRIME = (1n << 251n) + 17n * (1n << 192n) + 1n;

const HEX_FELT = /^0x[0-9a-fA-F]{1,64}$/;
const DECIMAL_FELT = /^[0-9]{1,78}$/;

/**
 * The one place a node's reply value becomes a number. It accepts only a string that is `0x` and
 * one to 64 hex digits, or one to 78 decimal digits, and that is below the field prime. Everything
 * else is malformed: `BigInt("")` is `0n` and `BigInt(" 7 ")` is `7n`, so a blank, padded or
 * missing value would otherwise pass as a real zero and be cached for good.
 */
function parseFelt(value: unknown, entrypoint: string): bigint {
  if (typeof value !== "string" || !(HEX_FELT.test(value) || DECIMAL_FELT.test(value))) {
    throw new MalformedPoolReply(entrypoint);
  }
  const felt = BigInt(value);
  if (felt >= FIELD_PRIME) throw new MalformedPoolReply(entrypoint);
  return felt;
}

/** A reply is an array of exactly `length` felts. */
function felts(reply: unknown, length: number, entrypoint: string): bigint[] {
  if (!Array.isArray(reply) || reply.length !== length) {
    throw new MalformedPoolReply(entrypoint);
  }
  return reply.map((value) => parseFelt(value, entrypoint));
}

/** A u256 is two felts, low then high, each below 2^128. */
function u256(reply: unknown, entrypoint: string): bigint {
  const [low, high] = felts(reply, 2, entrypoint) as [bigint, bigint];
  if (low >= UINT128 || high >= UINT128) throw new MalformedPoolReply(entrypoint);
  return low + (high << 128n);
}

/** A u64 is exactly one felt, below 2^64. */
function u64(reply: unknown, entrypoint: string): number {
  const [value] = felts(reply, 1, entrypoint) as [bigint];
  if (value >= UINT64) throw new MalformedPoolReply(entrypoint);
  return Number(value);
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
  // The first failure of this read, and the flag that stops its queued calls from starting.
  let failed = false;
  let firstFailure: unknown;
  const fail = (error: unknown) => {
    if (error instanceof ReadAborted || failed) return;
    failed = true;
    firstFailure = error;
  };
  /** Runs one step of this read, recording its failure so the rest of the read stops. */
  const guard = async <T>(step: () => Promise<T>): Promise<T> => {
    try {
      return await step();
    } catch (error) {
      fail(error);
      throw error;
    }
  };

  /** One node call: a slot while it runs, none while it waits to retry. A call queued after a failure never starts. */
  const withRetry = async <T>(task: () => Promise<T>): Promise<T> => {
    for (let attempt = 0; ; attempt++) {
      try {
        return await limiter.run(() => {
          if (failed) throw new ReadAborted();
          return task();
        });
      } catch (error) {
        if (error instanceof ReadAborted) throw error;
        if (attempt >= MAX_RETRIES || !isTransient(error)) {
          fail(error);
          throw error;
        }
        await sleep(RETRY_BASE_MS * 2 ** attempt);
      }
    }
  };

  try {
    const blockNumber = requireBlockNumber(
      await withRetry(() => provider.getBlockNumber()),
    );

    const call = (entrypoint: string, calldata: string[]) =>
      withRetry(() =>
        provider.callContract(
          { contractAddress: poolAddress, entrypoint, calldata },
          blockNumber,
        ),
      );

    const [lastTokenTime, timeCursor] = await Promise.all([
      guard(() => call("get_last_token_time", []).then((r) => u64(r, "get_last_token_time"))),
      guard(() => call("get_time_cursor", []).then((r) => u64(r, "get_time_cursor"))),
    ]);

    const starts = poolWeekStarts(startSeconds, endSeconds);
    const keyOf = (start: number) => `${poolAddress}:${start}`;

    const weeks: PoolWeek[] = await Promise.all(
      starts.map((start) =>
        guard(async () => {
          const key = keyOf(start);
          const allocationFinal = start + POOL_WEEK_SECONDS <= lastTokenTime;
          const supplyReady = start < timeCursor;
          const kept = cache.get(key);

          // A kept value is used only where this read's block agrees it can no longer change.
          const keptAllocation = allocationFinal ? kept?.allocationWei : undefined;
          const keptSupply = supplyReady ? kept?.veSupplyWei : undefined;

          const [allocationWei, veSupplyWei] = await Promise.all([
            keptAllocation === undefined
              ? call("get_tokens_per_week", [String(start)]).then((r) =>
                  u256(r, "get_tokens_per_week"),
                )
              : keptAllocation,
            supplyReady && keptSupply === undefined
              ? call("get_ve_supply", [String(start)]).then((r) =>
                  u256(r, "get_ve_supply"),
                )
              : keptSupply,
          ]);

          if (allocationFinal || supplyReady) {
            // Merge into what is there now: a read at an older block, finishing late, must not
            // remove a value a newer read has already made final.
            const current = cache.get(key);
            cache.set(key, {
              allocationWei: allocationFinal ? allocationWei : current?.allocationWei,
              veSupplyWei: supplyReady ? veSupplyWei : current?.veSupplyWei,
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
      ),
    );

    return { weeks, blockNumber, asOf: Math.floor(nowMs / 1000) };
  } catch (error) {
    // Calls still in flight may reject after the first failure; the first one is the cause.
    throw failed ? firstFailure : error;
  }
}

/** The only error text the browser receives from a failed pool read. */
export const PUBLIC_POOL_ERROR = "Pool rewards could not be read.";

/**
 * The one line the server logs for a failed pool read: a fixed category and, for a failed HTTP
 * reply, its numeric status. The status is read only from the exact text `createPoolProvider`
 * writes, so nothing an upstream wrote can reach the log: not its message, its name, a URL or a
 * credential.
 */
export function describePoolFailure(error: unknown): string {
  if (error instanceof BlockLookupError) return "block lookup";
  if (error instanceof MalformedPoolReply) return "malformed reply";
  const status = error instanceof Error ? /^HTTP (\d{3})$/.exec(error.message)?.[1] : undefined;
  return status ? `http ${status}` : "other";
}

/**
 * `readPoolRewards`, but a failure reaches the caller as one fixed error, and the server logs only
 * `describePoolFailure`.
 */
export async function readPoolRewardsPublic(
  args: Parameters<typeof readPoolRewards>[0],
  log: (message: string) => void = (message) => console.error(message),
): Promise<PoolRewards> {
  try {
    return await readPoolRewards(args);
  } catch (error) {
    log(`Pool rewards read failed: ${describePoolFailure(error)}`);
    throw new Error(PUBLIC_POOL_ERROR);
  }
}
