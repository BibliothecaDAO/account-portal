import { parseEther } from "viem";

import { POOL_WEEK_SECONDS, weeklyApyPercent } from "./velords-pool";
import type { PoolRewards, PoolWeek } from "./velords-pool";

/** Unix seconds of an ISO instant. */
export const sec = (iso: string) => Date.parse(iso) / 1000;

/** A pool week starting at `iso` (a Thursday). `supply` is in LORDS, or null when not recorded. */
export function poolWeek(
  iso: string,
  lords: string,
  supply: string | null,
  final = true,
): PoolWeek {
  const weekStart = sec(iso);
  const allocation = parseEther(lords);
  const veSupply = supply === null ? null : parseEther(supply);
  return {
    weekStart,
    weekEnd: weekStart + POOL_WEEK_SECONDS,
    allocationWei: allocation.toString(),
    allocationFinal: final,
    veSupplyWei: veSupply === null ? null : veSupply.toString(),
    apyPercent: weeklyApyPercent(allocation, veSupply),
  };
}

/** The pool's own ledger for the 3m window on 2026-12-07 (onchain-tokens-per-week.txt), rounded to 0.1. */
export const evidenceWeeks: PoolWeek[] = [
  poolWeek("2026-09-10T00:00:00Z", "0", "17684866.9"),
  poolWeek("2026-09-17T00:00:00Z", "0", "17575223"),
  poolWeek("2026-09-24T00:00:00Z", "0", "17489244.5"),
  poolWeek("2026-10-01T00:00:00Z", "12042.3", "17379488.2"),
  poolWeek("2026-10-08T00:00:00Z", "8188.6", "17258785.4"),
  poolWeek("2026-10-15T00:00:00Z", "0", "17342425.4"),
  poolWeek("2026-10-22T00:00:00Z", "0", "17254385.2"),
  poolWeek("2026-10-29T00:00:00Z", "0", "17146193.9"),
  poolWeek("2026-11-05T00:00:00Z", "650", "17038631.7"),
  poolWeek("2026-11-12T00:00:00Z", "524.8", "16932154.5"),
  poolWeek("2026-11-19T00:00:00Z", "0", "16855788.9"),
  poolWeek("2026-11-26T00:00:00Z", "2186.3", "16748230.3"),
  poolWeek("2026-12-03T00:00:00Z", "1662.7", "16673637.9", false),
];

/** The moment the evidence weeks were read: the week of Dec 3 is the current one. */
export const evidenceAsOf = sec("2026-12-07T10:30:00Z");

export const evidenceRewards: PoolRewards = {
  weeks: evidenceWeeks,
  blockNumber: 19_128_782,
  asOf: evidenceAsOf,
};

/** A rollover fixture: both Dec 3 and Dec 10 can still grow while the checkpoint lags. */
export const rolloverRewards: PoolRewards = {
  weeks: [
    ...evidenceWeeks.slice(0, 12),
    poolWeek("2026-12-03T00:00:00Z", "1662.7", "16673637.9", false),
    poolWeek("2026-12-10T00:00:00Z", "40", "16600000", false),
  ],
  blockNumber: 19_140_000,
  asOf: sec("2026-12-10T00:30:00Z"),
};
