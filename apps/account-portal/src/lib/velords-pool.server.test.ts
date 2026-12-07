import { beforeEach, describe, expect, it, vi } from "vitest";
import { parseEther } from "viem";

import { OPEN_WEEK_TTL_MS, readPoolRewards } from "./velords-pool.server";
import type { PoolProvider, PoolWeekCache } from "./velords-pool.server";

const POOL = "0x91b13b83e5c34112aa066a844d4cbe6af99b3d134293829ca1730ea4869a71";
const sec = (iso: string) => Date.parse(iso) / 1000;
const ms = (iso: string) => Date.parse(iso);
const hex = (n: bigint) => `0x${n.toString(16)}`;
const u256 = (n: bigint) => [hex(n & (2n ** 128n - 1n)), hex(n >> 128n)];

const NOV_26 = sec("2026-11-26T00:00:00Z");
const DEC_03 = sec("2026-12-03T00:00:00Z");
const DEC_10 = sec("2026-12-10T00:00:00Z");

interface Ledger {
  tokens: Record<number, bigint>;
  supply: Record<number, bigint>;
  lastTokenTime: number;
  timeCursor: number;
  blockNumber?: number;
}

/** A pool with a mutable ledger, answering the reads at the block asked for and recording each call. */
function fakePool(ledger: Ledger) {
  const calls: { entrypoint: string; calldata: string[]; block?: number }[] = [];
  let inFlight = 0;
  let peak = 0;
  const provider: PoolProvider = {
    getBlockNumber: () => Promise.resolve(ledger.blockNumber ?? 19_128_782),
    callContract: async ({ entrypoint, calldata }, block) => {
      inFlight++;
      peak = Math.max(peak, inFlight);
      await Promise.resolve();
      inFlight--;
      calls.push({ entrypoint, calldata, block });
      const week = Number(calldata[0]);
      switch (entrypoint) {
        case "get_last_token_time":
          return [hex(BigInt(ledger.lastTokenTime))];
        case "get_time_cursor":
          return [hex(BigInt(ledger.timeCursor))];
        case "get_tokens_per_week":
          return u256(ledger.tokens[week] ?? 0n);
        case "get_ve_supply":
          return u256(ledger.supply[week] ?? 0n);
        default:
          throw new Error(`unexpected ${entrypoint}`);
      }
    },
  };
  const reads = (entrypoint: string) => calls.filter((c) => c.entrypoint === entrypoint);
  return { provider, calls, reads, peak: () => peak };
}

const evidence = (): Ledger => ({
  tokens: { [NOV_26]: parseEther("2186.3"), [DEC_03]: parseEther("1662.7") },
  supply: {
    [NOV_26]: parseEther("16748230.3"),
    [DEC_03]: parseEther("16673637.9"),
  },
  lastTokenTime: sec("2026-12-07T10:24:00Z"),
  timeCursor: sec("2026-12-07T00:00:00Z"),
});

