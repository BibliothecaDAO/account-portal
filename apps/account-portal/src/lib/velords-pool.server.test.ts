import { beforeEach, describe, expect, it, vi } from "vitest";
import { parseEther } from "viem";

import { OPEN_WEEK_TTL_MS, readPoolWeeks } from "./velords-pool.server";
import type { PoolProvider, PoolWeekCache } from "./velords-pool.server";

const POOL = "0x91b13b83e5c34112aa066a844d4cbe6af99b3d134293829ca1730ea4869a71";
const sec = (iso: string) => Date.parse(iso) / 1000;
const ms = (iso: string) => Date.parse(iso);
const hex = (n: bigint) => `0x${n.toString(16)}`;
const u256 = (n: bigint) => [hex(n & (2n ** 128n - 1n)), hex(n >> 128n)];

const WEEK_NOV_26 = sec("2026-11-26T00:00:00Z");
const WEEK_DEC_03 = sec("2026-12-03T00:00:00Z");

/** A pool with its ledger, answering the three reads and recording each call. */
function fakePool({
  tokens,
  supply,
  lastTokenTime,
}: {
  tokens: Record<number, bigint>;
  supply: Record<number, bigint>;
  lastTokenTime: number;
}) {
  const callContract = vi.fn(
    ({ entrypoint, calldata }: Parameters<PoolProvider["callContract"]>[0]) => {
      if (entrypoint === "get_last_token_time") {
        return Promise.resolve([hex(BigInt(lastTokenTime))]);
      }
      const week = Number(calldata[0]);
      if (entrypoint === "get_tokens_per_week") return Promise.resolve(u256(tokens[week] ?? 0n));
      if (entrypoint === "get_ve_supply") return Promise.resolve(u256(supply[week] ?? 0n));
      return Promise.reject(new Error(`unexpected ${entrypoint}`));
    },
  );
  return { provider: { callContract } satisfies PoolProvider, callContract };
}

const reads = (
  callContract: ReturnType<typeof fakePool>["callContract"],
  entrypoint: string,
) =>
  callContract.mock.calls
    .map(([call]) => call)
    .filter((call) => call.entrypoint === entrypoint);

describe("readPoolWeeks", () => {
  let cache: PoolWeekCache;
  beforeEach(() => {
    cache = new Map();
  });

  const ledger = {
    tokens: {
      [WEEK_NOV_26]: parseEther("2186.3"),
      [WEEK_DEC_03]: parseEther("1662.7"),
    },
    supply: {
      [WEEK_NOV_26]: parseEther("16748230.3"),
      [WEEK_DEC_03]: parseEther("16673637.9"),
    },
    lastTokenTime: sec("2026-12-07T10:24:00Z"),
  };

  it("reads each week's payout and ve supply from the pool, one felt per call", async () => {
    const { provider, callContract } = fakePool(ledger);

    const weeks = await readPoolWeeks({
      provider,
      poolAddress: POOL,
      startSeconds: sec("2026-11-30T00:00:00Z"),
      endSeconds: sec("2026-12-07T10:30:00Z"),
      nowMs: ms("2026-12-07T10:30:00Z"),
      cache,
    });

    expect(weeks).toEqual([
      {
        week: "2026-11-26",
        tokensWei: parseEther("2186.3").toString(),
        veSupplyWei: parseEther("16748230.3").toString(),
        inProgress: false,
      },
      {
        week: "2026-12-03",
        tokensWei: parseEther("1662.7").toString(),
        veSupplyWei: parseEther("16673637.9").toString(),
        inProgress: true,
      },
    ]);
    expect(reads(callContract, "get_tokens_per_week").map((c) => c.calldata)).toEqual([
      [String(WEEK_NOV_26)],
      [String(WEEK_DEC_03)],
    ]);
    expect(callContract.mock.calls.every(([c]) => c.contractAddress === POOL)).toBe(true);
  });

  it("joins both halves of a u256", async () => {
    const big = 3n * 2n ** 128n + 5n;
    const { provider } = fakePool({
      tokens: { [WEEK_DEC_03]: big },
      supply: {},
      lastTokenTime: WEEK_DEC_03,
    });

    const [only] = await readPoolWeeks({
      provider,
      poolAddress: POOL,
      startSeconds: WEEK_DEC_03,
      endSeconds: WEEK_DEC_03 + 100,
      nowMs: ms("2026-12-07T10:30:00Z"),
      cache,
    });

    expect(only?.tokensWei).toBe(big.toString());
  });

  it("keeps a week for good once the pool's last checkpoint is past its end", async () => {
    const { provider, callContract } = fakePool(ledger);
    const args = {
      provider,
      poolAddress: POOL,
      startSeconds: sec("2026-11-30T00:00:00Z"),
      endSeconds: sec("2026-12-07T10:30:00Z"),
      cache,
    };

    await readPoolWeeks({ ...args, nowMs: ms("2026-12-07T10:30:00Z") });
    callContract.mockClear();
    await readPoolWeeks({ ...args, nowMs: ms("2026-12-07T10:30:00Z") + 2 * OPEN_WEEK_TTL_MS });

    // Nov 26's week ended on Dec 3, before the Dec 7 checkpoint: final. Dec 3's week is still open.
    expect(reads(callContract, "get_tokens_per_week").map((c) => c.calldata)).toEqual([
      [String(WEEK_DEC_03)],
    ]);
  });

  it("re-reads an open week only after its short TTL", async () => {
    const { provider, callContract } = fakePool(ledger);
    const args = {
      provider,
      poolAddress: POOL,
      startSeconds: WEEK_DEC_03,
      endSeconds: sec("2026-12-07T10:30:00Z"),
      cache,
    };
    const now = ms("2026-12-07T10:30:00Z");

    await readPoolWeeks({ ...args, nowMs: now });
    callContract.mockClear();
    await readPoolWeeks({ ...args, nowMs: now + OPEN_WEEK_TTL_MS - 1 });
    expect(callContract).not.toHaveBeenCalled();

    await readPoolWeeks({ ...args, nowMs: now + OPEN_WEEK_TTL_MS });
    expect(reads(callContract, "get_tokens_per_week")).toHaveLength(1);
  });

  it("does not trust a week that ended after the pool's last checkpoint", async () => {
    const { provider, callContract } = fakePool({
      ...ledger,
      lastTokenTime: sec("2026-11-28T00:00:00Z"),
    });
    const args = {
      provider,
      poolAddress: POOL,
      startSeconds: WEEK_NOV_26,
      endSeconds: sec("2026-12-07T10:30:00Z"),
      cache,
    };
    const now = ms("2026-12-07T10:30:00Z");

    await readPoolWeeks({ ...args, nowMs: now });
    callContract.mockClear();
    await readPoolWeeks({ ...args, nowMs: now + OPEN_WEEK_TTL_MS });

    expect(reads(callContract, "get_tokens_per_week")).toHaveLength(2);
  });

  it("lets a failed read fail the whole read, and caches nothing for it", async () => {
    const { provider } = fakePool(ledger);
    const failing: PoolProvider = {
      callContract: vi.fn((call) =>
        call.entrypoint === "get_ve_supply"
          ? Promise.reject(new Error("rate limited"))
          : provider.callContract(call),
      ),
    };

    await expect(
      readPoolWeeks({
        provider: failing,
        poolAddress: POOL,
        startSeconds: WEEK_DEC_03,
        endSeconds: WEEK_DEC_03 + 100,
        nowMs: ms("2026-12-07T10:30:00Z"),
        cache,
      }),
    ).rejects.toThrow("rate limited");
    expect(cache.size).toBe(0);
  });
});
