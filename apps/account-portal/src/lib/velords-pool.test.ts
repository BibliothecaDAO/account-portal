import { describe, expect, it } from "vitest";
import { parseEther } from "viem";

import {
  estimatedWeeklyRewards,
  fourWeekRewardsWei,
  lastWeekRewardsWei,
  poolWeekKey,
  poolWeekStart,
  poolWeekStarts,
  toChartPoints,
  trailingApyPercent,
  weeklyApyPercent,
} from "./velords-pool";
import type { PoolWeek } from "./velords-pool";

const week = (
  key: string,
  lords: string,
  supplyMillions: number,
  inProgress = false,
): PoolWeek => ({
  week: key,
  tokensWei: parseEther(lords).toString(),
  veSupplyWei: parseEther(String(supplyMillions * 1_000_000)).toString(),
  inProgress,
});

/** The pool's own figures for the weeks since 2026-11-05, with round ve supplies. */
const weeks = [
  week("2026-11-05", "650", 17),
  week("2026-11-12", "524.8", 16.9),
  week("2026-11-19", "0", 16.8),
  week("2026-11-26", "2186.3", 16.7),
  week("2026-12-03", "1662.7", 16.6, true),
];

const sec = (iso: string) => Date.parse(iso) / 1000;

describe("pool weeks", () => {
  it("start on Thursday 00:00 UTC", () => {
    const monday = sec("2026-12-07T10:00:00Z");
    expect(poolWeekKey(poolWeekStart(monday))).toBe("2026-12-03");
    expect(poolWeekStart(sec("2026-12-03T00:00:00Z"))).toBe(sec("2026-12-03T00:00:00Z"));
    expect(poolWeekKey(poolWeekStart(sec("2026-12-02T23:59:59Z")))).toBe("2026-11-26");
  });

  it("list every week a period touches, oldest first, including the current one", () => {
    const starts = poolWeekStarts(
      sec("2026-11-30T00:00:00Z"),
      sec("2026-12-07T10:00:00Z"),
    );
    expect(starts.map(poolWeekKey)).toEqual(["2026-11-26", "2026-12-03"]);
  });
});

describe("weeklyApyPercent", () => {
  it("is the week's payout times 52 over that week's ve supply", () => {
    expect(weeklyApyPercent(parseEther("1000"), parseEther("10000000"))).toBe(0.52);
  });

  it("is 0, not infinite, for an empty week or an empty supply", () => {
    expect(weeklyApyPercent(0n, parseEther("10000000"))).toBe(0);
    expect(weeklyApyPercent(parseEther("1000"), 0n)).toBe(0);
  });
});

describe("tile figures", () => {
  it("take the latest complete week as last week, not the one in progress", () => {
    expect(lastWeekRewardsWei(weeks)).toBe(parseEther("2186.3"));
  });

  it("sum the last four complete weeks, empty weeks included", () => {
    expect(fourWeekRewardsWei(weeks)).toBe(parseEther("3361.1"));
  });

  it("give trailing APY from those four weeks' payout over their ve supply", () => {
    expect(trailingApyPercent(weeks)).toBe(0.25931);
  });

  it("are unknown, not zero, with fewer than four complete weeks", () => {
    const short = weeks.slice(2);
    expect(fourWeekRewardsWei(short)).toBeUndefined();
    expect(trailingApyPercent(short)).toBeUndefined();
    expect(lastWeekRewardsWei([])).toBeUndefined();
  });

  it("estimate a holder's week as their share of the latest complete week", () => {
    const paid = [week("2026-11-26", "2000", 16.7), week("2026-12-03", "300", 16.6, true)];
    expect(estimatedWeeklyRewards(paid, "0.50")).toBe(10);
    expect(estimatedWeeklyRewards(paid, undefined)).toBeUndefined();
    expect(estimatedWeeklyRewards([], "0.50")).toBeUndefined();
  });
});

describe("toChartPoints", () => {
  it("gives each week its LORDS, its own APY and whether it is still open", () => {
    expect(toChartPoints(weeks.slice(1))).toEqual([
      { week: "2026-11-12", lords: 524.8, apy: 0.16147, inProgress: false },
      { week: "2026-11-19", lords: 0, apy: 0, inProgress: false },
      { week: "2026-11-26", lords: 2186.3, apy: 0.68076, inProgress: false },
      { week: "2026-12-03", lords: 1662.7, apy: 0.52084, inProgress: true },
    ]);
  });
});