describe("readPoolRewards", () => {
  let cache: PoolWeekCache;
  beforeEach(() => {
    cache = new Map();
  });

  const read = (pool: ReturnType<typeof fakePool>, over: Partial<Parameters<typeof readPoolRewards>[0]> = {}) =>
    readPoolRewards({
      provider: pool.provider,
      poolAddress: POOL,
      startSeconds: sec("2026-11-26T00:00:00Z"),
      endSeconds: sec("2026-12-07T10:30:00Z"),
      nowMs: ms("2026-12-07T10:30:00Z"),
      cache,
      sleep: () => Promise.resolve(),
      ...over,
    });

  it("reads each week's allocation and supply, and says which week is final", async () => {
    const pool = fakePool(evidence());

    const { weeks, blockNumber, asOf } = await read(pool);

    expect(blockNumber).toBe(19_128_782);
    expect(asOf).toBe(sec("2026-12-07T10:30:00Z"));
    expect(weeks).toEqual([
      {
        weekStart: NOV_26,
        weekEnd: DEC_03,
        allocationWei: parseEther("2186.3").toString(),
        allocationFinal: true,
        veSupplyWei: parseEther("16748230.3").toString(),
        apyPercent: 0.6788,
      },
      {
        weekStart: DEC_03,
        weekEnd: DEC_10,
        allocationWei: parseEther("1662.7").toString(),
        allocationFinal: false,
        veSupplyWei: parseEther("16673637.9").toString(),
        apyPercent: 0.51854,
      },
    ]);
  });

  it("makes every read at the one block it started from, one felt per call", async () => {
    const pool = fakePool({ ...evidence(), blockNumber: 19_000_001 });

    await read(pool);

    expect(pool.calls.every((c) => c.block === 19_000_001)).toBe(true);
    expect(pool.reads("get_tokens_per_week").map((c) => c.calldata)).toEqual([
      [String(NOV_26)],
      [String(DEC_03)],
    ]);
  });

  it("joins both halves of a u256", async () => {
    const big = 3n * 2n ** 128n + 5n;
    const pool = fakePool({ ...evidence(), tokens: { [DEC_03]: big } });

    const { weeks } = await read(pool, { startSeconds: DEC_03 });

    expect(weeks[0]?.allocationWei).toBe(big.toString());
  });

  it("asks for no week that starts before the period: a 3m read starting Sep 8 begins at Sep 10", async () => {
    const pool = fakePool({
      ...evidence(),
      lastTokenTime: sec("2026-12-07T10:24:00Z"),
      timeCursor: sec("2026-12-07T00:00:00Z"),
    });

    const { weeks } = await read(pool, {
      startSeconds: sec("2026-09-08T00:00:00Z"),
      nowMs: ms("2026-12-07T10:30:00Z"),
    });

    const asked = pool.reads("get_tokens_per_week").map((c) => Number(c.calldata[0]));
    expect(Math.min(...asked)).toBe(sec("2026-09-10T00:00:00Z"));
    expect(asked).not.toContain(sec("2026-09-03T00:00:00Z"));
    expect(weeks[0]?.weekStart).toBe(sec("2026-09-10T00:00:00Z"));
    expect(weeks).toHaveLength(13);
  });

  describe("supply", () => {
    it("is not read, and not cached, until the time cursor passes the week's start", async () => {
      // Just after the Thursday rollover: the cursor still sits in the old week.
      const ledger = {
        ...evidence(),
        tokens: { [DEC_10]: parseEther("40") },
        supply: { [DEC_10]: parseEther("16600000") },
        lastTokenTime: sec("2026-12-09T23:00:00Z"),
        timeCursor: sec("2026-12-09T00:00:00Z"),
      };
      const pool = fakePool(ledger);
      const args = {
        startSeconds: DEC_10,
        endSeconds: sec("2026-12-10T00:30:00Z"),
        nowMs: ms("2026-12-10T00:30:00Z"),
      };

      const lagging = await read(pool, args);

      expect(lagging.weeks[0]).toMatchObject({ weekStart: DEC_10, veSupplyWei: null, apyPercent: null });
      expect(pool.reads("get_ve_supply")).toHaveLength(0);
      expect([...cache.values()].every((entry) => entry.veSupplyWei === undefined)).toBe(true);

      ledger.timeCursor = sec("2026-12-10T00:20:00Z");
      const advanced = await read(pool, { ...args, nowMs: ms("2026-12-10T00:31:00Z") + OPEN_WEEK_TTL_MS });

      expect(advanced.weeks[0]).toMatchObject({
        veSupplyWei: parseEther("16600000").toString(),
        apyPercent: 0.01253,
      });
    });

    it("is read for a week that allocated nothing, so its APY is 0, and null when the supply is 0", async () => {
      const ledger = {
        ...evidence(),
        tokens: { [NOV_26]: 0n, [DEC_03]: parseEther("10") },
        supply: { [NOV_26]: parseEther("1000"), [DEC_03]: 0n },
      };
      const pool = fakePool(ledger);

      const { weeks } = await read(pool);

      expect(weeks[0]).toMatchObject({ allocationWei: "0", veSupplyWei: parseEther("1000").toString(), apyPercent: 0 });
      expect(weeks[1]).toMatchObject({ veSupplyWei: "0", apyPercent: null });
    });
  });

  describe("allocation", () => {
    it("stays provisional while the checkpoint lags, then becomes final", async () => {
      const ledger = { ...evidence(), lastTokenTime: sec("2026-11-28T00:00:00Z") };
      const pool = fakePool(ledger);

      const lagging = await read(pool);
      expect(lagging.weeks.map((w) => w.allocationFinal)).toEqual([false, false]);

      ledger.lastTokenTime = sec("2026-12-07T10:24:00Z");
      const caught = await read(pool, { nowMs: ms("2026-12-07T10:31:00Z") });
      expect(caught.weeks.map((w) => w.allocationFinal)).toEqual([true, false]);
    });

    it("is final when the week's end equals the last checkpoint", async () => {
      const pool = fakePool({ ...evidence(), lastTokenTime: DEC_03 });

      const { weeks } = await read(pool);

      expect(weeks[0]?.allocationFinal).toBe(true);
      expect(weeks[1]?.allocationFinal).toBe(false);
    });

    it("is re-read once a checkpoint makes the week final, even inside the 60 s", async () => {
      const ledger = { ...evidence(), lastTokenTime: sec("2026-11-28T00:00:00Z") };
      const pool = fakePool(ledger);
      await read(pool);
      pool.calls.length = 0;

      ledger.tokens[NOV_26] = parseEther("2300");
      ledger.lastTokenTime = sec("2026-12-07T10:24:00Z");
      const { weeks } = await read(pool, { nowMs: ms("2026-12-07T10:30:10Z") });

      expect(weeks[0]?.allocationWei).toBe(parseEther("2300").toString());
    });
  });

  describe("cache", () => {
    it("keeps a final week for good and re-reads an open one only after its 60 s", async () => {
      const pool = fakePool(evidence());
      const now = ms("2026-12-07T10:30:00Z");
      await read(pool, { nowMs: now });
      pool.calls.length = 0;

      await read(pool, { nowMs: now + OPEN_WEEK_TTL_MS - 1 });
      expect(pool.reads("get_tokens_per_week")).toHaveLength(0);
      expect(pool.reads("get_ve_supply")).toHaveLength(0);

      await read(pool, { nowMs: now + OPEN_WEEK_TTL_MS });
      expect(pool.reads("get_tokens_per_week").map((c) => c.calldata)).toEqual([[String(DEC_03)]]);
      expect(pool.reads("get_ve_supply")).toHaveLength(0);
    });
  });

  describe("failures", () => {
    it("retries a throttled read with backoff, up to three times", async () => {
      const pool = fakePool(evidence());
      let failures = 2;
      const flaky: PoolProvider = {
        ...pool.provider,
        callContract: (call, block) =>
          call.entrypoint === "get_ve_supply" && call.calldata[0] === String(DEC_03) && failures-- > 0
            ? Promise.reject(new Error("429 Too Many Requests"))
            : pool.provider.callContract(call, block),
      };
      const sleep = vi.fn((_ms: number) => Promise.resolve());

      const { weeks } = await read(pool, { provider: flaky, sleep });

      expect(weeks).toHaveLength(2);
      expect(sleep.mock.calls.map(([wait]) => wait)).toEqual([250, 500]);
    });

    it("fails the whole read after the fourth throttled attempt, with no partial series", async () => {
      const pool = fakePool(evidence());
      const attempts = { count: 0 };
      const down: PoolProvider = {
        ...pool.provider,
        callContract: (call, block) => {
          if (call.entrypoint === "get_tokens_per_week" && call.calldata[0] === String(DEC_03)) {
            attempts.count++;
            return Promise.reject(new Error("503 Service Unavailable"));
          }
          return pool.provider.callContract(call, block);
        },
      };

      await expect(read(pool, { provider: down })).rejects.toThrow("503");
      expect(attempts.count).toBe(4);
    });

    it("does not retry an error that is not the node's", async () => {
      const pool = fakePool(evidence());
      const attempts = { count: 0 };
      const broken: PoolProvider = {
        ...pool.provider,
        callContract: (call) => {
          if (call.entrypoint === "get_last_token_time") attempts.count++;
          return Promise.reject(new Error("Contract not found"));
        },
      };

      await expect(read(pool, { provider: broken })).rejects.toThrow("Contract not found");
      expect(attempts.count).toBe(1);
    });
  });

  it("keeps at most six reads in flight, cold, over a year of weeks", async () => {
    const pool = fakePool(evidence());

    const { weeks } = await read(pool, {
      startSeconds: sec("2025-12-11T00:00:00Z"),
    });

    expect(weeks).toHaveLength(52);
    expect(pool.peak()).toBeLessThanOrEqual(6);
  });
});
