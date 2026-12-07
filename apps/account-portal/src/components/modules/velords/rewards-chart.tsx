import type { ChartConfig } from "@/components/ui/chart";
import { useMemo, useState } from "react";
import LordsIcon from "@/components/icons/lords.svg?react";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { SectionCard } from "@/components/ui/section-card";
import { toChartPoints } from "@/lib/velords-pool";
import type { PoolWeek } from "@/lib/velords-pool";
import { Bar, BarChart, CartesianGrid, Cell, Line, XAxis, YAxis } from "recharts";

const compactFormatter = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

function compactNumber(value: number) {
  return Number.isFinite(value) ? compactFormatter.format(value) : "0";
}

const chartConfig = {
  lords: {
    label: "LORDS paid",
    color: "var(--chart-1)",
    icon: LordsIcon,
  },
  apy: {
    label: "APY %",
    color: "var(--chart-4)",
  },
} satisfies ChartConfig;

export function VeLordsRewardsChart({
  weeks,
  selectedPeriod,
  onTimePeriodChange,
  isLoading = false,
  errorMessage,
}: {
  weeks?: PoolWeek[];
  selectedPeriod?: "3m" | "6m" | "1y";
  onTimePeriodChange?: (period: "3m" | "6m" | "1y") => void;
  isLoading?: boolean;
  errorMessage?: string;
}) {
  const [localSelectedPeriod, setLocalSelectedPeriod] = useState<
    "3m" | "6m" | "1y"
  >("3m");
  const currentSelectedPeriod = selectedPeriod ?? localSelectedPeriod;

  const handlePeriodChange = (value: string) => {
    const period = value as "3m" | "6m" | "1y";
    setLocalSelectedPeriod(period);
    onTimePeriodChange?.(period);
  };

  const points = useMemo(() => toChartPoints(weeks ?? []), [weeks]);
  const paidAnything = points.some((point) => point.lords > 0);

  return (
    <SectionCard
      title="LORDS rewards per week"
      description="What the reward pool pays veLords holders each week, and the APY that implies."
      contentClassName="px-2 pb-4 sm:px-4"
      action={
        <RadioGroup
          value={currentSelectedPeriod}
          onValueChange={handlePeriodChange}
          aria-label="Time period"
          className="flex gap-3"
        >
          <div className="flex items-center space-x-1">
            <RadioGroupItem value="3m" id="3m" />
            <Label htmlFor="3m" className="cursor-pointer py-2 pl-1 text-sm">
              3m
            </Label>
          </div>
          <div className="flex items-center space-x-1">
            <RadioGroupItem value="6m" id="6m" />
            <Label htmlFor="6m" className="cursor-pointer py-2 pl-1 text-sm">
              6m
            </Label>
          </div>
          <div className="flex items-center space-x-1">
            <RadioGroupItem value="1y" id="1y" />
            <Label htmlFor="1y" className="cursor-pointer py-2 pl-1 text-sm">
              1y
            </Label>
          </div>
        </RadioGroup>
      }
    >
      <ChartContainer
        config={chartConfig}
        className="!aspect-auto h-80 w-full sm:h-96"
      >
        {errorMessage ? (
          <div className="text-destructive p-6 text-sm">{errorMessage}</div>
        ) : isLoading ? (
          <div className="text-muted-foreground p-6 text-sm">
            Loading chart data...
          </div>
        ) : !paidAnything ? (
          <div className="text-muted-foreground p-6 text-sm">
            The reward pool paid no $LORDS in this period.
          </div>
        ) : (
          <BarChart
            data={points}
            margin={{ top: 8, right: 0, left: 0, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              dataKey="week"
              tickLine={false}
              minTickGap={32}
              tickFormatter={(value: string) => value.slice(5)}
            />
            <YAxis
              yAxisId="amount"
              width={44}
              tickLine={false}
              tickFormatter={(value: number) => compactNumber(value)}
            />
            <YAxis
              yAxisId="apy"
              orientation="right"
              dataKey="apy"
              width={40}
              tickLine={false}
              tickFormatter={(value: number) => `${compactNumber(value)}%`}
            />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  labelFormatter={(_, payload) => {
                    const point = payload[0]?.payload as
                      | { week: string; inProgress: boolean }
                      | undefined;
                    return (
                      <>
                        Week of {point?.week}
                        {point?.inProgress ? (
                          <span className="text-muted-foreground block max-w-52 font-normal">
                            In progress. The pool books $LORDS when someone claims, burns, or checkpoints.
                          </span>
                        ) : null}
                      </>
                    );
                  }}
                />
              }
            />
            <ChartLegend
              content={
                <ChartLegendContent className="flex-wrap gap-x-4 gap-y-1" />
              }
            />

            <Bar
              dataKey="lords"
              yAxisId="amount"
              fill="var(--color-lords)"
              radius={[4, 4, 0, 0]}
            >
              {points.map((point) => (
                <Cell
                  key={point.week}
                  fillOpacity={point.inProgress ? 0.45 : 1}
                  stroke="var(--color-lords)"
                  strokeDasharray={point.inProgress ? "4 3" : undefined}
                />
              ))}
            </Bar>

            <Line
              dataKey="apy"
              type="monotone"
              yAxisId="apy"
              stroke="var(--color-apy)"
              fill="var(--color-apy)"
              activeDot={{ r: 8 }}
            />
          </BarChart>
        )}
      </ChartContainer>
    </SectionCard>
  );
}
