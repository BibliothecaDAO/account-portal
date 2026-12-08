export type VelordsPeriod = "3m" | "6m" | "1y";

export interface RewardRow {
  sender: string;
  amount: string | number | bigint;
  timestamp: Date | string | number;
}

export interface LockRow {
  owner: string;
  timestamp: Date | string | number;
}

interface WeeklyBase {
  week: string;
}

export interface WeeklyRewardBucket extends WeeklyBase {
  totalWei: string;
  txCount: number;
  bySender: Record<string, string>;
}

export interface SourceBreakdownRow {
  sender: string;
  totalWei: string;
  txCount: number;
  sharePercent: string;
}

export interface WeeklyLockActivityBucket extends WeeklyBase {
  updates: number;
  uniqueWallets: number;
}

const DAY_IN_MS = 24 * 60 * 60 * 1000;

const PERIOD_TO_DAYS: Record<VelordsPeriod, number> = {
  "3m": 90,
  "6m": 180,
  "1y": 365,
};

function toDate(input: Date | string | number): Date {
  if (input instanceof Date) return input;

  if (typeof input === "number") {
    const normalized = input < 10_000_000_000 ? input * 1000 : input;
    return new Date(normalized);
  }

  const asNumber = Number(input);
  if (!Number.isNaN(asNumber)) {
    const normalized = asNumber < 10_000_000_000 ? asNumber * 1000 : asNumber;
    return new Date(normalized);
  }

  return new Date(input);
}

/** Weeks run Thursday 00:00 UTC to Thursday, as the reward pool's do (the Unix epoch began on a Thursday). */
export const WEEK_SECONDS = 604_800;

export function weekStartSeconds(timestampSeconds: number): number {
  return Math.floor(timestampSeconds / WEEK_SECONDS) * WEEK_SECONDS;
}

/** The week's Thursday as `YYYY-MM-DD`. */
export function weekKeyOf(weekStart: number): string {
  return new Date(weekStart * 1000).toISOString().slice(0, 10);
}

/** The key of the week a timestamp falls in. */
export function weekKeyUtc(date: Date): string {
  return weekKeyOf(weekStartSeconds(date.getTime() / 1000));
}

const DAY_SECONDS = 86_400;

/**
 * A week belongs to a period when it starts on or after the period's first day, meaning the date:
 * the start is taken as 00:00 UTC of its day before the first Thursday is chosen, so a period that
 * starts at noon on a Thursday still holds that Thursday's week.
 */
export function firstWeekStartSeconds(start: Date): number {
  const dayStart =
    Math.floor(start.getTime() / 1000 / DAY_SECONDS) * DAY_SECONDS;
  return Math.ceil(dayStart / WEEK_SECONDS) * WEEK_SECONDS;
}

function periodWeekKeys(start: Date, end: Date): string[] {
  const keys: string[] = [];
  const last = weekStartSeconds(end.getTime() / 1000);
  for (
    let week = firstWeekStartSeconds(start);
    week <= last;
    week += WEEK_SECONDS
  ) {
    keys.push(weekKeyOf(week));
  }
  return keys;
}

function toBigIntAmount(value: string | number | bigint): bigint {
  if (typeof value === "bigint") return value;
  if (typeof value === "number") return BigInt(Math.trunc(value));
  return BigInt(value);
}

function sumBigInt(values: Iterable<bigint>): bigint {
  let total = 0n;
  for (const value of values) total += value;
  return total;
}

function formatSharePercent(numerator: bigint, denominator: bigint): string {
  if (denominator <= 0n || numerator <= 0n) return "0.00";
  const scale = 10_000n; // two decimal places in percent space.
  const scaled = (numerator * 100n * scale) / denominator;
  const intPart = scaled / scale;
  const fracPart = (scaled % scale).toString().padStart(4, "0").slice(0, 2);
  return `${intPart}.${fracPart}`;
}

export function getPeriodRange(
  period: VelordsPeriod,
  now: Date = new Date(),
): { start: Date; end: Date } {
  const end = new Date(now);
  const start = new Date(end.getTime() - PERIOD_TO_DAYS[period] * DAY_IN_MS);
  return { start, end };
}

export function aggregateRewardsByWeek(
  rows: RewardRow[],
  start: Date,
  end: Date,
): WeeklyRewardBucket[] {
  const weekly = new Map<string, WeeklyRewardBucket>();
  for (const key of periodWeekKeys(start, end)) {
    weekly.set(key, { week: key, totalWei: "0", txCount: 0, bySender: {} });
  }

  for (const row of rows) {
    const timestamp = toDate(row.timestamp);
    // A row before the first week has no bucket, so it is dropped below.
    if (timestamp > end) continue;

    const bucket = weekly.get(weekKeyUtc(timestamp));
    if (!bucket) continue;

    const amountWei = toBigIntAmount(row.amount);
    bucket.totalWei = (BigInt(bucket.totalWei) + amountWei).toString();
    bucket.txCount += 1;

    const previous = bucket.bySender[row.sender]
      ? BigInt(bucket.bySender[row.sender] ?? "0")
      : 0n;
    bucket.bySender[row.sender] = (previous + amountWei).toString();
  }

  return Array.from(weekly.values()).sort((a, b) => a.week.localeCompare(b.week));
}

export function aggregateRewardsBySource(rows: RewardRow[]): SourceBreakdownRow[] {
  const bySource = new Map<
    string,
    {
      totalWei: bigint;
      txCount: number;
    }
  >();

  for (const row of rows) {
    const current = bySource.get(row.sender) ?? { totalWei: 0n, txCount: 0 };
    current.totalWei += toBigIntAmount(row.amount);
    current.txCount += 1;
    bySource.set(row.sender, current);
  }

  const grandTotal = sumBigInt(
    Array.from(bySource.values()).map((entry) => entry.totalWei),
  );

  return Array.from(bySource.entries())
    .map(([sender, entry]) => ({
      sender,
      totalWei: entry.totalWei.toString(),
      txCount: entry.txCount,
      sharePercent: formatSharePercent(entry.totalWei, grandTotal),
    }))
    .sort((a, b) => {
      const bAmount = BigInt(b.totalWei);
      const aAmount = BigInt(a.totalWei);
      if (bAmount === aAmount) return 0;
      return bAmount > aAmount ? 1 : -1;
    });
}

export function aggregateLockActivityByWeek(
  rows: LockRow[],
  start: Date,
  end: Date,
): WeeklyLockActivityBucket[] {
  const weekly = new Map<string, { updates: number; owners: Set<string> }>();
  for (const key of periodWeekKeys(start, end)) {
    weekly.set(key, { updates: 0, owners: new Set<string>() });
  }

  for (const row of rows) {
    const timestamp = toDate(row.timestamp);
    // A row before the first week has no bucket, so it is dropped below.
    if (timestamp > end) continue;
    const bucket = weekly.get(weekKeyUtc(timestamp));
    if (!bucket) continue;
    bucket.updates += 1;
    bucket.owners.add(row.owner.toLowerCase());
  }

  return Array.from(weekly.entries())
    .map(([week, value]) => ({
      week,
      updates: value.updates,
      uniqueWallets: value.owners.size,
    }))
    .sort((a, b) => a.week.localeCompare(b.week));
}
