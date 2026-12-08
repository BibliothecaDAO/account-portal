import { describe, expect, it } from "vitest";

import {
  aggregateLockActivityByWeek,
  aggregateRewardsBySource,
  aggregateRewardsByWeek,
  firstWeekStartSeconds,
  getPeriodRange,
  weekKeyUtc,
} from "../../../apps/account-portal/src/lib/velords-analytics";

describe("getPeriodRange", () => {
  it("returns the expected start date for 3m", () => {
    const now = new Date("2026-02-12T00:00:00.000Z");
    const range = getPeriodRange("3m", now);
    expect(range.start.toISOString()).toBe("2025-11-14T00:00:00.000Z");
    expect(range.end.toISOString()).toBe("2026-02-12T00:00:00.000Z");
  });
});

describe("aggregateRewardsByWeek", () => {
  it("groups rewards by week and preserves totals as bigint-safe strings", () => {
    const rows = [
      {
        sender: "0xabc",
        amount: "1000000000000000000",
        timestamp: new Date("2026-01-01T10:00:00.000Z"),
      },
      {
        sender: "0xabc",
        amount: "2500000000000000000",
        timestamp: new Date("2026-01-02T10:00:00.000Z"),
      },
      {
        sender: "0xdef",
        amount: "4000000000000000000",
        timestamp: new Date("2026-01-14T23:59:59.000Z"),
      },
    ];

    const weekly = aggregateRewardsByWeek(
      rows,
      new Date("2026-01-01T00:00:00.000Z"),
      new Date("2026-01-20T00:00:00.000Z"),
    );

    const firstWeek = weekly.find((row) => row.week === "2026-01-01");
    const secondWeek = weekly.find((row) => row.week === "2026-01-08");

    expect(firstWeek?.totalWei).toBe("3500000000000000000");
    expect(secondWeek?.totalWei).toBe("4000000000000000000");
  });
});

describe("aggregateRewardsBySource", () => {
  it("returns sorted source totals with share percentages", () => {
    const rows = [
      {
        sender: "0xabc",
        amount: "5000000000000000000",
        timestamp: new Date("2026-01-01T00:00:00.000Z"),
      },
      {
        sender: "0xabc",
        amount: "1000000000000000000",
        timestamp: new Date("2026-01-02T00:00:00.000Z"),
      },
      {
        sender: "0xdef",
        amount: "4000000000000000000",
        timestamp: new Date("2026-01-03T00:00:00.000Z"),
      },
    ];

    const breakdown = aggregateRewardsBySource(rows);

    expect(breakdown[0]?.sender).toBe("0xabc");
    expect(breakdown[0]?.totalWei).toBe("6000000000000000000");
    expect(breakdown[0]?.sharePercent).toBe("60.00");
    expect(breakdown[1]?.sharePercent).toBe("40.00");
  });
});

describe("aggregateLockActivityByWeek", () => {
  it("returns weekly lock update counts and unique owners", () => {
    const rows = [
      { owner: "0xa", timestamp: new Date("2026-01-01T00:00:00.000Z") },
      { owner: "0xa", timestamp: new Date("2026-01-02T00:00:00.000Z") },
      { owner: "0xb", timestamp: new Date("2026-01-07T00:00:00.000Z") },
      { owner: "0xb", timestamp: new Date("2026-01-13T00:00:00.000Z") },
    ];

    const weekly = aggregateLockActivityByWeek(
      rows,
      new Date("2026-01-01T00:00:00.000Z"),
      new Date("2026-01-20T00:00:00.000Z"),
    );

    const firstWeek = weekly.find((row) => row.week === "2026-01-01");
    const secondWeek = weekly.find((row) => row.week === "2026-01-08");

    expect(firstWeek?.updates).toBe(3);
    expect(firstWeek?.uniqueWallets).toBe(2);
    expect(secondWeek?.updates).toBe(1);
    expect(secondWeek?.uniqueWallets).toBe(1);
  });
});

describe("week keys", () => {
  it("give a lock event and a reward on the same Thursday-to-Thursday week one key", () => {
    const reward = new Date("2026-11-27T05:00:00.000Z");
    const lock = new Date("2026-12-02T20:00:00.000Z");

    expect(weekKeyUtc(reward)).toBe("2026-11-26");
    expect(weekKeyUtc(lock)).toBe("2026-11-26");
  });

  it("put Wednesday 23:59:59 UTC in the previous week and Thursday 00:00:00 in the next", () => {
    expect(weekKeyUtc(new Date("2026-12-02T23:59:59.000Z"))).toBe("2026-11-26");
    expect(weekKeyUtc(new Date("2026-12-03T00:00:00.000Z"))).toBe("2026-12-03");
  });

  it("make the same buckets for rewards and locks, week for week", () => {
    const start = new Date("2026-09-08T00:00:00.000Z");
    const end = new Date("2026-12-07T10:30:00.000Z");

    const rewards = aggregateRewardsByWeek([], start, end).map((w) => w.week);
    const locks = aggregateLockActivityByWeek([], start, end).map((w) => w.week);

    expect(rewards).toEqual(locks);
    expect(rewards[0]).toBe("2026-09-10");
    expect(rewards.at(-1)).toBe("2026-12-03");
    expect(rewards).toHaveLength(13);
  });
});

