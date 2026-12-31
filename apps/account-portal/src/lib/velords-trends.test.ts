/* eslint-disable @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access */
import { describe, expect, it } from "vitest";

import {
  buildLockParticipationData,
  buildSourceConcentrationData,
  buildSourceShareData,
  hasBurnRows,
} from "./velords-trends";

const weekRows = [
  {
    week: "2026-01-05",
    totalWei: "1000000000000000000",
    txCount: 2,
    bySender: {
      "0xa": "700000000000000000",
      "0xb": "300000000000000000",
    },
  },
  {
    week: "2026-01-12",
    totalWei: "2000000000000000000",
    txCount: 2,
    bySender: {
      "0xa": "1000000000000000000",
      "0xb": "1000000000000000000",
    },
  },
  {
    week: "2026-01-19",
    totalWei: "3000000000000000000",
    txCount: 3,
    bySender: {
      "0xa": "1500000000000000000",
      "0xb": "1500000000000000000",
    },
  },
  {
    week: "2026-01-26",
    totalWei: "4000000000000000000",
    txCount: 4,
    bySender: {
      "0xa": "2000000000000000000",
      "0xb": "2000000000000000000",
    },
  },
  {
    week: "2026-02-02",
    totalWei: "5000000000000000000",
    txCount: 5,
    bySender: {
      "0xa": "1000000000000000000",
      "0xb": "4000000000000000000",
    },
  },
] as const;

describe("buildSourceShareData", () => {
  it("keeps top sources and buckets remaining into other", () => {
    const { points, sourceKeys } = buildSourceShareData(weekRows, 1);

    expect(sourceKeys).toEqual(["0xb", "other"]);
    expect(points[0]["0xb"]).toBe(30);
    expect(points[0].other).toBe(70);
    expect(points[4]["0xb"]).toBe(80);
    expect(points[4].other).toBe(20);
  });
});

describe("buildSourceConcentrationData", () => {
  it("computes top-1, top-3 and active source count", () => {
    const points = buildSourceConcentrationData(weekRows);

    expect(points[0].top1Share).toBe(70);
    expect(points[0].top3Share).toBe(100);
    expect(points[0].activeSources).toBe(2);
    expect(points[4].top1Share).toBe(80);
  });
});

describe("buildLockParticipationData", () => {
  it("calculates weekly updates-per-wallet ratios", () => {
    const points = buildLockParticipationData([
      { week: "2026-01-05", updates: 12, uniqueWallets: 6 },
      { week: "2026-01-12", updates: 7, uniqueWallets: 0 },
    ]);

    expect(points[0].updatesPerWallet).toBe(2);
    expect(points[1].updatesPerWallet).toBe(0);
  });
});

describe("weeks with no burn row", () => {
  const withGap = [
    weekRows[0],
    { week: "2026-01-12", totalWei: "0", txCount: 0, bySender: {} },
    weekRows[1],
  ];

  it("draw no point in the share chart, rather than Other at 100%", () => {
    const { points } = buildSourceShareData(withGap, 1);

    expect(points[1]).toEqual({ week: "2026-01-12", other: null, "0xa": null });
    expect(points[0]?.other).toBe(30);
  });

  it("draw no point in the concentration chart", () => {
    const points = buildSourceConcentrationData(withGap);

    expect(points[1]).toEqual({
      week: "2026-01-12",
      top1Share: null,
      top3Share: null,
      activeSources: 0,
    });
  });
});

describe("hasBurnRows", () => {
  it("is false for a period in which the burn routed nothing", () => {
    expect(hasBurnRows([])).toBe(false);
    expect(
      hasBurnRows([{ week: "2026-01-05", totalWei: "0", bySender: {} }]),
    ).toBe(false);
    expect(hasBurnRows(weekRows)).toBe(true);
  });
});
