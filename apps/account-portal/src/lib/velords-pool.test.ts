import { describe, expect, it } from "vitest";
import { parseEther } from "viem";

import {
  allocationTooltip,
  buildCumulative,
  buildMomentum,
  cumulativeTooltip,
  currentWeek,
  formatShortDate,
  formatWeekRange,
  fourFinalWeeks,
  fourFinalWeeksRange,
  fourFinalWeeksWei,
  latestFinalWeek,
  periodAllocationText,
  personalRewards,
  poolTiles,
  splitSolidOpen,
  toChartPoints,
  trailingApy,
  trailingApyHint,
} from "./velords-pool";
import { evidenceAsOf, evidenceWeeks, poolWeek, sec } from "./velords-pool.fixtures";

const WEEK = 604_800;
const wei = (lords: string) => parseEther(lords);
const week = poolWeek;
const evidence = evidenceWeeks;

const asOf = evidenceAsOf;

describe("dates", () => {
  it("read as 'Nov 26' in UTC, whatever the machine's zone", () => {
    expect(formatShortDate(sec("2026-11-26T00:00:00Z"))).toBe("Nov 26");
    expect(formatShortDate(sec("2026-12-02T23:59:59Z"))).toBe("Dec 2");
    expect(formatWeekRange(sec("2026-11-26T00:00:00Z"), sec("2026-12-03T00:00:00Z"))).toBe(
      "Nov 26 – Dec 3",
    );
  });
});

describe("tiles on the evidence weeks", () => {
  it("take the latest final week, not the one still growing", () => {
    expect(latestFinalWeek(evidence)?.allocationWei).toBe(wei("2186.3").toString());
    expect(poolTiles(evidence, asOf).finalWeek).toEqual({ lords: "2,186.3", hint: "Nov 26 – Dec 3" });
    expect(poolTiles(evidence, asOf).fourWeeks).toEqual({ lords: "3,361.1", hint: "Nov 5 – Dec 3" });
  });

  it("sum the four latest final weeks by date, the empty one included", () => {
    expect(fourFinalWeeksWei(evidence)).toBe(wei("3361.1"));
    expect(fourFinalWeeksRange(evidence)).toBe("Nov 5 – Dec 3");
    expect(fourFinalWeeksRange(evidence, " to ")).toBe("Nov 5 to Dec 3");
  });

  it("give trailing APY 0.26%, not the 0.88% that skipping the empty week would", () => {
    expect(trailingApy(evidence)).toEqual({ status: "value", percent: 0.25864 });

    const skippingEmpty = evidence.filter((w) => w.allocationWei !== "0");
    const skipped = trailingApy(skippingEmpty);
    expect(skipped.status === "value" && skipped.percent.toFixed(2)).toBe("0.88");
  });

  it("show the allocation booked so far for the week that holds now, with its dates and that it can still grow", () => {
    expect(poolTiles(evidence, asOf).currentWeek).toEqual({
      lords: "1,662.7",
      hint: "Dec 3 – Dec 10 · still growing",
    });
    expect(currentWeek(evidence, asOf)?.allocationFinal).toBe(false);
  });

  it("take the week by the read's moment: Thursday 00:00 starts the next week, and the second before ends the last", () => {
    expect(currentWeek(evidence, sec("2026-12-03T00:00:00Z"))?.weekStart).toBe(sec("2026-12-03T00:00:00Z"));
    expect(currentWeek(evidence, sec("2026-12-02T23:59:59Z"))?.weekStart).toBe(sec("2026-11-26T00:00:00Z"));
  });

  it("have no current week when the read's weeks end before now", () => {
    expect(currentWeek(evidence, sec("2026-12-10T00:00:00Z"))).toBeUndefined();
    expect(poolTiles(evidence, sec("2026-12-10T00:00:00Z")).currentWeek).toBeUndefined();
    expect(poolTiles([], asOf).currentWeek).toBeUndefined();
  });

  it("name the weeks under the APY", () => {
    expect(trailingApyHint(evidence, trailingApy(evidence))).toBe("Same 4 weeks, Nov 5 – Dec 3");
  });
});

describe("fewer than four final weeks", () => {
  const short = evidence.slice(-3); // two final weeks and the one still growing

  it("gives no four-week window, sum, range or APY", () => {
    expect(fourFinalWeeks(short)).toBeUndefined();
    expect(fourFinalWeeksWei(short)).toBeUndefined();
    expect(fourFinalWeeksRange(short, " to ")).toBeUndefined();
    expect(trailingApy(short)).toEqual({ status: "unknown" });
    expect(trailingApyHint(short, trailingApy(short))).toBe("Needs 4 final weeks.");
    expect(poolTiles(short, asOf).fourWeeksHint).toBe("Needs 4 final weeks.");
  });

  it("gives no 'needs' hint once four weeks are final", () => {
    expect(poolTiles(evidence, asOf).fourWeeksHint).toBeUndefined();
    expect(poolTiles(evidence, asOf).apyHint).toBe("Same 4 weeks, Nov 5 – Dec 3");
  });
});

