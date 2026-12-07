import type { ReactNode } from "react";
import { useId } from "react";
import type { PoolChartPoint } from "@/lib/velords-pool";
import {
  allocationTooltip,
  formatShortDate,
} from "@/lib/velords-pool";
import { Cell } from "recharts";

/** Weeks run Thursday to Thursday, UTC. Said once, wherever a week is drawn. */
export const WEEKS_NOTE = "Weeks run Thursday to Thursday, UTC.";
export const HATCH_NOTE = "Hatched weeks can still grow.";

export const weekTick = (weekStart: number) => formatShortDate(weekStart);

/**
 * The hatch for weeks that can still grow: the bar's colour at 40% opacity, crossed by full-colour
 * diagonal lines. Lives inside the chart's `<svg>`; `id` must differ between charts on one page.
 */
export function HatchDefs({ id }: { id: string }) {
  return (
    <defs>
      <pattern
        id={id}
        width="7"
        height="7"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(45)"
      >
        <rect width="7" height="7" fill="var(--color-lords)" fillOpacity={0.4} />
        <rect width="2.5" height="7" fill="var(--color-lords)" />
      </pattern>
    </defs>
  );
}

/** One `Cell` per week: solid when final, hatched with a dashed outline when it can still grow. */
export function weekCells(
  points: { weekStart: number; allocationFinal: boolean }[],
  hatchId: string,
): ReactNode[] {
  return points.map((point) => (
    <Cell
      key={point.weekStart}
      fill={point.allocationFinal ? "var(--color-lords)" : `url(#${hatchId})`}
      stroke="var(--color-lords)"
      strokeWidth={point.allocationFinal ? 0 : 1.5}
      strokeDasharray={point.allocationFinal ? undefined : "4 3"}
    />
  ));
}

function Swatch({ kind }: { kind: LegendKind }) {
  const hatchId = `legend-hatch-${useId().replace(/:/g, "")}`;
  if (kind === "line" || kind === "line-dashed") {
    return (
      <svg width="16" height="8" aria-hidden="true">
        <line
          x1="0"
          y1="4"
          x2="16"
          y2="4"
          stroke="var(--chart-4)"
          strokeWidth="2"
          strokeDasharray={kind === "line-dashed" ? "4 3" : undefined}
        />
      </svg>
    );
  }
  return (
    <svg width="12" height="12" aria-hidden="true">
      <defs>
        <pattern
          id={hatchId}
          width="5"
          height="5"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="5" height="5" fill="var(--chart-1)" fillOpacity={0.4} />
          <rect width="2" height="5" fill="var(--chart-1)" />
        </pattern>
      </defs>
      <rect
        x="0.75"
        y="0.75"
        width="10.5"
        height="10.5"
        rx="2"
        fill={kind === "solid" ? "var(--chart-1)" : `url(#${hatchId})`}
        stroke="var(--chart-1)"
        strokeWidth={kind === "solid" ? 0 : 1.5}
        strokeDasharray={kind === "solid" ? undefined : "3 2"}
      />
    </svg>
  );
}

export type LegendKind = "solid" | "hatch" | "line" | "line-dashed";

/** The bar legend: always names `Still growing`, so a hatched bar is never unexplained. */
export const barLegend = (
  extra: { label: string; kind: LegendKind }[] = [],
  allocated = "LORDS allocated",
): { label: string; kind: LegendKind }[] => [
  { label: allocated, kind: "solid" },
  { label: "Still growing", kind: "hatch" },
  ...extra,
];

/** The legend under every pool chart. */
export function PoolLegend({
  entries,
}: {
  entries: { label: string; kind: LegendKind }[];
}) {
  return (
    <ul
      aria-label="Chart legend"
      className="text-muted-foreground mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs"
    >
      {entries.map((entry) => (
        <li key={entry.label} className="flex items-center gap-1.5">
          <Swatch kind={entry.kind} />
          {entry.label}
        </li>
      ))}
    </ul>
  );
}

const percentFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
});

/** The hover card for a pool week: its range, allocation, whether it is final, and its APY. */
export function PoolTooltip({
  active,
  payload,
  showApy = true,
  extra,
}: {
  active?: boolean;
  payload?: { payload?: PoolChartPoint & { average?: number | null } }[];
  showApy?: boolean;
  extra?: (point: PoolChartPoint & { average?: number | null }) => ReactNode;
}) {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;
  return (
    <div className="border-border/50 bg-background grid max-w-64 gap-1 rounded-lg border px-2.5 py-1.5 text-xs shadow-xl">
      <p className="font-medium">{allocationTooltip(point)}</p>
      {showApy && point.apy !== null ? (
        <p className="text-muted-foreground">
          {percentFormatter.format(point.apy)}%{" "}
          {point.allocationFinal ? "APY" : "APY so far"}
        </p>
      ) : null}
      {extra?.(point)}
    </div>
  );
}
