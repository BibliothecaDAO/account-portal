import { formatUnits } from "viem";

import { WEEK_SECONDS, weekKeyOf, weekStartSeconds } from "./velords-analytics";

export { WEEK_SECONDS as POOL_WEEK_SECONDS };

/** One pool week as the reward pool's own ledger reports it. Amounts are wei strings so the week survives JSON. */
export interface PoolWeek {
  /** Thursday 00:00 UTC, in Unix seconds. */
  weekStart: number;
  weekEnd: number;
  /** LORDS the pool allocates to holders for the week. */
  allocationWei: string;
  /** `weekEnd <= get_last_token_time()`: the pool has booked every LORDS it will allocate to this week. */
  allocationFinal: boolean;
  /** The pool's total ve supply for the week; `null` until the pool's time cursor has passed the week's start. */
  veSupplyWei: string | null;
}

/** What the reader returns: its weeks, and the moment they describe. */
export interface PoolRewards {
  weeks: PoolWeek[];
  /** The accepted block every pool read was made at. */
  blockNumber: number;
  /** Unix seconds the reader took as now. */
  asOf: number;
}

export function poolWeekStart(timestampSeconds: number): number {
  return weekStartSeconds(timestampSeconds);
}

export function poolWeekKey(weekStartSeconds_: number): string {
  return weekKeyOf(weekStartSeconds_);
}

