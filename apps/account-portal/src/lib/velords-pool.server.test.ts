import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { hash } from "starknet";
import { parseEther } from "viem";

import { firstWeekStartSeconds } from "./velords-analytics";
import { poolWeekKey } from "./velords-pool";
import {
  createPoolProvider,
  BlockLookupError,
  createRpcLimiter,
  describePoolFailure,
  MalformedPoolReply,
  PUBLIC_POOL_ERROR,
  readPoolRewards,
  readPoolRewardsPublic,
} from "./velords-pool.server";
import type { PoolProvider, PoolWeekCache } from "./velords-pool.server";

const POOL = "0x91b13b83e5c34112aa066a844d4cbe6af99b3d134293829ca1730ea4869a71";
const sec = (iso: string) => Date.parse(iso) / 1000;
const ms = (iso: string) => Date.parse(iso);
const hex = (n: bigint) => `0x${n.toString(16)}`;
const u256 = (n: bigint) => [hex(n & (2n ** 128n - 1n)), hex(n >> 128n)];
const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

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

/** A pool with a mutable ledger, answering the reads and recording each call and the calls in flight. */
function fakePool(ledger: Ledger) {
  const calls: { entrypoint: string; calldata: string[]; block?: number }[] = [];
  let inFlight = 0;
  let peak = 0;
  const enter = async () => {
    inFlight++;
    peak = Math.max(peak, inFlight);
    await tick();
    inFlight--;
  };
  const provider: PoolProvider = {
    getBlockNumber: async () => {
      await enter();
      return ledger.blockNumber ?? 19_128_782;
    },
    callContract: async ({ entrypoint, calldata }, block) => {
      await enter();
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
  return { provider, calls, reads, peak: () => peak, ledger };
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

  const read = (
    pool: { provider: PoolProvider },
    over: Partial<Parameters<typeof readPoolRewards>[0]> = {},
  ) =>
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
      },
      {
        weekStart: DEC_03,
        weekEnd: DEC_10,
        allocationWei: parseEther("1662.7").toString(),
        allocationFinal: false,
        veSupplyWei: parseEther("16673637.9").toString(),
      },
    ]);
  });

  it("makes every read at the one block it started from, one felt per call", async () => {
    const pool = fakePool({ ...evidence(), blockNumber: 19_000_001 });

    await read(pool);

    expect(pool.calls.every((c) => c.block === 19_000_001)).toBe(true);
    expect(pool.reads("get_tokens_per_week").map((c) => c.calldata).sort()).toEqual(
      [[String(NOV_26)], [String(DEC_03)]].sort(),
    );
  });

  it("joins both halves of a u256", async () => {
    const big = 3n * 2n ** 128n + 5n;
    const pool = fakePool({ ...evidence(), tokens: { [DEC_03]: big } });

    const { weeks } = await read(pool, { startSeconds: DEC_03 });

    expect(weeks[0]?.allocationWei).toBe(big.toString());
  });

  it("asks for no week that starts before the period: a 3m read starting Sep 8 begins at Sep 10", async () => {
    const pool = fakePool(evidence());

    const { weeks } = await read(pool, {
      startSeconds: firstWeekStartSeconds(new Date("2026-09-08T00:00:00Z")),
    });

    const asked = pool.reads("get_tokens_per_week").map((c) => Number(c.calldata[0]));
    expect(Math.min(...asked)).toBe(sec("2026-09-10T00:00:00Z"));
    expect(asked).not.toContain(sec("2026-09-03T00:00:00Z"));
    expect(weeks[0]?.weekStart).toBe(sec("2026-09-10T00:00:00Z"));
    expect(weeks).toHaveLength(13);
  });

  describe("a period that starts on a Thursday", () => {
    const SEP_03 = sec("2026-09-03T00:00:00Z");

    it("holds that Thursday's week even when it starts at noon: Sep 3 and its 57,825.3 LORDS", async () => {
      const pool = fakePool({
        ...evidence(),
        tokens: { [SEP_03]: parseEther("57825.3"), ...evidence().tokens },
        supply: { [SEP_03]: parseEther("17794510.9"), ...evidence().supply },
      });
      // 3m before Dec 2 at noon starts Sep 3 at noon.
      const periodStart = new Date("2026-09-03T12:00:00Z");

      const { weeks } = await read(pool, {
        startSeconds: firstWeekStartSeconds(periodStart),
        endSeconds: sec("2026-12-02T12:00:00Z"),
        nowMs: ms("2026-12-02T12:00:00Z"),
      });

      expect(weeks.map((w) => poolWeekKey(w.weekStart))).toEqual([
        "2026-09-03",
        "2026-09-10",
        "2026-09-17",
        "2026-09-24",
        "2026-10-01",
        "2026-10-08",
        "2026-10-15",
        "2026-10-22",
        "2026-10-29",
        "2026-11-05",
        "2026-11-12",
        "2026-11-19",
        "2026-11-26",
      ]);
      expect(weeks[0]?.allocationWei).toBe(parseEther("57825.3").toString());
    });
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

      expect(lagging.weeks[0]).toMatchObject({ weekStart: DEC_10, veSupplyWei: null });
      expect(pool.reads("get_ve_supply")).toHaveLength(0);
      expect([...cache.values()].every((entry) => entry.veSupplyWei === undefined)).toBe(true);

      ledger.timeCursor = sec("2026-12-10T00:20:00Z");
      const advanced = await read(pool, { ...args, nowMs: ms("2026-12-10T00:31:00Z") });

      expect(advanced.weeks[0]).toMatchObject({
        veSupplyWei: parseEther("16600000").toString(),
      });
    });

    it("is read for a week that allocated nothing, and is 0 where the pool records 0", async () => {
      const ledger = {
        ...evidence(),
        tokens: { [NOV_26]: 0n, [DEC_03]: parseEther("10") },
        supply: { [NOV_26]: parseEther("1000"), [DEC_03]: 0n },
      };
      const pool = fakePool(ledger);

      const { weeks } = await read(pool);

      expect(weeks[0]).toMatchObject({ allocationWei: "0", veSupplyWei: parseEther("1000").toString() });
      expect(weeks[1]).toMatchObject({ veSupplyWei: "0" });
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
  });

  describe("cache", () => {
    it("keeps a final allocation and a recorded supply for good, and reads everything else again", async () => {
      const pool = fakePool(evidence());
      await read(pool);
      pool.calls.length = 0;

      await read(pool, { nowMs: ms("2026-12-07T10:30:05Z") });

      // Nov 26 is final with its supply recorded: nothing to read. Dec 3 is provisional: its allocation is read at this read's block.
      expect(pool.reads("get_tokens_per_week").map((c) => c.calldata)).toEqual([[String(DEC_03)]]);
      expect(pool.reads("get_ve_supply").map((c) => c.calldata)).toEqual([]);
    });

    it("returns the same allocations from a warm read and a cold read at one block, after a checkpoint updates both a newly final week and the current week", async () => {
      // Before the checkpoint: Nov 26 is still growing (10), and so is Dec 3 (5).
      const ledger: Ledger = {
        tokens: { [NOV_26]: parseEther("10"), [DEC_03]: parseEther("5") },
        supply: { [NOV_26]: parseEther("1000"), [DEC_03]: parseEther("1000") },
        lastTokenTime: sec("2026-12-02T00:00:00Z"),
        timeCursor: sec("2026-12-07T00:00:00Z"),
        blockNumber: 100,
      };
      const warmPool = fakePool(ledger);
      await read(warmPool);

      // The checkpoint at block 101 books more into Nov 26, which turns final, and into Dec 3.
      ledger.tokens[NOV_26] = parseEther("30");
      ledger.tokens[DEC_03] = parseEther("20");
      ledger.lastTokenTime = sec("2026-12-07T10:24:00Z");
      ledger.blockNumber = 101;

      const warm = await read(warmPool, { nowMs: ms("2026-12-07T10:30:10Z") });
      const cold = await read(fakePool(ledger), { cache: new Map(), nowMs: ms("2026-12-07T10:30:10Z") });

      expect(warm.blockNumber).toBe(101);
      expect(warm.weeks.map((w) => w.allocationWei)).toEqual([
        parseEther("30").toString(),
        parseEther("20").toString(),
      ]);
      expect(warm.weeks).toEqual(cold.weeks);
    });

    it("does not use a final allocation read at a later block for a read whose block says the week is still growing", async () => {
      const ledger = evidence();
      const pool = fakePool(ledger);
      await read(pool);

      // A read at an earlier block, before the checkpoint that made Nov 26 final.
      ledger.lastTokenTime = sec("2026-11-28T00:00:00Z");
      ledger.tokens[NOV_26] = parseEther("1000");
      const earlier = await read(pool);

      expect(earlier.weeks[0]).toMatchObject({
        allocationFinal: false,
        allocationWei: parseEther("1000").toString(),
      });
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

    it("retries a 429 on the block lookup", async () => {
      const pool = fakePool(evidence());
      let failures = 1;
      const flaky: PoolProvider = {
        ...pool.provider,
        getBlockNumber: () =>
          failures-- > 0
            ? Promise.reject(new Error("HTTP 429"))
            : pool.provider.getBlockNumber(),
      };
      const sleep = vi.fn((_ms: number) => Promise.resolve());

      const { weeks, blockNumber } = await read(pool, { provider: flaky, sleep });

      expect(blockNumber).toBe(19_128_782);
      expect(weeks).toHaveLength(2);
      expect(sleep.mock.calls.map(([wait]) => wait)).toEqual([250]);
    });

    it("retries a time cursor read that is throttled", async () => {
      const pool = fakePool(evidence());
      let failures = 1;
      const flaky: PoolProvider = {
        ...pool.provider,
        callContract: (call, block) =>
          call.entrypoint === "get_time_cursor" && failures-- > 0
            ? Promise.reject(new Error("HTTP 503"))
            : pool.provider.callContract(call, block),
      };

      const { weeks } = await read(pool, { provider: flaky });

      expect(weeks).toHaveLength(2);
    });

    it("recovers from a plain-text 503 on a contract read, which a bare provider reports as a JSON parse error", async () => {
      const ledger = evidence();
      let first = true;
      const upstream = ((_url: unknown, init: { body: string }) => {
        const body = JSON.parse(init.body) as {
          id: number;
          method: string;
          params?: { request?: { entry_point_selector: string; calldata: string[] } };
        };
        if (body.method === "starknet_blockNumber") {
          return Response.json({ jsonrpc: "2.0", id: body.id, result: 500 });
        }
        if (body.method === "starknet_call" && first) {
          first = false;
          return new Response("Service Unavailable", { status: 503 });
        }
        const request = body.params?.request;
        const calldata = request?.calldata ?? [];
        const week = calldata[0] === undefined ? 0 : Number(BigInt(calldata[0]));
        const answers: Record<string, string[]> = {
          [hash.getSelectorFromName("get_last_token_time")]: [hex(BigInt(ledger.lastTokenTime))],
          [hash.getSelectorFromName("get_time_cursor")]: [hex(BigInt(ledger.timeCursor))],
          [hash.getSelectorFromName("get_tokens_per_week")]: u256(ledger.tokens[week] ?? 0n),
          [hash.getSelectorFromName("get_ve_supply")]: u256(ledger.supply[week] ?? 0n),
        };
        const result = answers[request?.entry_point_selector ?? ""] ?? [];
        return Response.json({ jsonrpc: "2.0", id: body.id, result });
      }) as unknown as typeof fetch;
      const provider = createPoolProvider("https://rpc.example.test/key", upstream);
      const sleep = vi.fn((_ms: number) => Promise.resolve());

      const { blockNumber } = await readPoolRewards({
        provider,
        poolAddress: POOL,
        startSeconds: DEC_03,
        endSeconds: DEC_03 + 100,
        nowMs: ms("2026-12-07T10:30:00Z"),
        cache,
        sleep,
      });

      expect(blockNumber).toBe(500);
      expect(sleep).toHaveBeenCalledTimes(1);
      expect(sleep).toHaveBeenCalledWith(250);
    });

    it("fails the whole read after the fourth throttled attempt, with no partial series", async () => {
      const pool = fakePool(evidence());
      const attempts = { count: 0 };
      const down: PoolProvider = {
        ...pool.provider,
        callContract: (call, block) => {
          if (call.entrypoint === "get_tokens_per_week" && call.calldata[0] === String(DEC_03)) {
            attempts.count++;
            return Promise.reject(new Error("HTTP 503"));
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

  describe("a malformed reply", () => {
    const replying = (
      pool: ReturnType<typeof fakePool>,
      entrypoint: string,
      reply: () => string[],
    ): PoolProvider => {
      let armed = true;
      return {
        ...pool.provider,
        callContract: (call, block) => {
          if (armed && call.entrypoint === entrypoint) {
            armed = false;
            return Promise.resolve(reply());
          }
          return pool.provider.callContract(call, block);
        },
      };
    };

    it("is an error for an empty allocation, is never cached, and the next valid read recovers the true value", async () => {
      const pool = fakePool(evidence());
      const bad = replying(pool, "get_tokens_per_week", () => []);

      await expect(read(pool, { provider: bad })).rejects.toThrow("Malformed reply from get_tokens_per_week");
      expect([...cache.values()].some((entry) => entry.allocationWei === 0n)).toBe(false);

      const { weeks } = await read(pool);
      expect(weeks[0]?.allocationWei).toBe(parseEther("2186.3").toString());
      expect(weeks[0]?.allocationFinal).toBe(true);
    });

    it("is an error for a u256 with one limb, and for a supply reply that is empty", async () => {
      const pool = fakePool(evidence());

      await expect(
        read(pool, { provider: replying(pool, "get_tokens_per_week", () => ["0x5"]) }),
      ).rejects.toThrow("Malformed reply");
      await expect(
        read(pool, { provider: replying(pool, "get_ve_supply", () => []) }),
      ).rejects.toThrow("Malformed reply from get_ve_supply");
    });

    it("is an error for a limb that is not a felt below 2^128", async () => {
      const pool = fakePool(evidence());
      const huge = hex(2n ** 128n);

      await expect(
        read(pool, { provider: replying(pool, "get_tokens_per_week", () => [huge, "0x0"]) }),
      ).rejects.toThrow("Malformed reply");
      await expect(
        read(pool, { provider: replying(pool, "get_tokens_per_week", () => ["not a number", "0x0"]) }),
      ).rejects.toThrow("Malformed reply");
    });

    it("is an error for a time cursor or checkpoint that is not exactly one felt", async () => {
      const pool = fakePool(evidence());

      await expect(
        read(pool, { provider: replying(pool, "get_time_cursor", () => []) }),
      ).rejects.toThrow("Malformed reply from get_time_cursor");
      await expect(
        read(pool, { provider: replying(pool, "get_last_token_time", () => ["0x1", "0x2"]) }),
      ).rejects.toThrow("Malformed reply from get_last_token_time");
      expect(cache.size).toBe(0);
    });
  });

  describe("a malformed felt", () => {
    /** Every value a node reply could carry that is not a plain felt, and why it must not decode to a number. */
    const FIELD_PRIME = 2n ** 251n + 17n * 2n ** 192n + 1n;
    const badFelts: [string, unknown][] = [
      ["an empty string (BigInt gives 0n)", ""],
      ["a blank string (BigInt gives 0n)", " "],
      ["null", null],
      ["undefined", undefined],
      ["a number", 30],
      ["a bigint", 30n],
      ["an object", { low: "0x1" }],
      ["a bare 0x", "0x"],
      ["a negative", "-1"],
      ["an exponent", "1e3"],
      ["a non-hex digit", "0x1g"],
      ["an uppercase prefix", "0X1"],
      ["a decimal point", "1.5"],
      ["a sign on hex", "+0x1"],
      ["leading space", " 0x1e"],
      ["trailing space", "0x1e "],
      ["padded decimal", " 30 "],
      ["a newline", "30\n"],
      ["65 hex digits", `0x${"1".repeat(65)}`],
      ["79 decimal digits", "1".repeat(79)],
      ["the field prime, in hex", `0x${FIELD_PRIME.toString(16)}`],
      ["the field prime, in decimal", FIELD_PRIME.toString()],
      ["above the field prime", `0x${(FIELD_PRIME + 1n).toString(16)}`],
      ["a limb of 2^128", `0x${(2n ** 128n).toString(16)}`],
    ];

    const NOV_26_KEY = `${POOL}:${NOV_26}`;
    /** A pool whose true allocation for Nov 26 is 30 LORDS, and whose first reply to `entrypoint` for that week is `reply`. */
    const poisoned = (entrypoint: string, reply: unknown[]) => {
      const pool = fakePool({
        tokens: { [NOV_26]: parseEther("30"), [DEC_03]: parseEther("20") },
        supply: { [NOV_26]: parseEther("1000"), [DEC_03]: parseEther("1000") },
        lastTokenTime: sec("2026-12-07T10:24:00Z"),
        timeCursor: sec("2026-12-07T00:00:00Z"),
      });
      let armed = true;
      const provider: PoolProvider = {
        ...pool.provider,
        callContract: (call, block) => {
          const forThisWeek = call.calldata.length === 0 || call.calldata[0] === String(NOV_26);
          if (armed && call.entrypoint === entrypoint && forThisWeek) {
            armed = false;
            return Promise.resolve(reply as string[]);
          }
          return pool.provider.callContract(call, block);
        },
      };
      return { pool, provider };
    };

    const limbs: [string, (bad: unknown) => unknown[]][] = [
      ["the low limb", (bad) => [bad, "0x0"]],
      ["the high limb", (bad) => ["0x1", bad]],
    ];

    for (const [name, bad] of badFelts) {
      for (const [limb, shape] of limbs) {
        it(`fails ${name} in ${limb} of an allocation, caches nothing, and the next valid read returns 30`, async () => {
          const { pool, provider } = poisoned("get_tokens_per_week", shape(bad));

          await expect(read(pool, { provider })).rejects.toThrow("Malformed reply from get_tokens_per_week");
          await tick();
          // Nothing was cached for the week whose reply was bad; the other week's valid values may be.
          expect(cache.get(NOV_26_KEY)?.allocationWei).toBeUndefined();
          expect([...cache.values()].some((entry) => entry.allocationWei === 0n)).toBe(false);

          const { weeks } = await read(pool);
          expect(weeks[0]?.allocationWei).toBe(parseEther("30").toString());
          expect(weeks[0]?.allocationFinal).toBe(true);
          expect(cache.get(`${POOL}:${NOV_26}`)?.allocationWei).toBe(parseEther("30"));
        });
      }

      it(`fails ${name} in a supply limb, caches nothing, and the next valid read returns the true supply`, async () => {
        const { pool, provider } = poisoned("get_ve_supply", [bad, "0x0"]);

        await expect(read(pool, { provider })).rejects.toThrow("Malformed reply from get_ve_supply");
        await tick();
        expect(cache.get(NOV_26_KEY)?.veSupplyWei).toBeUndefined();
        expect([...cache.values()].some((entry) => entry.veSupplyWei === 0n)).toBe(false);

        const { weeks } = await read(pool);
        expect(weeks[0]?.veSupplyWei).toBe(parseEther("1000").toString());
      });

      for (const entrypoint of ["get_time_cursor", "get_last_token_time"]) {
        it(`fails ${name} as the ${entrypoint} felt, caches nothing, and the next valid read returns 30`, async () => {
          const { pool, provider } = poisoned(entrypoint, [bad]);

          await expect(read(pool, { provider })).rejects.toThrow(`Malformed reply from ${entrypoint}`);
          expect(cache.size).toBe(0);

          const { weeks } = await read(pool);
          expect(weeks[0]?.allocationWei).toBe(parseEther("30").toString());
        });
      }
    }

    it("fails a reply that is not an array, or has the wrong number of felts", async () => {
      for (const [label, reply] of [["undefined", undefined], ["null", null], ["a string", "0x1"], ["an object", {}], ["a number", 7]] as const) {
        const { pool, provider } = poisoned("get_tokens_per_week", reply as unknown as unknown[]);
        await expect(read(pool, { provider, cache: new Map() }), label).rejects.toThrow("Malformed reply");
      }
      for (const [entrypoint, reply] of [
        ["get_time_cursor", ["0x1", "0x2"]],
        ["get_last_token_time", []],
        ["get_tokens_per_week", ["0x1"]],
        ["get_ve_supply", ["0x1", "0x2", "0x3"]],
      ] as const) {
        const { pool, provider } = poisoned(entrypoint, [...reply]);
        await expect(read(pool, { provider, cache: new Map() }), entrypoint).rejects.toThrow("Malformed reply");
      }
    });

    it("reads a plain felt in hex or decimal, in either case, and a real zero", async () => {
      const cases: [string, bigint][] = [
        ["0x1e", 30n],
        ["0x1E", 30n],
        ["30", 30n],
        ["0x0", 0n],
        ["0", 0n],
        [`0x${"0".repeat(62)}1e`, 30n],
        [`0x${(2n ** 128n - 1n).toString(16)}`, 2n ** 128n - 1n],
      ];
      for (const [text, value] of cases) {
        const { pool, provider } = poisoned("get_tokens_per_week", [text, "0x0"]);
        const { weeks } = await read(pool, { provider, cache: new Map() });
        expect(weeks[0]?.allocationWei, text).toBe(value.toString());
      }
    });

    it("keeps BigInt( out of everything but the one strict parser: no other call takes reply data", () => {
      const source = readFileSync(new URL("./velords-pool.server.ts", import.meta.url), "utf8");
      const code = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");

      const calls = [...code.matchAll(/\bBigInt\(/g)];
      expect(calls).toHaveLength(1);

      const parser = code.slice(code.indexOf("function parseFelt"), code.indexOf("function felts"));
      expect(parser.length).toBeGreaterThan(0);
      expect(parser).toContain("BigInt(value)");
      // The parser tests the shape before it converts, and the field prime after.
      expect(parser.indexOf("HEX_FELT.test")).toBeLessThan(parser.indexOf("BigInt(value)"));
      expect(parser.indexOf("BigInt(value)")).toBeLessThan(parser.indexOf("FIELD_PRIME"));
      // No other conversion of reply data: no Number(, parseInt or parseFloat on a reply value.
      expect(code).not.toMatch(/\b(?:parseInt|parseFloat)\(/);
      expect(code).not.toMatch(/\bNumber\((?!value\))/);
    });
  });

  describe("the block lookup", () => {
    const lookup = (reply: () => Promise<number>, pool: ReturnType<typeof fakePool>): PoolProvider => ({
      ...pool.provider,
      getBlockNumber: reply,
    });

    it("rejects a reply with no block number, and makes no contract call", async () => {
      const pool = fakePool(evidence());
      const none = lookup(() => Promise.resolve(undefined as unknown as number), pool);

      await expect(read(pool, { provider: none })).rejects.toThrow("Block lookup returned no usable block number");
      expect(pool.calls).toHaveLength(0);
    });

    it("rejects a number that is not a non-negative safe integer, and makes no contract call", async () => {
      for (const bad of [1.5, -1, Number.NaN, Number.POSITIVE_INFINITY, 2 ** 53, "7" as unknown as number, null as unknown as number]) {
        const pool = fakePool(evidence());

        await expect(read(pool, { provider: lookup(() => Promise.resolve(bad), pool) }), String(bad)).rejects.toThrow(
          "Block lookup returned no usable block number",
        );
        expect(pool.calls, String(bad)).toHaveLength(0);
      }
    });

    it("accepts block 0, and a real provider's reply with no result is rejected before any contract call", async () => {
      const zero = fakePool({ ...evidence(), blockNumber: 0 });
      await expect(read(zero)).resolves.toMatchObject({ blockNumber: 0 });

      const methods: string[] = [];
      const upstream = ((_url: unknown, init: { body: string }) => {
        const body = JSON.parse(init.body) as { id: number; method: string };
        methods.push(body.method);
        // A node that answers without a `result`: starknet.js hands back undefined.
        return Promise.resolve(Response.json({ jsonrpc: "2.0", id: body.id }));
      }) as unknown as typeof fetch;

      await expect(
        readPoolRewards({
          provider: createPoolProvider("https://rpc.example.test/key", upstream),
          poolAddress: POOL,
          startSeconds: DEC_03,
          endSeconds: DEC_03 + 100,
          nowMs: ms("2026-12-07T10:30:00Z"),
          cache,
          sleep: () => Promise.resolve(),
        }),
      ).rejects.toThrow("Block lookup returned no usable block number");
      expect(methods).toEqual(["starknet_blockNumber"]);
    });
  });

  describe("a read that finishes late", () => {
    it("cannot remove a final allocation a newer read has cached: a delayed block-100 read after a block-101 read", async () => {
      const KEY = `${POOL}:${NOV_26}`;
      // Block 101: the checkpoint has made Nov 26 final, at 30.
      const newer = fakePool({
        tokens: { [NOV_26]: parseEther("30"), [DEC_03]: parseEther("20") },
        supply: { [NOV_26]: parseEther("1000"), [DEC_03]: parseEther("1000") },
        lastTokenTime: sec("2026-12-07T10:24:00Z"),
        timeCursor: sec("2026-12-07T00:00:00Z"),
        blockNumber: 101,
      });
      // Block 100: Nov 26 is still growing, at 10, and the node answers its allocation late.
      const older = fakePool({
        tokens: { [NOV_26]: parseEther("10"), [DEC_03]: parseEther("5") },
        supply: { [NOV_26]: parseEther("1000"), [DEC_03]: parseEther("1000") },
        lastTokenTime: sec("2026-12-02T00:00:00Z"),
        timeCursor: sec("2026-12-07T00:00:00Z"),
        blockNumber: 100,
      });
      let release: () => void = () => undefined;
      const gate = new Promise<void>((resolve) => {
        release = resolve;
      });
      const delayed: PoolProvider = {
        ...older.provider,
        callContract: async (call, block) => {
          if (call.entrypoint === "get_tokens_per_week") await gate;
          return older.provider.callContract(call, block);
        },
      };
      const args = { cache, nowMs: ms("2026-12-07T10:30:00Z"), sleep: () => Promise.resolve() };

      const slow = read({ provider: delayed }, { ...args, limiter: createRpcLimiter(6) });
      await tick();
      await read(newer, { ...args, limiter: createRpcLimiter(6) });
      expect(cache.get(KEY)?.allocationWei).toBe(parseEther("30"));

      release();
      const result = await slow;

      expect(result.blockNumber).toBe(100);
      expect(result.weeks[0]).toMatchObject({ allocationFinal: false, allocationWei: parseEther("10").toString() });
      expect(cache.get(KEY)?.allocationWei).toBe(parseEther("30"));
    });
  });

  describe("a read that has failed", () => {
    it("starts few of its queued weekly calls: a cold 52-week read whose first allocation fails starts 9 of 106 calls", async () => {
      const pool = fakePool(evidence());
      let started = 0;
      const failing: PoolProvider = {
        ...pool.provider,
        callContract: (call, block) => {
          started++;
          return call.entrypoint === "get_tokens_per_week"
            ? Promise.reject(new Error("Contract not found"))
            : pool.provider.callContract(call, block);
        },
      };

      await expect(
        read(pool, { provider: failing, startSeconds: sec("2025-12-11T00:00:00Z"), limiter: createRpcLimiter(6) }),
      ).rejects.toThrow("Contract not found");

      // The queued calls would drain one by one afterward, so let them.
      await new Promise((resolve) => setTimeout(resolve, 50));

      // Two cursor reads, then the seven weekly calls that had a slot before the first allocation failed.
      expect(started).toBe(9);
      expect(started).toBeLessThan(106);
    });

    it("reports the first real failure, not an aborted queued call", async () => {
      const pool = fakePool(evidence());
      const failing: PoolProvider = {
        ...pool.provider,
        callContract: (call, block) =>
          call.entrypoint === "get_ve_supply"
            ? Promise.reject(new Error("Contract not found"))
            : pool.provider.callContract(call, block),
      };

      await expect(
        read(pool, { provider: failing, startSeconds: sec("2025-12-11T00:00:00Z"), limiter: createRpcLimiter(6) }),
      ).rejects.toThrow("Contract not found");
    });

    it("lets the next read use the slots at once", async () => {
      const pool = fakePool(evidence());
      const failing: PoolProvider = {
        ...pool.provider,
        callContract: (call, block) =>
          call.entrypoint === "get_tokens_per_week"
            ? Promise.reject(new Error("Contract not found"))
            : pool.provider.callContract(call, block),
      };
      const limiter = createRpcLimiter(6);

      await read(pool, { provider: failing, startSeconds: sec("2025-12-11T00:00:00Z"), limiter }).catch(() => undefined);
      const next = await read(pool, { cache: new Map(), limiter });

      expect(next.weeks).toHaveLength(2);
    });
  });

  describe("the six-call limit", () => {
    it("holds for one cold read of a year of weeks", async () => {
      const pool = fakePool(evidence());

      const { weeks } = await read(pool, {
        startSeconds: sec("2025-12-11T00:00:00Z"),
      });

      expect(weeks).toHaveLength(52);
      expect(pool.peak()).toBeLessThanOrEqual(6);
    });

    it("is shared by overlapping requests, block and cursor reads included", async () => {
      const pool = fakePool(evidence());
      const args = { startSeconds: sec("2025-12-11T00:00:00Z"), limiter: undefined };

      // Two holders open cold windows together, each with its own cache, as two processes' worth of work in one.
      const [a, b] = await Promise.all([
        read(pool, { ...args, cache: new Map() }),
        read(pool, { ...args, cache: new Map() }),
      ]);

      expect(a.weeks).toHaveLength(52);
      expect(b.weeks).toHaveLength(52);
      expect(pool.peak()).toBeLessThanOrEqual(6);
      expect(pool.peak()).toBe(6);
    });
  });
});

describe("createRpcLimiter", () => {
  it("runs at most its limit at once and runs the rest in order", async () => {
    const limiter = createRpcLimiter(2);
    let active = 0;
    let peak = 0;
    const order: number[] = [];
    await Promise.all(
      [0, 1, 2, 3, 4].map((n) =>
        limiter.run(async () => {
          order.push(n);
          active++;
          peak = Math.max(peak, active);
          await tick();
          active--;
        }),
      ),
    );

    expect(peak).toBe(2);
    expect(order).toEqual([0, 1, 2, 3, 4]);
  });

  it("gives its slot back when a call fails", async () => {
    const limiter = createRpcLimiter(1);

    await expect(limiter.run(() => Promise.reject(new Error("boom")))).rejects.toThrow("boom");
    await expect(limiter.run(() => Promise.resolve(7))).resolves.toBe(7);
  });

  /** Counts the tasks running at once, from inside the tasks, so a slot taken twice shows. */
  const meter = () => {
    let inFlight = 0;
    let peak = 0;
    const started: string[] = [];
    const task = <T,>(name: string, body: () => Promise<T>) => async () => {
      started.push(name);
      inFlight++;
      peak = Math.max(peak, inFlight);
      try {
        return await body();
      } finally {
        inFlight--;
      }
    };
    return { task, started, peak: () => peak, inFlight: () => inFlight };
  };
  const deferred = () => {
    let resolve: () => void = () => undefined;
    const promise = new Promise<void>((r) => {
      resolve = r;
    });
    return { promise, resolve };
  };

  it("never lets a second holder arriving during a slot handoff push calls in flight past six", async () => {
    const limiter = createRpcLimiter(6);
    const m = meter();
    const gates = Array.from({ length: 6 }, deferred);
    const running: Promise<void>[] = [];
    let first: Promise<void> | undefined;

    gates.forEach((gate, i) => {
      const task = m.task(`running ${i}`, () => gate.promise);
      running.push(
        limiter.run(() => {
          const promise = task();
          if (i === 0) first = promise;
          return promise;
        }),
      );
    });
    const queued = limiter.run(m.task("waiting", () => Promise.resolve()));
    expect(m.inFlight()).toBe(6);

    // The newcomer starts in the microtask that runs right after the first call finishes: after its
    // slot is released and before the waiter has woken to claim it.
    let newcomer: Promise<void> | undefined;
    void first?.then(() => {
      newcomer = limiter.run(m.task("newcomer", () => Promise.resolve()));
    });
    gates[0]?.resolve();
    gates.slice(1).forEach((gate) => gate.resolve());
    await Promise.all([...running, queued, newcomer]);

    expect(m.peak()).toBe(6);
    expect(m.started.slice(-2)).toEqual(["waiting", "newcomer"]);
  });

  it("runs waiters first in, first out, and a newcomer after them, never ahead", async () => {
    const limiter = createRpcLimiter(2);
    const m = meter();
    const a = deferred();
    const b = deferred();
    let first: Promise<void> | undefined;
    const all = [
      limiter.run(() => (first = m.task("A", () => a.promise)())),
      limiter.run(m.task("B", () => b.promise)),
      limiter.run(m.task("C", () => Promise.resolve())),
      limiter.run(m.task("D", () => Promise.resolve())),
    ];
    let newcomer: Promise<void> | undefined;
    void first?.then(() => {
      newcomer = limiter.run(m.task("E", () => Promise.resolve()));
    });
    a.resolve();
    b.resolve();
    await Promise.all([...all, newcomer]);

    expect(m.started).toEqual(["A", "B", "C", "D", "E"]);
    expect(m.peak()).toBe(2);
  });

  it("runs ten waiters in the order they arrived", async () => {
    const limiter = createRpcLimiter(1);
    const m = meter();
    const gate = deferred();

    const all = [
      limiter.run(m.task("0", () => gate.promise)),
      ...Array.from({ length: 10 }, (_, i) => limiter.run(m.task(String(i + 1), () => Promise.resolve()))),
    ];
    gate.resolve();
    await Promise.all(all);

    expect(m.started).toEqual(Array.from({ length: 11 }, (_, i) => String(i)));
    expect(m.peak()).toBe(1);
  });

  it("hands a slot back at once from a task that fails, or throws before it returns a promise", async () => {
    const limiter = createRpcLimiter(1);
    const m = meter();
    const gate = deferred();

    const first = limiter.run(m.task("first", () => gate.promise));
    const threw = limiter.run(() => {
      throw new Error("aborted before it started");
    });
    const rejected = limiter.run(m.task("rejected", () => Promise.reject(new Error("boom"))));
    const last = limiter.run(m.task("last", () => Promise.resolve("done")));
    gate.resolve();

    await first;
    await expect(threw).rejects.toThrow("aborted before it started");
    await expect(rejected).rejects.toThrow("boom");
    await expect(last).resolves.toBe("done");
    expect(m.started).toEqual(["first", "rejected", "last"]);
  });

  it("stays at six or fewer over many tasks of random length that fail at random, with follow-up calls started the moment a call finishes, and every task settles", async () => {
    // A seeded generator, so a failure repeats.
    let seed = 20261208;
    const random = () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const limiter = createRpcLimiter(6);
    const m = meter();
    const outcomes = new Map<number, { expected: "ok" | "fail"; promise: Promise<unknown> }>();
    let nextId = 0;

    /** Starts one task. When it finishes, it may start follow-ups in the very microtask turn that frees its slot. */
    const spawn = (depth: number, immediate = false): void => {
      const id = nextId++;
      const fails = random() < 0.25;
      const throwsFirst = random() < 0.05;
      const ms = random() < 0.5 ? 0 : Math.floor(random() * 3);
      const follow = depth < 3 ? Math.floor(random() * 3) : 0;
      const run = () =>
        limiter.run(() => {
          if (throwsFirst) throw new Error(`sync ${id}`);
          const finished = m.task(`t${id}`, async () => {
            if (ms > 0) await new Promise((r) => setTimeout(r, ms));
            else await tick();
            if (fails) throw new Error(`fail ${id}`);
            return `ok ${id}`;
          })();
          // Registered after the limiter's own wait on `finished`, so it runs right after the slot is
          // released and before the next waiter has woken: the moment a newcomer could jump in.
          queueMicrotask(() => {
            void finished.then(
              () => Array.from({ length: follow }, () => spawn(depth + 1, true)),
              () => Array.from({ length: follow }, () => spawn(depth + 1, true)),
            );
          });
          return finished;
        });
      const arrival = random() < 0.5 ? 0 : Math.floor(random() * 5);
      const promise = new Promise<unknown>((resolve, reject) => {
        // A follow-up asks for its slot at once, in the turn that freed the one before it.
        const start = () => {
          run().then(resolve, reject);
        };
        if (immediate) start();
        else setTimeout(start, arrival);
      });
      // The result is read at the end; a task that fails must not be reported as unhandled meanwhile.
      promise.catch(() => undefined);
      outcomes.set(id, { expected: fails || throwsFirst ? "fail" : "ok", promise });
    };
    for (let i = 0; i < 120; i++) spawn(0);

    // Follow-ups are added while the first ones run, so wait until the set stops growing.
    let seen = -1;
    while (seen !== outcomes.size) {
      seen = outcomes.size;
      await Promise.allSettled([...outcomes.values()].map((o) => o.promise));
    }
    const results = await Promise.all(
      [...outcomes.values()].map(async (o) => ({
        expected: o.expected,
        actual: await o.promise.then(
          () => "ok" as const,
          () => "fail" as const,
        ),
      })),
    );

    expect(results.length).toBeGreaterThan(200);
    expect(results.filter((r) => r.actual !== r.expected)).toEqual([]);
    expect(m.peak()).toBeLessThanOrEqual(6);
    expect(m.inFlight()).toBe(0);

    // No slot leaked: six calls can still run at once, and no more.
    const again = meter();
    const gate = deferred();
    const twelve = Array.from({ length: 12 }, (_, i) => limiter.run(again.task(`again ${i}`, () => gate.promise)));
    await tick();
    expect(again.inFlight()).toBe(6);
    gate.resolve();
    await Promise.all(twelve);
    expect(again.peak()).toBe(6);
  });

  it("gives a slot back while a call waits to retry, so another read is not held up by its sleep", async () => {
    const limiter = createRpcLimiter(1);
    const sleeping = deferred();
    const pool = fakePool(evidence());
    let failedOnce = false;
    const throttled: PoolProvider = {
      ...pool.provider,
      getBlockNumber: () => {
        if (!failedOnce) {
          failedOnce = true;
          return Promise.reject(new Error("HTTP 429"));
        }
        return pool.provider.getBlockNumber();
      },
    };
    const base = {
      poolAddress: POOL,
      startSeconds: DEC_03,
      endSeconds: DEC_03 + 100,
      nowMs: ms("2026-12-07T10:30:00Z"),
      limiter,
    };

    const slow = readPoolRewards({ ...base, provider: throttled, cache: new Map(), sleep: () => sleeping.promise });
    await tick();
    // The first read is asleep between attempts. A second read, on the one shared slot, still finishes.
    const other = await readPoolRewards({ ...base, provider: fakePool(evidence()).provider, cache: new Map(), sleep: () => Promise.resolve() });
    expect(other.weeks).toHaveLength(1);

    sleeping.resolve();
    expect((await slow).weeks).toHaveLength(1);
  });
});

describe("readPoolRewardsPublic", () => {
  const throwing = (message: string, name?: string): PoolProvider => {
    const failure = () => {
      const error = new Error(message);
      if (name) error.name = name;
      return Promise.reject(error);
    };
    return { getBlockNumber: failure, callContract: failure };
  };
  const args = (provider: PoolProvider) => ({
    provider,
    poolAddress: POOL,
    startSeconds: DEC_03,
    endSeconds: DEC_03 + 100,
    cache: new Map() as PoolWeekCache,
    sleep: () => Promise.resolve(),
  });

  it("gives the client one fixed error, never the upstream text or its URL", async () => {
    const upstream = "fetch to https://starknet-mainnet.g.alchemy.com/starknet/version/rpc/v0_9/SECRETKEY failed: ECONNRESET";
    const log = vi.fn();

    let error: Error | undefined;
    try {
      await readPoolRewardsPublic(args(throwing(upstream)), log);
    } catch (caught) {
      error = caught as Error;
    }

    if (!error) throw new Error("the read did not fail");
    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe(PUBLIC_POOL_ERROR);
    expect(error.message).not.toContain("alchemy");
    expect(error.message).not.toContain("SECRETKEY");
    expect(String(error.stack ?? "")).not.toContain("SECRETKEY");
  });

  it("logs a fixed category, never the upstream's words: an error carrying a credential that is not a URL leaves no trace", async () => {
    const credential = "sk_live_9f3a7c2e1b";
    const log = vi.fn();
    const poisoned = new Error(`rejected header X-Api-Key: ${credential} for https://rpc.example/${credential}`);
    poisoned.name = `Key_${credential}`;

    await readPoolRewardsPublic(args(throwing(poisoned.message, poisoned.name)), log).catch(() => undefined);

    expect(log).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledWith("Pool rewards read failed: other");
    expect(JSON.stringify(log.mock.calls)).not.toContain(credential);
    expect(JSON.stringify(log.mock.calls)).not.toContain("X-Api-Key");
  });

  it("logs the numeric status of a failed HTTP reply, and only from the text createPoolProvider writes", async () => {
    const log = vi.fn();

    await readPoolRewardsPublic(args(throwing("HTTP 503")), log).catch(() => undefined);
    expect(log).toHaveBeenLastCalledWith("Pool rewards read failed: http 503");

    // The same words with anything extra, or a bare `status` property, are the upstream's, not ours.
    expect(describePoolFailure(new Error("HTTP 503 key=sk_live_1"))).toBe("other");
    expect(describePoolFailure(Object.assign(new Error("boom"), { status: 503 }))).toBe("other");
    expect(describePoolFailure("HTTP 503")).toBe("other");
  });

  it("names a malformed reply and a bad block lookup by category", () => {
    expect(describePoolFailure(new MalformedPoolReply("get_ve_supply"))).toBe("malformed reply");
    expect(describePoolFailure(new BlockLookupError())).toBe("block lookup");
  });

  it("passes a successful read through unchanged", async () => {
    const pool = fakePool(evidence());

    const rewards = await readPoolRewardsPublic(
      { ...args(pool.provider), startSeconds: NOV_26, endSeconds: sec("2026-12-07T10:30:00Z"), nowMs: ms("2026-12-07T10:30:00Z") },
      vi.fn(),
    );

    expect(rewards.weeks).toHaveLength(2);
  });
});
