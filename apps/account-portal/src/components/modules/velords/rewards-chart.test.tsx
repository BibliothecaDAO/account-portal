import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { evidenceRewards } from "@/lib/velords-pool.fixtures";

import { VeLordsRewardsChart } from "./rewards-chart";

/** Each recharts part renders as a marker naming it, so the chart's series can be counted. */
vi.mock("recharts", () => {
  const part = (name: string) => {
    const Part = (props: { children?: React.ReactNode; yAxisId?: string; orientation?: string }) => (
      <div
        data-part={name}
        data-axis={props.yAxisId}
        data-orientation={props.orientation}
      >
        {props.children}
      </div>
    );
    return Part;
  };
  return {
    ResponsiveContainer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    Tooltip: part("Tooltip"),
    Legend: part("Legend"),
    BarChart: part("BarChart"),
    ComposedChart: part("ComposedChart"),
    Bar: part("Bar"),
    Line: part("Line"),
    Cell: part("Cell"),
    XAxis: part("XAxis"),
    YAxis: part("YAxis"),
    CartesianGrid: part("CartesianGrid"),
  };
});

const parts = (html: string, name: string) =>
  html.split(`data-part="${name}"`).length - 1;

describe("the rewards chart", () => {
  const html = renderToStaticMarkup(
    <VeLordsRewardsChart rewards={evidenceRewards} selectedPeriod="3m" />,
  );

  it("draws one series of bars, one cell per week, and no line", () => {
    expect(parts(html, "Bar")).toBe(1);
    expect(parts(html, "Cell")).toBe(13);
    expect(parts(html, "Line")).toBe(0);
  });

  it("has a single value axis, on the left, and no APY axis", () => {
    expect(parts(html, "YAxis")).toBe(1);
    expect(html).not.toContain('data-orientation="right"');
    expect(html).not.toContain('data-axis="apy"');
  });

  it("names no APY anywhere in its card or legend", () => {
    expect(html).not.toMatch(/APY/i);
    expect(html).toContain("LORDS allocated");
    expect(html).toContain("Still growing");
  });
});