/** Every pool week that starts on or after `startSeconds` and on or before `endSeconds`, oldest first. */
export function poolWeekStarts(
  startSeconds: number,
  endSeconds: number,
): number[] {
  const weeks: number[] = [];
  for (
    let week = Math.ceil(startSeconds / WEEK_SECONDS) * WEEK_SECONDS;
    week <= endSeconds;
    week += WEEK_SECONDS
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

/* -------------------------------------------------------------------------- */
/*                                    Dates                                   */
/* -------------------------------------------------------------------------- */

const shortDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

/** The one date format for the chart, the tiles and Trends: "Nov 26", in UTC. */
export function formatShortDate(timestampSeconds: number): string {
  return shortDate.format(new Date(timestampSeconds * 1000));
}

/** "Nov 26 – Dec 3". The summary text passes " to ". */
export function formatWeekRange(
  startSeconds: number,
  endSeconds: number,
  separator = " – ",
): string {
  return `${formatShortDate(startSeconds)}${separator}${formatShortDate(endSeconds)}`;
}

export const weekRange = (week: PoolWeek) =>
  formatWeekRange(week.weekStart, week.weekEnd);

/* -------------------------------------------------------------------------- */
/*                                    Tiles                                   */
/* -------------------------------------------------------------------------- */

const finalWeeks = (weeks: PoolWeek[]) => weeks.filter((w) => w.allocationFinal);

/** The latest week whose allocation can no longer grow. */
export function latestFinalWeek(weeks: PoolWeek[]): PoolWeek | undefined {
  return finalWeeks(weeks).at(-1);
}

/** The four latest final weeks by date, zero weeks included. `undefined` with fewer than four. */
export function fourFinalWeeks(weeks: PoolWeek[]): PoolWeek[] | undefined {
  const last4 = finalWeeks(weeks).slice(-4);
  return last4.length === 4 ? last4 : undefined;
}

export function fourFinalWeeksRange(
  weeks: PoolWeek[],
  separator?: string,
): string | undefined {
  const window = fourFinalWeeks(weeks);
  const first = window?.[0];
  const last = window?.at(-1);
  return first && last
    ? formatWeekRange(first.weekStart, last.weekEnd, separator)
    : undefined;
}

export function fourFinalWeeksWei(weeks: PoolWeek[]): bigint | undefined {
  return fourFinalWeeks(weeks)?.reduce(
    (sum, w) => sum + BigInt(w.allocationWei),
    0n,
  );
}

const windowRange = (window: PoolWeek[]) =>
  formatWeekRange(window[0]?.weekStart ?? 0, window.at(-1)?.weekEnd ?? 0);

export type TrailingApy =
  | { status: "value"; percent: number }
  /** No APY, and nothing to say about why (fewer than four final weeks). */
  | { status: "unknown" }
  /** A week of the window has no supply recorded yet. */
  | { status: "supply-not-recorded"; range: string }
  /** A week paid into a supply of 0, so nobody can claim it. */
  | { status: "no-supply"; range: string };

/**
 * The PRD's trailing APY over the four latest final weeks: their average allocation times 52,
 * over their average ve supply. The four-week average cancels out of both sides.
 */
export function trailingApy(weeks: PoolWeek[]): TrailingApy {
  const window = fourFinalWeeks(weeks);
  if (!window) return { status: "unknown" };

  const notRecorded = window.find((w) => w.veSupplyWei === null);
  if (notRecorded) {
    return { status: "supply-not-recorded", range: weekRange(notRecorded) };
  }

  const supplies = window.map((w) => BigInt(w.veSupplyWei ?? "0"));
  const paidIntoNothing = window.find(
    (w, i) => BigInt(w.allocationWei) > 0n && supplies[i] === 0n,
  );
  if (paidIntoNothing) {
    return { status: "no-supply", range: weekRange(paidIntoNothing) };
  }

  const supply = supplies.reduce((sum, v) => sum + v, 0n);
  if (supply <= 0n) {
    return { status: "no-supply", range: windowRange(window) };
  }

  const allocation = window.reduce((sum, w) => sum + BigInt(w.allocationWei), 0n);
  return { status: "value", percent: percentOf(allocation * 52n, supply) };
}

/** Under a "—" that is there because the period holds fewer than four final weeks. */
export const NEEDS_FOUR_WEEKS = "Needs 4 final weeks.";

/** The line under the APY tile when it has no figure for a reason a holder can act on. */
export function trailingApyHint(
  weeks: PoolWeek[],
  apy: TrailingApy,
): string | undefined {
  if (apy.status === "no-supply") {
    return `No veLords supply in ${apy.range}, so no APY.`;
  }
  if (apy.status === "supply-not-recorded") {
    return `Supply not recorded yet for ${apy.range}.`;
  }
  if (apy.status === "unknown") return NEEDS_FOUR_WEEKS;
  const range = fourFinalWeeksRange(weeks);
  return apy.status === "value" && range ? `Same 4 weeks, ${range}` : undefined;
}

/** The three reward tiles share one format: a figure to a tenth of a LORD, as the chart's tooltips give it. */
const oneDecimal = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const twoDecimals = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

/** The figures under the pool's three tiles. A missing part reads "—" on the page. */
export interface PoolTiles {
  finalWeek?: { lords: string; hint: string };
  fourWeeks?: { lords: string; hint: string };
  /** Under the Last 4 Weeks "—" when fewer than four weeks are final. */
  fourWeeksHint?: string;
  /** The allocation booked so far for the week that holds the read's moment. It can still grow. */
  currentWeek?: { lords: string; hint: string };
  apy?: { percent: string };
  /** The line under the APY tile: its weeks, or why it has no figure. */
  apyHint?: string;
}

/** The week that contains `asOfSeconds`. Its end is past the last checkpoint, so it is never final. */
export function currentWeek(
  weeks: PoolWeek[],
  asOfSeconds: number,
): PoolWeek | undefined {
  return weeks.find((w) => w.weekStart <= asOfSeconds && asOfSeconds < w.weekEnd);
}

export function poolTiles(weeks: PoolWeek[], asOfSeconds: number): PoolTiles {
  const current = currentWeek(weeks, asOfSeconds);
  const final = latestFinalWeek(weeks);
  const fourWei = fourFinalWeeksWei(weeks);
  const fourRange = fourFinalWeeksRange(weeks);
  const apy = trailingApy(weeks);
  return {
    finalWeek: final
      ? {
          lords: oneDecimal.format(Number(formatUnits(BigInt(final.allocationWei), 18))),
          hint: weekRange(final),
        }
      : undefined,
    fourWeeks:
      fourWei !== undefined && fourRange
        ? {
            lords: oneDecimal.format(Number(formatUnits(fourWei, 18))),
            hint: fourRange,
          }
        : undefined,
    fourWeeksHint: fourWei === undefined ? NEEDS_FOUR_WEEKS : undefined,
    currentWeek: current
      ? {
          lords: oneDecimal.format(Number(formatUnits(BigInt(current.allocationWei), 18))),
          hint: `${weekRange(current)} · still growing`,
        }
      : undefined,
    apy: apy.status === "value" ? { percent: twoDecimals.format(apy.percent) } : undefined,
    apyHint: trailingApyHint(weeks, apy),
  };
}

/* -------------------------------------------------------------------------- */
/*                                Personal row                                */
/* -------------------------------------------------------------------------- */

const CENT_OF_LORDS = 10n ** 16n;

const lordsFormatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export interface PersonalRewards {
  /** `~0.13 LORDS`, `<0.01 LORDS`, `0 LORDS`, or `null` when there is no honest figure ("—"). */
  value: string | null;
  /** The final week the figure is for, as "Nov 26 – Dec 3". */
  range?: string;
  /** The week's allocation, for the tooltip. */
  allocationLords?: string;
}

/**
 * The latest final week's allocation at the wallet's share of today's ve supply, worked in bigint.
 * No wallet, a zero balance, or a supply that is missing or 0 gives no figure.
 */
export function personalRewards(
  weeks: PoolWeek[] | undefined,
  userBalanceRaw: bigint | undefined,
  totalSupplyRaw: bigint | undefined,
): PersonalRewards {
  const week = weeks ? latestFinalWeek(weeks) : undefined;
  if (!week) return { value: null };
  const base = {
    range: weekRange(week),
    allocationLords: lordsFormatter.format(
      Number(formatUnits(BigInt(week.allocationWei), 18)),
    ),
  };
  if (!userBalanceRaw || userBalanceRaw <= 0n) return { value: null, ...base };
  if (!totalSupplyRaw || totalSupplyRaw <= 0n) return { value: null, ...base };

  const allocation = BigInt(week.allocationWei);
  if (allocation === 0n) return { value: "0 LORDS", ...base };

  const estimate = (allocation * userBalanceRaw) / totalSupplyRaw;
  if (estimate < CENT_OF_LORDS) return { value: "<0.01 LORDS", ...base };
  return {
    value: `~${lordsFormatter.format(Number(formatUnits(estimate, 18)))} LORDS`,
    ...base,
  };
}

/* -------------------------------------------------------------------------- */
/*                                   Charts                                   */
/* -------------------------------------------------------------------------- */

export interface PoolChartPoint {
  weekStart: number;
  weekEnd: number;
  range: string;
  /** LORDS allocated for the week. */
  lords: number;
  allocationFinal: boolean;
  /** The week has not ended yet. */
  current: boolean;
}

export function toChartPoints(
  weeks: PoolWeek[],
  asOfSeconds: number,
): PoolChartPoint[] {
  return weeks.map((w) => ({
    weekStart: w.weekStart,
    weekEnd: w.weekEnd,
    range: weekRange(w),
    lords: Number(formatUnits(BigInt(w.allocationWei), 18)),
    allocationFinal: w.allocationFinal,
    current: w.weekEnd > asOfSeconds,
  }));
}

const compactLords = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
export const formatLords = (value: number) => compactLords.format(value);

/** The tooltip line for a week's allocation. */
export function allocationTooltip(point: PoolChartPoint): string {
  const amount = formatLords(point.lords);
  if (point.allocationFinal) {
    return point.lords === 0
      ? `${point.range} · 0 LORDS allocated`
      : `${point.range} · ${amount} LORDS`;
  }
  return point.current
    ? `${point.range} · ${amount} LORDS so far · Not final`
    : `${point.range} · ${amount} LORDS · Not final: LORDS received since the last checkpoint are not counted yet`;
}

export interface MomentumPoint extends PoolChartPoint {
  /** The mean of the four latest final weeks at or before this one; absent until four exist, and at a provisional week. */
  average: number | null;
}

export function buildMomentum(
  weeks: PoolWeek[],
  asOfSeconds: number,
): MomentumPoint[] {
  const points = toChartPoints(weeks, asOfSeconds);
  return points.map((point, index) => {
    const week = weeks[index];
    if (!week?.allocationFinal) return { ...point, average: null };
    const window = weeks
      .slice(0, index + 1)
      .filter((w) => w.allocationFinal)
      .slice(-4);
    // The mean is worked in wei, so four exact figures give an exact average.
    const sum = window.reduce((acc, w) => acc + BigInt(w.allocationWei), 0n);
    return {
      ...point,
      average: window.length === 4 ? Number(formatUnits(sum / 4n, 18)) : null,
    };
  });
}

/**
 * Splits a weekly series into the solid part (final weeks) and the open part: the last final point,
 * then every week that can still grow, so each open week hangs off a dashed segment.
 */
export function splitSolidOpen(
  weeks: { allocationFinal: boolean }[],
  valueAt: (index: number) => number | null,
): { solid: number | null; open: number | null }[] {
  const lastFinal = weeks.map((w) => w.allocationFinal).lastIndexOf(true);
  const anchored = lastFinal >= 0 && lastFinal < weeks.length - 1;
  return weeks.map((w, i) => {
    const value = valueAt(i);
    return {
      solid: w.allocationFinal ? value : null,
      open: !w.allocationFinal || (anchored && i === lastFinal) ? value : null,
    };
  });
}

/** The tooltip line for a point of the cumulative curve. */
export function cumulativeTooltip(point: { range: string; total: number }): string {
  return `${point.range} · ${formatLords(point.total)} LORDS in total`;
}

export interface CumulativePoint {
  weekStart: number;
  range: string;
  /** Running total of LORDS allocated, through this week. */
  total: number;
  allocationFinal: boolean;
  solid: number | null;
  open: number | null;
}

/** The running total of LORDS allocated. Every week that can still grow is marked, not only the last. */
export function buildCumulative(weeks: PoolWeek[]): CumulativePoint[] {
  // The running total is kept in wei, so each point is the exact sum converted once for display.
  let running = 0n;
  const points = weeks.map((w) => {
    running += BigInt(w.allocationWei);
    return {
      weekStart: w.weekStart,
      range: weekRange(w),
      total: Number(formatUnits(running, 18)),
      allocationFinal: w.allocationFinal,
    };
  });
  const split = splitSolidOpen(points, (i) => points[i]?.total ?? null);
  return points.map((p, i) => ({
    ...p,
    solid: split[i]?.solid ?? null,
    open: split[i]?.open ?? null,
  }));
}

/**
 * "Allocated Sep 10 – Dec 10 (3m): 23,592 LORDS + 1,662.7 LORDS still growing". The dates are the
 * first and last week the reader returned, so the text and the curve agree.
 */
export function periodAllocationText(
  weeks: PoolWeek[],
  period: string,
): string | undefined {
  const first = weeks[0];
  const last = weeks.at(-1);
  if (!first || !last) return undefined;
  let final = 0n;
  let growing = 0n;
  for (const w of weeks) {
    if (w.allocationFinal) final += BigInt(w.allocationWei);
    else growing += BigInt(w.allocationWei);
  }
  const lords = (wei: bigint) => formatLords(Number(formatUnits(wei, 18)));
  const open = weeks.some((w) => !w.allocationFinal);
  return `Allocated ${formatWeekRange(first.weekStart, last.weekEnd)} (${period}): ${lords(final)} LORDS${
    open ? ` + ${lords(growing)} LORDS still growing` : ""
  }`;
}