describe("firstWeekStartSeconds", () => {
  it("is the first Thursday on or after the period's start, so no earlier week is counted", () => {
    expect(
      new Date(firstWeekStartSeconds(new Date("2026-09-08T00:00:00.000Z")) * 1000).toISOString(),
    ).toBe("2026-09-10T00:00:00.000Z");
    expect(
      new Date(firstWeekStartSeconds(new Date("2026-09-10T00:00:00.000Z")) * 1000).toISOString(),
    ).toBe("2026-09-10T00:00:00.000Z");
  });

  it("drops a row that falls before that first week", () => {
    const weekly = aggregateRewardsByWeek(
      [
        {
          sender: "0xabc",
          amount: "1000000000000000000",
          timestamp: new Date("2026-09-09T12:00:00.000Z"),
        },
      ],
      new Date("2026-09-08T00:00:00.000Z"),
      new Date("2026-09-30T00:00:00.000Z"),
    );

    expect(weekly.map((row) => [row.week, row.totalWei])).toEqual([
      ["2026-09-10", "0"],
      ["2026-09-17", "0"],
      ["2026-09-24", "0"],
    ]);
  });

  it("keeps a row from the first week and drops one from the week before it, with the totals", () => {
    const weekly = aggregateRewardsByWeek(
      [
        { sender: "0xabc", amount: "5000000000000000000", timestamp: new Date("2026-09-09T12:00:00.000Z") },
        { sender: "0xabc", amount: "1000000000000000000", timestamp: new Date("2026-09-10T00:00:00.000Z") },
      ],
      new Date("2026-09-08T00:00:00.000Z"),
      new Date("2026-09-30T00:00:00.000Z"),
    );

    expect(weekly.map((row) => [row.week, row.totalWei])).toEqual([
      ["2026-09-10", "1000000000000000000"],
      ["2026-09-17", "0"],
      ["2026-09-24", "0"],
    ]);
  });
});

describe("a period that starts at noon on a Thursday", () => {
  // 3m before Dec 2 at noon: the first day is Thursday Sep 3, and that Thursday's week is the first.
  const start = new Date("2026-09-03T12:00:00.000Z");
  const end = new Date("2026-12-02T12:00:00.000Z");

  it("starts at that Thursday, from its midnight", () => {
    expect(new Date(firstWeekStartSeconds(start) * 1000).toISOString()).toBe(
      "2026-09-03T00:00:00.000Z",
    );
    expect(new Date(firstWeekStartSeconds(new Date("2026-09-03T23:59:59.000Z")) * 1000).toISOString()).toBe(
      "2026-09-03T00:00:00.000Z",
    );
    expect(new Date(firstWeekStartSeconds(new Date("2026-09-04T00:00:00.000Z")) * 1000).toISOString()).toBe(
      "2026-09-10T00:00:00.000Z",
    );
  });

  it("gives the burn series Sep 3 as its first week, and counts a row from that morning", () => {
    const weekly = aggregateRewardsByWeek(
      [{ sender: "0xabc", amount: "57825300000000000000000", timestamp: new Date("2026-09-03T06:00:00.000Z") }],
      start,
      end,
    );

    expect(weekly).toHaveLength(13);
    expect(weekly[0]).toMatchObject({ week: "2026-09-03", totalWei: "57825300000000000000000", txCount: 1 });
    expect(weekly.at(-1)?.week).toBe("2026-11-26");
  });

  it("gives the lock series the same first week and counts a lock from that morning", () => {
    const weekly = aggregateLockActivityByWeek(
      [{ owner: "0xa", timestamp: new Date("2026-09-03T06:00:00.000Z") }],
      start,
      end,
    );

    expect(weekly).toHaveLength(13);
    expect(weekly[0]).toEqual({ week: "2026-09-03", updates: 1, uniqueWallets: 1 });
    expect(weekly.map((w) => w.week)).toEqual(
      aggregateRewardsByWeek([], start, end).map((w) => w.week),
    );
  });
});