describe("trailing APY edge cases", () => {
  const four = (allocations: string[], supplies: (string | null)[]) =>
    allocations.map((lords, i) =>
      week(new Date((sec("2026-11-05T00:00:00Z") + i * WEEK) * 1000).toISOString(), lords, supplies[i] ?? null),
    );

  it("is unknown, not 1,733.33%, when a week paid into a supply of 0", () => {
    const weeks = four(["100", "0", "0", "0"], ["0", "100", "100", "100"]);
    const apy = trailingApy(weeks);

    expect(apy).toEqual({ status: "no-supply", range: "Nov 5 – Nov 12" });
    expect(trailingApyHint(weeks, apy)).toBe("No veLords supply in Nov 5 – Nov 12, so no APY.");
  });

  it("is unknown, with its own words, when a week's supply is not recorded yet", () => {
    const weeks = four(["10", "10", "10", "10"], ["100", "100", null, "100"]);
    const apy = trailingApy(weeks);

    expect(apy).toEqual({ status: "supply-not-recorded", range: "Nov 19 – Nov 26" });
    expect(trailingApyHint(weeks, apy)).toBe("Supply not recorded yet for Nov 19 – Nov 26.");
  });

  it("is 0% for four empty weeks with a positive supply", () => {
    const weeks = four(["0", "0", "0", "0"], ["100", "100", "100", "100"]);

    expect(trailingApy(weeks)).toEqual({ status: "value", percent: 0 });
  });

  it("is unknown for four ready weeks whose supply is all 0", () => {
    const weeks = four(["0", "0", "0", "0"], ["0", "0", "0", "0"]);
    const apy = trailingApy(weeks);

    expect(apy).toEqual({ status: "no-supply", range: "Nov 5 – Dec 3" });
    expect(trailingApyHint(weeks, apy)).toBe("No veLords supply in Nov 5 – Dec 3, so no APY.");
  });

  it("is unknown when the supply is all 0 and the allocation is not", () => {
    const weeks = four(["5", "5", "5", "5"], ["0", "0", "0", "0"]);

    expect(trailingApy(weeks).status).toBe("no-supply");
  });
});

describe("personalRewards", () => {
  const supply = wei("16673638");

  it("gives ~0.13 LORDS for 1,000 veLords against the latest final week", () => {
    expect(personalRewards(evidence, wei("1000"), supply)).toEqual({
      value: "~0.13 LORDS",
      range: "Nov 26 – Dec 3",
      allocationLords: "2,186.30",
    });
  });

  it("says <0.01 LORDS for a tiny balance, never ~0", () => {
    expect(personalRewards(evidence, wei("0.001"), supply).value).toBe("<0.01 LORDS");
  });

  it("says 0 LORDS when the week allocated nothing and the wallet holds veLords", () => {
    const empty = [week("2026-11-19T00:00:00Z", "0", "16855788.9")];
    expect(personalRewards(empty, wei("1000"), supply).value).toBe("0 LORDS");
  });

  it("gives no figure with no wallet, a zero balance, or a total supply that is missing or 0", () => {
    expect(personalRewards(evidence, undefined, supply).value).toBeNull();
    expect(personalRewards(evidence, 0n, supply).value).toBeNull();
    expect(personalRewards(evidence, wei("1000"), 0n).value).toBeNull();
    expect(personalRewards(evidence, wei("1000"), undefined).value).toBeNull();
  });

  it("gives no figure while the pool is unread or has no final week", () => {
    expect(personalRewards(undefined, wei("1000"), supply).value).toBeNull();
    expect(personalRewards([week("2026-12-03T00:00:00Z", "5", "1", false)], wei("1"), supply).value).toBeNull();
  });
});

describe("allocationTooltip", () => {
  const points = toChartPoints(evidence, asOf);
  const at = (iso: string) => {
    const found = points.find((p) => p.weekStart === sec(iso));
    if (!found) throw new Error(`no point for ${iso}`);
    return found;
  };

  it("words a final week, a zero week, the current week and a past week left open", () => {
    expect(allocationTooltip(at("2026-11-26T00:00:00Z"))).toBe("Nov 26 – Dec 3 · 2,186.3 LORDS");
    expect(allocationTooltip(at("2026-11-19T00:00:00Z"))).toBe("Nov 19 – Nov 26 · 0 LORDS allocated");
    expect(allocationTooltip(at("2026-12-03T00:00:00Z"))).toBe(
      "Dec 3 – Dec 10 · 1,662.7 LORDS so far · Not final",
    );

    const lagging = toChartPoints([week("2026-11-26T00:00:00Z", "2186.3", "16748230.3", false)], asOf);
    expect(lagging).toHaveLength(1);
    expect(allocationTooltip(lagging[0] ?? at("2026-11-26T00:00:00Z"))).toBe(
      "Nov 26 – Dec 3 · 2,186.3 LORDS · Not final: LORDS received since the last checkpoint are not counted yet",
    );
  });
});

