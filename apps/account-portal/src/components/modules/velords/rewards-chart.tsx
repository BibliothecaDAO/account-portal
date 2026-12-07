import type { ChartConfig } from "@/components/ui/chart";
import { useId, useMemo, useState } from "react";
import { ChartContainer, ChartTooltip } from "@/components/ui/chart";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { SectionCard } from "@/components/ui/section-card";
import type { PoolRewards } from "@/lib/velords-pool";
import { splitSolidOpen, toChartPoints } from "@/lib/velords-pool";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
} from "recharts";

import {
  barLegend,
  HATCH_NOTE,
  HatchDefs,
  PoolLegend,
  PoolTooltip,
  weekCells,
  weekTick,
  WEEKS_NOTE,
} from "./pool-chart";
import { POOL_ERROR_COPY } from "./trends-copy";

const compactFormatter = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

function compactNumber(value: number) {
  return Number.isFinite(value) ? compactFormatter.format(value) : "0";
}

const chartConfig = {
  lords: { label: "LORDS allocated", color: "var(--chart-1)" },
  apy: { label: "APY %", color: "var(--chart-4)" },
} satisfies ChartConfig;

type Period = "3m" | "6m" | "1y";

/** What the reward pool allocates to holders each week, with the APY that implies. Props in, no fetching. */
export function VeLordsRewardsChart({
  rewards,
  selectedPeriod,
  onTimePeriodChange,
  isLoading = false,
  isError = false,
}: {
  rewards?: PoolRewards;
  selectedPeriod?: Period;
  onTimePeriodChange?: (period: Period) => void;
  isLoading?: boolean;
  isError?: boolean;
}) {
  const hatchId = `hatch-${useId().replace(/:/g, "")}`;
  const [localSelectedPeriod, setLocalSelectedPeriod] = useState<Period>("3m");
  const currentSelectedPeriod = selectedPeriod ?? localSelectedPeriod;

  const handlePeriodChange = (value: string) => {
    const period = value as Period;
    setLocalSelectedPeriod(period);
    onTimePeriodChange?.(period);
  };

  const points = useMemo(
    () => toChartPoints(rewards?.weeks ?? [], rewards?.asOf ?? 0),
    [rewards],
  );
  const data = useMemo(() => {
    const split = splitSolidOpen(points, (i) => points[i]?.apy ?? null);
    return points.map((point, i) => ({
      ...point,
      apyFinal: split[i]?.solid ?? null,
      apyOpen: split[i]?.open ?? null,
    }));
  }, [points]);
  const anyOpen = points.some((point) => !point.allocationFinal);
  const paidAnything = points.some((point) => point.lords > 0);

  return (
    <SectionCard
      title="LORDS rewards per week"
      description={anyOpen ? `${WEEKS_NOTE} ${HATCH_NOTE}` : WEEKS_NOTE}
      contentClassName="px-2 pb-4 sm:px-4"
      action={
        <RadioGroup
          value={currentSelectedPeriod}
          onValueChange={handlePeriodChange}
          aria-label="Time period"
          className="flex gap-3"
        >
          {(["3m", "6m", "1y"] as const).map((period) => (
            <div key={period} className="flex items-center space-x-1">
              <RadioGroupItem value={period} id={period} />
              <Label htmlFor={period} className="cursor-pointer py-2 pl-1 text-sm">
                {period}
              </Label>
            </div>
          ))}
        </RadioGroup>
      }
    >
      {isError ? (
        <p role="alert" className="text-destructive p-6 text-sm">
          {POOL_ERROR_COPY}
        </p>
      ) : isLoading ? (
        <p className="text-muted-foreground p-6 text-sm">Loading chart data...</p>
      ) : !paidAnything ? (
        <p className="text-muted-foreground p-6 text-sm">
          The reward pool allocated no $LORDS in this period.
        </p>
      ) : (
        <>
          <ChartContainer
            config={chartConfig}
            className="!aspect-auto h-80 w-full sm:h-96"
          >
            <ComposedChart
              data={data}
              margin={{ top: 8, right: 0, left: 0, bottom: 0 }}
            >
              <HatchDefs id={hatchId} />
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                dataKey="weekStart"
                tickLine={false}
                minTickGap={32}
                tickFormatter={weekTick}
              />
              <YAxis
                yAxisId="amount"
                width={44}
                tickLine={false}
                tickFormatter={compactNumber}
              />
              <YAxis
                yAxisId="apy"
                orientation="right"
                width={40}
                tickLine={false}
                tickFormatter={(value: number) => `${compactNumber(value)}%`}
              />
              <ChartTooltip content={<PoolTooltip />} />
              <Bar dataKey="lords" yAxisId="amount" radius={[4, 4, 0, 0]}>
                {weekCells(points, hatchId)}
              </Bar>
              <Line
                dataKey="apyFinal"
                yAxisId="apy"
                type="monotone"
                stroke="var(--color-apy)"
                strokeWidth={2}
                connectNulls={false}
                activeDot={{ r: 6 }}
                isAnimationActive={false}
              />
              <Line
                dataKey="apyOpen"
                yAxisId="apy"
                type="monotone"
                stroke="var(--color-apy)"
                strokeWidth={2}
                strokeDasharray="4 3"
                connectNulls={false}
                isAnimationActive={false}
                dot={(dot: {
                  cx?: number;
                  cy?: number;
                  index?: number;
                }) => {
                  const point = dot.index === undefined ? undefined : points[dot.index];
                  return point && !point.allocationFinal ? (
                    <circle
                      key={dot.index}
                      cx={dot.cx}
                      cy={dot.cy}
                      r={4}
                      fill="var(--card)"
                      stroke="var(--color-apy)"
                      strokeWidth={2}
                    />
                  ) : (
                    <g key={dot.index} />
                  );
                }}
              />
            </ComposedChart>
          </ChartContainer>
          <PoolLegend entries={barLegend([{ label: "APY %", kind: "line" }])} />
        </>
      )}
    </SectionCard>
  );
}
