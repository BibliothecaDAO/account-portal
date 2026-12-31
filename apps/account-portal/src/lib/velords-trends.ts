import { formatUnits } from "viem";

export interface WeeklyRewardsPoint {
  week: string;
  totalWei: string;
  bySender: Record<string, string>;
}

export interface WeeklyLockPoint {
  week: string;
  updates: number;
  uniqueWallets: number;
}

/** A week with no burn row has no share to draw: its points are `null`, not "Other at 100%". */
export interface SourceSharePoint {
  week: string;
  other: number | null;
  [sourceKey: string]: number | string | null;
}

export interface SourceConcentrationPoint {
  week: string;
  top1Share: number | null;
  top3Share: number | null;
  activeSources: number;
}

/** A week has a burn row when the pool's burn routed any LORDS into it. */
export const hasBurnRows = (weekly: WeeklyRewardsPoint[]) =>
  weekly.some((row) => BigInt(row.totalWei) > 0n);

export interface LockParticipationPoint {
  week: string;
  updates: number;
  uniqueWallets: number;
  updatesPerWallet: number;
}

function toRewardsUnits(wei: string): number {
  return Number(formatUnits(BigInt(wei), 18));
}

function toPercent(part: number, total: number): number {
  if (total <= 0) return 0;
  return (part / total) * 100;
}

export function buildSourceShareData(
  weekly: WeeklyRewardsPoint[],
  maxSources = 5,
): { points: SourceSharePoint[]; sourceKeys: string[] } {
  const totalsBySource = new Map<string, bigint>();

  for (const row of weekly) {
    for (const [source, amount] of Object.entries(row.bySender)) {
      const previous = totalsBySource.get(source) ?? 0n;
      totalsBySource.set(source, previous + BigInt(amount));
    }
  }

  const topSources = Array.from(totalsBySource.entries())
    .sort((a, b) => {
      if (a[1] === b[1]) return 0;
      return a[1] > b[1] ? -1 : 1;
    })
    .slice(0, maxSources)
    .map(([source]) => source);

  const points: SourceSharePoint[] = weekly.map((row) => {
    if (BigInt(row.totalWei) === 0n) {
      return {
        week: row.week,
        other: null,
        ...Object.fromEntries(topSources.map((source) => [source, null])),
      };
    }
    const totalRewards = toRewardsUnits(row.totalWei);
    let trackedShare = 0;

    const point: SourceSharePoint = {
      week: row.week,
      other: 0,
    };

    for (const source of topSources) {
      const amount = row.bySender[source] ?? "0";
      const sourceShare = toPercent(toRewardsUnits(amount), totalRewards);
      point[source] = sourceShare;
      trackedShare += sourceShare;
    }

    point.other = Math.max(0, 100 - trackedShare);
    return point;
  });

  return {
    points,
    sourceKeys: [...topSources, "other"],
  };
}

export function buildSourceConcentrationData(
  weekly: WeeklyRewardsPoint[],
): SourceConcentrationPoint[] {
  return weekly.map((row) => {
    const amounts = Object.values(row.bySender)
      .map((amount) => toRewardsUnits(amount))
      .filter((value) => value > 0)
      .sort((a, b) => b - a);

    if (BigInt(row.totalWei) === 0n) {
      return {
        week: row.week,
        top1Share: null,
        top3Share: null,
        activeSources: 0,
      };
    }
    const totalRewards = toRewardsUnits(row.totalWei);
    const top1 = amounts[0] ?? 0;
    const top3 = amounts.slice(0, 3).reduce((acc, value) => acc + value, 0);

    return {
      week: row.week,
      top1Share: toPercent(top1, totalRewards),
      top3Share: toPercent(top3, totalRewards),
      activeSources: amounts.length,
    };
  });
}

export function buildLockParticipationData(
  weekly: WeeklyLockPoint[],
): LockParticipationPoint[] {
  return weekly.map((row) => ({
    ...row,
    updatesPerWallet:
      row.uniqueWallets > 0 ? row.updates / row.uniqueWallets : 0,
  }));
}
