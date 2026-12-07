import type { ChartConfig } from "@/components/ui/chart";
import type { ReactNode } from "react";
import { useId, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import type { PoolRewards } from "@/lib/velords-pool";
import {
  buildCumulative,
  buildMomentum,
  formatLords,
  periodAllocationText,
} from "@/lib/velords-pool";
import { getVelordsSourceLabel } from "@/lib/velords-sources";
import {
  buildLockParticipationData,
  buildSourceConcentrationData,
  buildSourceShareData,
  hasBurnRows,
} from "@/lib/velords-trends";
import { formatNumber } from "@/utils/utils";
import {
  Area,
  AreaChart,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
} from "recharts";

import {
  barLegend,
  HatchDefs,
  PoolLegend,
  PoolTooltip,
  weekCells,
  weekTick,
  WEEKS_NOTE,
} from "./pool-chart";
import { SourceFilterNote } from "./source-filter-note";
import {
  BURN_ERROR_COPY,
  LOCK_ERROR_COPY,
  NO_BURN_COPY,
  POOL_ERROR_COPY,
  TRENDS_ERROR_COPY,
} from "./trends-copy";

interface WeeklyRewardRow {
  week: string;
  totalWei: string;
  bySender: Record<string, string>;
}

interface WeeklyLockRow {
  week: string;
  updates: number;
  uniqueWallets: number;
}

const baseChartConfig = {
  lords: { label: "LORDS allocated", color: "var(--color-chart-1)" },
  average: {
    label: "4-week average (final weeks)",
    color: "var(--color-chart-4)",
  },
  cumulative: {
    label: "Cumulative LORDS allocated",
    color: "var(--color-chart-4)",
  },
  top1Share: { label: "Top 1 Share %", color: "var(--color-chart-3)" },
  top3Share: { label: "Top 3 Share %", color: "var(--color-chart-4)" },
  activeSources: { label: "Active Sources", color: "var(--color-chart-5)" },
  updates: { label: "Lock Updates", color: "var(--color-chart-1)" },
  uniqueWallets: { label: "Unique Wallets", color: "var(--color-chart-2)" },
  updatesPerWallet: { label: "Updates/Wallet", color: "var(--color-chart-3)" },
} satisfies ChartConfig;

const compactFormatter = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

function compact(value: number) {
  return Number.isFinite(value) ? compactFormatter.format(value) : "0";
}

/** The burn and lock series are keyed by the week's Thursday as `YYYY-MM-DD`. */
const isoWeekTick = (key: string) => weekTick(Date.parse(key) / 1000);

const sourcePalette = [
  "var(--color-chart-1)",
  "var(--color-chart-2)",
  "var(--color-chart-3)",
  "var(--color-chart-4)",
  "var(--color-chart-5)",
] as const;

interface InputState {
  isLoading?: boolean;
  isError?: boolean;
}

/** One card, one input: its error or loading words stand in for the chart, under its own title. */
function TrendCard({
  title,
  state,
  errorCopy,
  empty,
  note,
  children,
}: {
  title: string;
  state: InputState;
  errorCopy: string;
  /** Words that replace the chart when there is nothing to draw. */
  empty?: string;
  note?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="px-2 sm:px-6">
        {state.isError ? (
          <p role="alert" className="text-destructive p-4 text-sm">
            {errorCopy}
          </p>
        ) : state.isLoading ? (
          <p className="text-muted-foreground p-4 text-sm">Loading...</p>
        ) : empty ? (
          <>
            {note}
            <p className="text-muted-foreground p-4 text-sm">{empty}</p>
          </>
        ) : (
          <>
            {note}
            {children}
          </>
        )}
      </CardContent>
    </Card>
  );
}

export function VelordsTrendsPanel({
  pool,
  period = "3m",
  rewardsWeekly,
  lockWeekly,
  poolStatus = {},
  burnStatus = {},
  lockStatus = {},
  sourceFilter,
  onClearSourceFilter,
}: {
  pool?: PoolRewards;
  period?: string;
  /** Burn-routed rewards by week (`velords_rewards_received`). */
  rewardsWeekly: WeeklyRewardRow[];
  lockWeekly: WeeklyLockRow[];
  poolStatus?: InputState;
  burnStatus?: InputState;
  lockStatus?: InputState;
  /** The `source` filter's label, when it is set. */
  sourceFilter?: string;
  onClearSourceFilter?: () => void;
}) {
  const hatchMomentum = `hatch-m-${useId().replace(/:/g, "")}`;

  const asOf = pool?.asOf ?? 0;
  const momentum = useMemo(
    () => buildMomentum(pool?.weeks ?? [], asOf),
    [pool, asOf],
  );
  const cumulative = useMemo(() => buildCumulative(pool?.weeks ?? []), [pool]);
  const allocationText = useMemo(
    () => periodAllocationText(pool?.weeks ?? [], period),
    [pool, period],
  );

  const sourceShareData = useMemo(() => {
    const { points, sourceKeys } = buildSourceShareData(rewardsWeekly, 5);
    const sourceSeries = sourceKeys.map((rawKey, index) => ({
      rawKey,
      key: rawKey === "other" ? "other" : `source_${index}`,
      label: rawKey === "other" ? "Other" : getVelordsSourceLabel(rawKey),
      color: sourcePalette[index % sourcePalette.length],
    }));
    const chartPoints = points.map((point) => {
      const next: Record<string, number | string | null> = { week: point.week };
      for (const series of sourceSeries) {
        const value = point[series.rawKey];
        next[series.key] = value === null || value === undefined ? null : Number(value);
      }
      return next;
    });
    return { points: chartPoints, sourceSeries };
  }, [rewardsWeekly]);

  const sourceShareConfig = useMemo(() => {
    const config: ChartConfig = {};
    for (const source of sourceShareData.sourceSeries) {
      config[source.key] = { label: source.label, color: source.color };
    }
    return config;
  }, [sourceShareData.sourceSeries]);

  const concentrationPoints = useMemo(
    () => buildSourceConcentrationData(rewardsWeekly),
    [rewardsWeekly],
  );
  const lockParticipationPoints = useMemo(
    () => buildLockParticipationData(lockWeekly),
    [lockWeekly],
  );
  const latestUpdatesPerWallet =
    lockParticipationPoints.at(-1)?.updatesPerWallet ?? 0;

  const allFailed =
    poolStatus.isError && burnStatus.isError && lockStatus.isError;
  if (allFailed) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Trends</CardTitle>
        </CardHeader>
        <CardContent>
          <p role="alert" className="text-destructive text-sm">
            {TRENDS_ERROR_COPY}
          </p>
        </CardContent>
      </Card>
    );
  }

  const noBurn = hasBurnRows(rewardsWeekly) ? undefined : NO_BURN_COPY;
  const filterNote = sourceFilter ? (
    <SourceFilterNote label={sourceFilter} onClear={onClearSourceFilter} />
  ) : undefined;
  const anyOpen = cumulative.some((point) => !point.allocationFinal);

  return (
    <div className="grid gap-6">
      <TrendCard
        title="Rewards Momentum"
        state={poolStatus}
        errorCopy={POOL_ERROR_COPY}
        empty={momentum.length === 0 ? "No pool weeks in this period." : undefined}
        note={<p className="text-muted-foreground text-sm">{WEEKS_NOTE}</p>}
      >
        <ChartContainer
          config={baseChartConfig}
          className="!aspect-auto h-72 w-full sm:h-80"
        >
          <ComposedChart data={momentum}>
            <HatchDefs id={hatchMomentum} />
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="weekStart"
              tickLine={false}
              axisLine={false}
              minTickGap={40}
              tickFormatter={weekTick}
            />
            <YAxis width={44} tickLine={false} tickFormatter={compact} />
            <ChartTooltip
              content={
                <PoolTooltip
                  showApy={false}
                  extra={(point) =>
                    point.average !== null && point.average !== undefined ? (
                      <p className="text-muted-foreground">
                        4-week average (final weeks): {formatLords(point.average)}{" "}
                        LORDS
                      </p>
                    ) : null
                  }
                />
              }
            />
            <Bar dataKey="lords" radius={[4, 4, 0, 0]}>
              {weekCells(momentum, hatchMomentum)}
            </Bar>
            <Line
              dataKey="average"
              type="monotone"
              stroke="var(--color-average)"
              strokeWidth={2.5}
              dot={false}
              connectNulls={false}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ChartContainer>
        <PoolLegend
          entries={barLegend([
            { label: "4-week average (final weeks)", kind: "line" },
          ])}
        />
      </TrendCard>

      <TrendCard
        title="Source Share Over Time (burn-routed only)"
        state={burnStatus}
        errorCopy={BURN_ERROR_COPY}
        empty={noBurn}
        note={filterNote}
      >
        <ChartContainer
          config={sourceShareConfig}
          className="!aspect-auto h-72 w-full sm:h-80"
        >
          <AreaChart data={sourceShareData.points}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="week"
              tickLine={false}
              axisLine={false}
              minTickGap={40}
              tickFormatter={isoWeekTick}
            />
            <YAxis width={36} tickLine={false} domain={[0, 100]} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <ChartLegend
              content={
                <ChartLegendContent className="flex-wrap gap-x-4 gap-y-1" />
              }
            />
            {sourceShareData.sourceSeries.map((source) => (
              <Area
                key={source.key}
                dataKey={source.key}
                stackId="sourceShare"
                type="monotone"
                fill={source.color}
                stroke={source.color}
                fillOpacity={0.7}
                strokeWidth={1.5}
                connectNulls={false}
              />
            ))}
          </AreaChart>
        </ChartContainer>
      </TrendCard>

      <TrendCard
        title="Source Concentration (burn-routed only)"
        state={burnStatus}
        errorCopy={BURN_ERROR_COPY}
        empty={noBurn}
        note={filterNote}
      >
        <ChartContainer
          config={baseChartConfig}
          className="!aspect-auto h-72 w-full sm:h-80"
        >
          <ComposedChart data={concentrationPoints}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="week"
              tickLine={false}
              axisLine={false}
              minTickGap={40}
              tickFormatter={isoWeekTick}
            />
            <YAxis
              yAxisId="share"
              width={36}
              tickLine={false}
              domain={[0, 100]}
            />
            <YAxis
              yAxisId="count"
              width={28}
              tickLine={false}
              orientation="right"
              allowDecimals={false}
            />
            <ChartTooltip content={<ChartTooltipContent />} />
            <ChartLegend
              content={
                <ChartLegendContent className="flex-wrap gap-x-4 gap-y-1" />
              }
            />
            <Line
              dataKey="top1Share"
              yAxisId="share"
              stroke="var(--color-top1Share)"
              strokeWidth={2.5}
              dot={false}
              connectNulls={false}
            />
            <Line
              dataKey="top3Share"
              yAxisId="share"
              stroke="var(--color-top3Share)"
              strokeWidth={2.5}
              dot={false}
              connectNulls={false}
            />
            <Bar
              dataKey="activeSources"
              yAxisId="count"
              fill="var(--color-activeSources)"
              opacity={0.3}
            />
          </ComposedChart>
        </ChartContainer>
      </TrendCard>

      <TrendCard
        title="Lock Participation Trend"
        state={lockStatus}
        errorCopy={LOCK_ERROR_COPY}
        note={
          <p className="text-muted-foreground mb-3 px-4 text-sm sm:px-0">
            Latest updates per active wallet:{" "}
            {formatNumber(latestUpdatesPerWallet, 2)}
          </p>
        }
      >
        <ChartContainer
          config={baseChartConfig}
          className="!aspect-auto h-72 w-full sm:h-80"
        >
          <ComposedChart data={lockParticipationPoints}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="week"
              tickLine={false}
              axisLine={false}
              minTickGap={40}
              tickFormatter={isoWeekTick}
            />
            <YAxis yAxisId="count" width={36} tickLine={false} />
            <YAxis
              yAxisId="ratio"
              width={36}
              tickLine={false}
              orientation="right"
            />
            <ChartTooltip content={<ChartTooltipContent />} />
            <ChartLegend
              content={
                <ChartLegendContent className="flex-wrap gap-x-4 gap-y-1" />
              }
            />
            <Line
              dataKey="updates"
              yAxisId="count"
              stroke="var(--color-updates)"
              strokeWidth={2.5}
              dot={false}
            />
            <Line
              dataKey="uniqueWallets"
              yAxisId="count"
              stroke="var(--color-uniqueWallets)"
              strokeWidth={2.5}
              dot={false}
            />
            <Line
              dataKey="updatesPerWallet"
              yAxisId="ratio"
              stroke="var(--color-updatesPerWallet)"
              strokeWidth={2.5}
              dot={false}
            />
          </ComposedChart>
        </ChartContainer>
      </TrendCard>

      <TrendCard
        title="Cumulative Rewards Curve"
        state={poolStatus}
        errorCopy={POOL_ERROR_COPY}
        empty={cumulative.length === 0 ? "No pool weeks in this period." : undefined}
        note={
          allocationText ? (
            <p className="text-muted-foreground mb-3 px-4 text-sm sm:px-0">
              {allocationText}
            </p>
          ) : undefined
        }
      >
        <ChartContainer
          config={baseChartConfig}
          className="!aspect-auto h-72 w-full sm:h-80"
        >
          <ComposedChart data={cumulative}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="weekStart"
              tickLine={false}
              axisLine={false}
              minTickGap={40}
              tickFormatter={weekTick}
            />
            <YAxis width={44} tickLine={false} tickFormatter={compact} />
            <ChartTooltip
              content={({ active, payload }) => {
                const point = payload?.[0]?.payload as
                  | { range: string; total: number; allocationFinal: boolean }
                  | undefined;
                if (!active || !point) return null;
                return (
                  <div className="border-border/50 bg-background grid max-w-64 gap-1 rounded-lg border px-2.5 py-1.5 text-xs shadow-xl">
                    <p className="font-medium">
                      {point.range} · {formatLords(point.total)} LORDS in total
                    </p>
                    {point.allocationFinal ? null : (
                      <p className="text-muted-foreground">
                        Not final: this week can still grow.
                      </p>
                    )}
                  </div>
                );
              }}
            />
            <Line
              dataKey="solid"
              type="linear"
              stroke="var(--color-cumulative)"
              strokeWidth={2.5}
              dot={false}
              connectNulls={false}
              isAnimationActive={false}
            />
            <Line
              dataKey="open"
              type="linear"
              stroke="var(--color-cumulative)"
              strokeWidth={2.5}
              strokeDasharray="5 4"
              connectNulls={false}
              isAnimationActive={false}
              dot={(dot: { cx?: number; cy?: number; index?: number }) => {
                const point =
                  dot.index === undefined ? undefined : cumulative[dot.index];
                return point && !point.allocationFinal ? (
                  <circle
                    key={dot.index}
                    cx={dot.cx}
                    cy={dot.cy}
                    r={4}
                    fill="var(--card)"
                    stroke="var(--color-cumulative)"
                    strokeWidth={2}
                  />
                ) : (
                  <g key={dot.index} />
                );
              }}
            />
          </ComposedChart>
        </ChartContainer>
        <PoolLegend
          entries={[
            { label: "Cumulative LORDS allocated", kind: "line" },
            ...(anyOpen
              ? [{ label: "Still growing", kind: "line-dashed" as const }]
              : []),
          ]}
        />
      </TrendCard>
    </div>
  );
}
