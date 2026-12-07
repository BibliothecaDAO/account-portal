import { formatUnits } from "viem";

/** The reward pool pays out in weeks that start on Thursday 00:00 UTC. */
export const POOL_WEEK_SECONDS = 604_800;

/** One pool week as the reward pool's own ledger reports it. */
export interface PoolWeek {
  /** The week's Thursday, as `YYYY-MM-DD`. */
  week: string;
  /** LORDS the pool distributes for the week, in wei. */
  tokensWei: string;
  /** The pool's total ve supply for the week, in wei. */
  veSupplyWei: string;
  /** The week has not ended yet, so the pool can still book more LORDS into it. */
  inProgress: boolean;
}

export function poolWeekStart(timestampSeconds: number): number {
  return Math.floor(timestampSeconds / POOL_WEEK_SECONDS) * POOL_WEEK_SECONDS;
}

export function poolWeekKey(weekStartSeconds: number): string {
  return new Date(weekStartSeconds * 1000).toISOString().slice(0, 10);
}

/** Every pool week touching `[startSeconds, endSeconds]`, oldest first. */
export function poolWeekStarts(
  startSeconds: number,
  endSeconds: number,
): number[] {
  const weeks: number[] = [];
  for (
    let week = poolWeekStart(startSeconds);
    week <= endSeconds;
    week += POOL_WEEK_SECONDS
  ) {
    weeks.push(week);
  }
  return weeks;
}

/** `numerator / denominator` as a percent, to five decimals, without float drift. */
function percentOf(numerator: bigint, denominator: bigint): number {
  if (denominator <= 0n || numerator <= 0n) return 0;
  return Number((numerator * 10_000_000n) / denominator) / 100_000;
}

/** What one week's payout is worth a year, if every week paid the same: `tokens × 52 ÷ ve supply`. */
export function weeklyApyPercent(tokensWei: bigint, veSupplyWei: bigint): number {
  return percentOf(tokensWei * 52n, veSupplyWei);
}

const completeWeeks = (weeks: PoolWeek[]) => weeks.filter((w) => !w.inProgress);

/** LORDS the pool paid for the latest complete week. */
export function lastWeekRewardsWei(weeks: PoolWeek[]): bigint | undefined {
  const last = completeWeeks(weeks).at(-1);
  return last ? BigInt(last.tokensWei) : undefined;
}

/** LORDS the pool paid over the last four complete weeks. */
export function fourWeekRewardsWei(weeks: PoolWeek[]): bigint | undefined {
  const last4 = completeWeeks(weeks).slice(-4);
  if (last4.length < 4) return undefined;
  return last4.reduce((sum, w) => sum + BigInt(w.tokensWei), 0n);
}

/**
 * The PRD's trailing APY: the last four complete weeks' average payout, times 52, over the
 * average ve supply of those weeks. The four-week average cancels out of both sides.
 */
export function trailingApyPercent(weeks: PoolWeek[]): number | undefined {
  const last4 = completeWeeks(weeks).slice(-4);
  if (last4.length < 4) return undefined;
  const rewards = last4.reduce((sum, w) => sum + BigInt(w.tokensWei), 0n);
  const supply = last4.reduce((sum, w) => sum + BigInt(w.veSupplyWei), 0n);
  if (supply <= 0n) return undefined;
  return weeklyApyPercent(rewards, supply);
}

/** The latest complete week's payout times the wallet's share of ve supply, in LORDS. */
export function estimatedWeeklyRewards(
  weeks: PoolWeek[],
  sharePercent: string | undefined,
): number | undefined {
  const last = lastWeekRewardsWei(weeks);
  if (last === undefined || sharePercent === undefined) return undefined;
  return (Number(formatUnits(last, 18)) * Number(sharePercent)) / 100;
}

export interface PoolChartPoint {
  week: string;
  /** LORDS the pool distributes for the week. */
  lords: number;
  /** APY that week's payout implies against that week's ve supply, in percent. */
  apy: number;
  inProgress: boolean;
}

export function toChartPoints(weeks: PoolWeek[]): PoolChartPoint[] {
  return weeks.map((w) => ({
    week: w.week,
    lords: Number(formatUnits(BigInt(w.tokensWei), 18)),
    apy: weeklyApyPercent(BigInt(w.tokensWei), BigInt(w.veSupplyWei)),
    inProgress: w.inProgress,
  }));
}