describe("buildMomentum", () => {
  const points = buildMomentum(evidence, asOf);

  it("draws no average until four final weeks exist, then the mean of those four", () => {
    expect(points.slice(0, 3).map((p) => p.average)).toEqual([null, null, null]);
    expect(points[3]?.average).toBe(3010.575);
    expect(points[3]?.range).toBe("Oct 1 – Oct 8");
  });

  it("averages the four latest final weeks at a later point", () => {
    expect(points[11]?.average).toBe(840.275);
  });

  it("draws no average at a week that can still grow, and marks it", () => {
    expect(points[12]).toMatchObject({ allocationFinal: false, average: null, lords: 1662.7 });
  });
});

describe("buildCumulative", () => {
  it("ends at the final total plus what is still growing", () => {
    const points = buildCumulative(evidence);

    expect(points.at(-1)?.total).toBeCloseTo(25254.7, 6);
    expect(points.at(-2)?.total).toBeCloseTo(23592, 6);
  });

  it("hangs every open week off a dashed segment, not only the last", () => {
    const weeks = [
      week("2026-11-12T00:00:00Z", "100", "10"),
      week("2026-11-19T00:00:00Z", "50", "10"),
      week("2026-11-26T00:00:00Z", "10", "10", false),
      week("2026-12-03T00:00:00Z", "5", "10", false),
    ];
    const points = buildCumulative(weeks);

    expect(points.map((p) => p.total)).toEqual([100, 150, 160, 165]);
    expect(points.map((p) => p.solid)).toEqual([100, 150, null, null]);
    expect(points.map((p) => p.open)).toEqual([null, 150, 160, 165]);
    expect(points.filter((p) => !p.allocationFinal).map((p) => p.range)).toEqual([
      "Nov 26 – Dec 3",
      "Dec 3 – Dec 10",
    ]);
  });

  it("has no dashed part when every week is final", () => {
    const points = buildCumulative([week("2026-11-12T00:00:00Z", "100", "10")]);

    expect(points.map((p) => p.open)).toEqual([null]);
  });
});

describe("the cumulative total and the period caption agree", () => {
  const weeks = [
    week("2026-11-12T00:00:00Z", "1.20", "10"),
    week("2026-11-19T00:00:00Z", "0.15", "10"),
  ];

  it("read 1.4 in the curve's tooltip and in the caption, for 1.20 and 0.15 LORDS", () => {
    const curve = buildCumulative(weeks);
    const point = curve.at(-1);
    if (!point) throw new Error("no point");

    expect(point.total).toBe(1.35);
    expect(
      cumulativeTooltip(point),
    ).toBe("Nov 19 – Nov 26 · 1.4 LORDS in total");
    expect(periodAllocationText(weeks, "3m")).toBe("Allocated Nov 12 – Nov 26 (3m): 1.4 LORDS");
  });

  it("keeps every running total exact: ten weeks of 0.1 LORDS end at 1", () => {
    const tenths = Array.from({ length: 10 }, (_, i) =>
      week(new Date((sec("2026-09-10T00:00:00Z") + i * WEEK) * 1000).toISOString(), "0.1", "10"),
    );

    expect(buildCumulative(tenths).map((p) => p.total)).toEqual([
      0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1,
    ]);
  });
});

describe("splitSolidOpen", () => {
  it("keeps a missing value missing on both parts", () => {
    const split = splitSolidOpen(
      [{ allocationFinal: true }, { allocationFinal: true }, { allocationFinal: false }],
      (i) => [1, null, 3][i] ?? null,
    );

    expect(split).toEqual([
      { solid: 1, open: null },
      { solid: null, open: null },
      { solid: null, open: 3 },
    ]);
  });
});

describe("periodAllocationText", () => {
  it("names the weeks it counts, and what is still growing", () => {
    expect(periodAllocationText(evidence, "3m")).toBe(
      "Allocated Sep 10 – Dec 10 (3m): 23,592 LORDS + 1,662.7 LORDS still growing",
    );
  });

  it("drops the growing part when every week is final, and says nothing for no weeks", () => {
    expect(periodAllocationText(evidence.slice(0, 12), "3m")).toBe(
      "Allocated Sep 10 – Dec 3 (3m): 23,592 LORDS",
    );
    expect(periodAllocationText([], "3m")).toBeUndefined();
  });
});
