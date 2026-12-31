import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { parseEther } from "viem";

import { textOf } from "@/lib/markup-text.fixtures";
import { evidenceRewards, poolWeek, rolloverRewards } from "@/lib/velords-pool.fixtures";
import type { PoolRewards } from "@/lib/velords-pool";

import { Route } from "./velords.index";

interface Query {
  data?: unknown;
  isLoading?: boolean;
  isError?: boolean;
}

const mocks = vi.hoisted(() => ({
  velordsData: {} as Record<string, unknown>,
  search: {} as Record<string, unknown>,
  pool: {} as Query,
  burn: {} as Query,
  lock: {} as Query,
}));

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: object) => ({
    ...options,
    options,
    useNavigate: () => vi.fn(),
    useSearch: () => mocks.search,
  }),
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
}));
vi.mock("@tanstack/react-query", () => ({
  useQuery: (options?: { kind?: "pool" | "burn" | "lock" }) =>
    options?.kind ? mocks[options.kind] : { isLoading: false, isError: false },
  QueryClient: vi.fn(),
}));
vi.mock("@starknet-start/react", () => ({
  useAccount: () => ({}),
  useExplorer: () => ({ contract: (address: string) => address }),
}));
vi.mock("@/hooks/use-velords-data", () => ({
  useVelordsData: () => mocks.velordsData,
}));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }) }));
vi.mock("@/lib/getVeLordsAnalytics", () => ({
  getVelordsRewardsSeriesQueryOptions: () => ({ kind: "burn" }),
  getVelordsLockActivityQueryOptions: () => ({ kind: "lock" }),
}));
vi.mock("@/lib/getVeLordsPoolRewards", () => ({
  getVelordsPoolRewardsQueryOptions: () => ({ kind: "pool" }),
}));
/**
 * Buttons record their click handlers by label, so a test can press "Copy summary" without a DOM.
 */
const clicks = vi.hoisted(() => ({} as Record<string, () => unknown>));
vi.mock("@/components/ui/button", () => {
  const textOf = (node: unknown): string => {
    if (typeof node === "string") return node;
    if (Array.isArray(node)) return node.map(textOf).join("");
    if (node && typeof node === "object" && "props" in node) {
      return textOf((node as { props: { children?: unknown } }).props.children);
    }
    return "";
  };
  return {
    Button: ({ children, onClick }: { children?: React.ReactNode; onClick?: () => unknown }) => {
      if (onClick) clicks[textOf(children).trim()] = onClick;
      return <button>{children}</button>;
    },
  };
});
vi.mock("@/lib/velords-sources", () => ({
  getVelordsSourceLabel: (sender: string) => sender,
}));

const BURNER = "0x045c587318c9ebcf2fbe21febf288ee2e3597a21cd48676005a5770a50d433c5";
const burnWeekly = [
  {
    week: "2026-11-05",
    totalWei: parseEther("650").toString(),
    txCount: 1,
    bySender: { [BURNER]: parseEther("650").toString() },
  },
];
const lockWeekly = [{ week: "2026-11-26", updates: 4, uniqueWallets: 3 }];

type Page = React.FC;
const Page = (Route as unknown as { options: { component: Page } }).options.component;

/**
 * The chart and the Trends panel load lazily. The first render starts the loads and shows their
 * fallbacks; once they settle, the same page renders its real cards.
 */
async function renderPage() {
  renderToStaticMarkup(<Page />);
  await new Promise((resolve) => setTimeout(resolve, 60));
  return renderToStaticMarkup(<Page />);
}

const group = (html: string, label: string) => {
  const start = html.indexOf(`aria-label="${label}"`);
  return html.slice(start, html.indexOf("</section>", start));
};
/** Both tile groups, as one string. */
const metrics = (html: string) =>
  group(html, "veLORDS staking totals") + group(html, "veLORDS rewards");
const tileLabels = (section: string) =>
  [...section.matchAll(/<p class="realm-label">([^<]+)<\/p>/g)].map((m) => m[1]);
const skeletons = (html: string) => html.split('data-slot="skeleton"').length - 1;
const dashes = (html: string) => html.split(">—<").length - 1;

const { validateSearch } = (
  Route as unknown as {
    options: {
      validateSearch: (search: Record<string, unknown>) => { view: string; source?: string };
    };
  }
).options;

const ready = (data: unknown): Query => ({ data, isLoading: false, isError: false });
const failed: Query = { isLoading: false, isError: true };
const pool = (rewards: PoolRewards) => ready(rewards);

beforeEach(() => {
  mocks.velordsData = { isTVLLoading: true };
  mocks.search = { period: "3m", view: "breakdown" };
  mocks.pool = pool(evidenceRewards);
  mocks.burn = ready({ weekly: burnWeekly, sources: [] });
  mocks.lock = ready({ weekly: lockWeekly });
});

describe("the page heading", () => {
  it("reads exactly veLORDS", async () => {
    const headings = [...(await renderPage()).matchAll(/<h1[^>]*>(.*?)<\/h1>/gs)];

    expect(headings.map((heading) => textOf(heading[1] ?? ""))).toEqual(["veLORDS"]);
  });
});

describe("veLORDS views", () => {
  it.each(["overview", "sources", "locks", "breakdown", "nonsense", undefined])(
    "lands ?view=%s on Breakdown",
    (view) => {
      expect(validateSearch({ view }).view).toBe("breakdown");
    },
  );

  it("keeps Trends and the burn-only source filter", () => {
    expect(validateSearch({ view: "trends", source: BURNER })).toMatchObject({
      view: "trends",
      source: BURNER,
    });
  });

  it("offers Breakdown and Trends, with Breakdown holding sources and locks", async () => {
    const html = await renderPage();
    const tabs = [...html.matchAll(/role="tab"[^>]*>([^<]+)</g)].map((m) => m[1]);

    expect(tabs).toEqual(["Breakdown", "Trends"]);
    expect(html).toContain("Burn-routed rewards by source");
    expect(html).toContain("Lock activity");
  });
});

describe("veLORDS tiles", () => {
  it("wait for the pool, not for the contract reads, and read '—' when it fails", async () => {
    mocks.pool = { isLoading: true };
    expect(skeletons(metrics(await renderPage()))).toBe(7);

    mocks.pool = failed;
    const html = metrics(await renderPage());
    expect(skeletons(html)).toBe(3);
    expect(dashes(html)).toBe(4);
  });

  it("show the final week and the four final weeks, each with its dates", async () => {
    const html = metrics(await renderPage());

    expect(html).toContain("Rewards · Last Week (LORDS)");
    expect(html).toContain(">2,186.3<");
    expect(html).toContain("Nov 26 – Dec 3");
    expect(html).toContain("Rewards · Last 4 Weeks (LORDS)");
    expect(html).toContain(">3,361.1<");
    expect(html).toContain("Nov 5 – Dec 3");
    expect(html).toContain(">0.26%<");
    expect(html).toContain("Same 4 weeks, Nov 5 – Dec 3");
    expect(html).toContain("Trailing APY · 4w");
    expect(html).not.toContain("7d");
    expect(html).not.toContain("30d");
  });

  it("give the three reward tiles one format, a decimal each, and the APY its two", async () => {
    const html = group(await renderPage(), "veLORDS rewards");

    expect(html).toContain(">2,186.3<");
    expect(html).toContain(">3,361.1<");
    expect(html).toContain(">1,662.7<");
    expect(html).toContain(">0.26%<");
  });

  it("group the staking totals apart from the four reward tiles, in order", async () => {
    const html = await renderPage();

    expect(tileLabels(group(html, "veLORDS staking totals"))).toEqual([
      "Voting power",
      "LORDS locked",
      "TVL",
    ]);
    expect(tileLabels(group(html, "veLORDS rewards"))).toEqual([
      "Rewards · Last Week (LORDS)",
      "Rewards · Last 4 Weeks (LORDS)",
      "Current Week",
      "Trailing APY · 4w",
    ]);
  });

  it("lay out neither group with a tile alone beside an empty cell", async () => {
    const html = await renderPage();
    const totals = group(html, "veLORDS staking totals");
    const rewards = group(html, "veLORDS rewards");

    // Totals: two columns, TVL across the row, until three fit in one row.
    expect(totals).toContain("grid-cols-2 @md:grid-cols-3");
    expect(totals.match(/col-span-2 @md:col-span-1/g)).toHaveLength(1);
    expect(totals).toMatch(/col-span-2 @md:col-span-1[^>]*>(?:(?!data-slot="card").)*TVL/);
    // Rewards: 2 × 2, then one row of four.
    expect(rewards).toContain("grid-cols-2 @2xl:grid-cols-4");
    expect(rewards).not.toContain("col-span");
  });

  it("show Current Week next to them: what the pool has booked so far for the week that holds now", async () => {
    const html = metrics(await renderPage());

    expect(html).toContain("Current Week");
    expect(html).toContain(">1,662.7<");
    expect(html).toContain("Dec 3 – Dec 10 · still growing");
  });

  it("read Current Week as '—' when the pool read fails, and as a skeleton while it loads", async () => {
    mocks.pool = failed;
    const failedHtml = metrics(await renderPage());
    expect(failedHtml).toContain("Current Week");
    expect(failedHtml).not.toContain("still growing");
    expect(failedHtml).not.toContain("1,662.7");

    mocks.pool = { isLoading: true };
    const loadingHtml = metrics(await renderPage());
    expect(loadingHtml).toContain("Current Week");
    expect(loadingHtml).not.toContain("still growing");
  });

  it("read '—' for the four-week figures when fewer than four weeks are final", async () => {
    mocks.pool = pool({
      ...evidenceRewards,
      weeks: evidenceRewards.weeks.slice(-3),
    });
    const html = metrics(await renderPage());

    expect(html).toContain(">2,186.3<");
    expect(html).toContain(">1,662.7<");
    expect(dashes(html)).toBe(2);
    expect(html).not.toContain("Nov 5 – Dec 3");
    // Both "—" tiles say why, once each.
    expect(html.split("Needs 4 final weeks.").length - 1).toBe(2);
  });

  it("do not say 'Needs 4 final weeks.' when the pool read failed, or when four weeks are final", async () => {
    mocks.pool = failed;
    expect(metrics(await renderPage())).not.toContain("Needs 4 final weeks.");

    mocks.pool = pool(evidenceRewards);
    expect(metrics(await renderPage())).not.toContain("Needs 4 final weeks.");
  });

  it("explain a '—' APY: a week that paid into no supply", async () => {
    mocks.pool = pool({
      ...evidenceRewards,
      weeks: [
        poolWeek("2026-11-05T00:00:00Z", "100", "0"),
        poolWeek("2026-11-12T00:00:00Z", "0", "100"),
        poolWeek("2026-11-19T00:00:00Z", "0", "100"),
        poolWeek("2026-11-26T00:00:00Z", "0", "100"),
      ],
    });
    const html = metrics(await renderPage());

    expect(html).toContain("No veLORDS supply in Nov 5 – Nov 12, so no APY.");
    expect(html).toContain(">100<");
  });

  it("explain a '—' APY: a week whose supply is not recorded yet", async () => {
    mocks.pool = pool({
      ...evidenceRewards,
      weeks: [
        poolWeek("2026-11-05T00:00:00Z", "10", "100"),
        poolWeek("2026-11-12T00:00:00Z", "10", "100"),
        poolWeek("2026-11-19T00:00:00Z", "10", "100"),
        poolWeek("2026-11-26T00:00:00Z", "10", null),
      ],
    });

    expect(metrics(await renderPage())).toContain("Supply not recorded yet for Nov 26 – Dec 3.");
  });

  it("show 0% for four weeks that allocated nothing into a supply", async () => {
    mocks.pool = pool({
      ...evidenceRewards,
      weeks: ["05", "12", "19", "26"].map((day, i) =>
        poolWeek(`2026-11-${day}T00:00:00Z`, "0", String(100 + i)),
      ),
    });

    expect(metrics(await renderPage())).toContain(">0%<");
  });
});

/** The text of the personal row's value cell. */
const personalValue = (html: string) =>
  /Last final week at your share<\/dt><dd[^>]*><div[^>]*>(?:<span[^>]*>)?([^<]*)</.exec(html)?.[1];

describe("a failed refetch after a success", () => {
  /** What React Query holds after a refetch fails: the last good data, with the error on top. */
  const staleError: Query = { data: evidenceRewards, isLoading: false, isError: true };
  const withWallet = () => {
    mocks.velordsData = {
      isTVLLoading: true,
      userBalanceRaw: parseEther("1000"),
      totalSupplyRaw: parseEther("16673638"),
    };
  };

  it("shows the success state first, as a control", async () => {
    withWallet();
    const html = await renderPage();

    expect(html).toContain(">1,662.7<");
    expect(html).toContain(">~0.13 LORDS<");
  });

  it("shows no figure derived from the old data: not Current Week, not the tiles, not the personal row", async () => {
    withWallet();
    mocks.pool = staleError;
    const html = await renderPage();

    expect(html).not.toContain("1,662.7");
    expect(html).not.toContain("2,186.3");
    expect(html).not.toContain("3,361.1");
    expect(html).not.toContain("~0.13 LORDS");
    expect(html).not.toContain("0.26%");
    expect(html).not.toContain("still growing");
    expect(html).toContain("Pool rewards could not be read. Reload the page to try again.");
    expect(dashes(metrics(html))).toBe(4);
    expect(personalValue(html)).toBe("—");
  });

  it("draws no bars and says nothing about weeks that can still grow, on the chart", async () => {
    mocks.pool = staleError;
    const html = await renderPage();

    expect(html).not.toContain("Hatched weeks can still grow.");
    expect(html).not.toContain("LORDS allocated");
  });

  it("shows the pool cards of Trends as errors, with no period total", async () => {
    mocks.search = { period: "3m", view: "trends" };
    mocks.pool = staleError;
    const html = await renderPage();

    expect(html).not.toContain("Allocated Sep 10");
    expect(html).not.toContain("4-week average");
    expect(html.split("Pool rewards could not be read. Reload the page to try again.").length - 1).toBeGreaterThanOrEqual(3);
  });

  it("copies no pool figure", async () => {
    const writeText = vi.fn((_text: string) => Promise.resolve());
    vi.stubGlobal("navigator", { clipboard: { writeText } });

    mocks.pool = pool(evidenceRewards);
    await renderPage();
    await clicks["Copy summary"]?.();
    expect(writeText).toHaveBeenLastCalledWith(
      expect.stringContaining("Rewards, 4 final weeks (Nov 5 to Dec 3): 3,361.1 LORDS | APY, same 4 weeks: 0.26%"),
    );

    mocks.pool = staleError;
    await renderPage();
    await clicks["Copy summary"]?.();
    const copied = String(writeText.mock.calls.at(-1)?.[0]);
    expect(copied).toContain("Rewards, 4 final weeks: — | APY, same 4 weeks: —");
    expect(copied).not.toContain("3,361");
    expect(copied).not.toContain("0.26");
    vi.unstubAllGlobals();
  });
});

describe("personal row", () => {
  const balances = (userBalanceRaw: bigint | undefined, totalSupplyRaw: bigint | undefined) => {
    mocks.velordsData = { isTVLLoading: true, userBalanceRaw, totalSupplyRaw };
  };

  it("shows the share of the latest final week, with that week under it", async () => {
    balances(parseEther("1000"), parseEther("16673638"));
    const html = await renderPage();

    expect(html).toContain("Last final week at your share");
    expect(html).toContain(">~0.13 LORDS<");
    expect(html).toContain(">Nov 26 – Dec 3<");
  });

  it("shows <0.01 LORDS for dust, 0 LORDS for an empty week, and — with no wallet", async () => {
    balances(parseEther("0.001"), parseEther("16673638"));
    expect(await renderPage()).toContain(">&lt;0.01 LORDS<");

    mocks.pool = pool({
      ...evidenceRewards,
      weeks: [poolWeek("2026-11-19T00:00:00Z", "0", "16855788.9"), ...evidenceRewards.weeks.slice(-1)],
    });
    balances(parseEther("1000"), parseEther("16673638"));
    expect(await renderPage()).toContain(">0 LORDS<");

    balances(undefined, parseEther("16673638"));
    expect(personalValue(await renderPage())).toBe("—");
  });

  it("shows — when the pool could not be read", async () => {
    balances(parseEther("1000"), parseEther("16673638"));
    mocks.pool = failed;

    expect(personalValue(await renderPage())).toBe("—");
  });
});

describe("the chart", () => {
  it("explains weeks that can still grow, and says so in its legend", async () => {
    const html = await renderPage();

    expect(html).toContain("Weeks run Thursday to Thursday, UTC. Hatched weeks can still grow.");
    expect(html).toContain("LORDS allocated");
    expect(html).toContain("Still growing");
    expect(html).not.toContain("APY %");
  });

  it("leaves out the hatch note when every week is final", async () => {
    mocks.pool = pool({ ...evidenceRewards, weeks: evidenceRewards.weeks.slice(0, 12) });
    const html = await renderPage();

    expect(html).toContain("Weeks run Thursday to Thursday, UTC.");
    expect(html).not.toContain("Hatched weeks can still grow.");
  });
});

describe("one failed input", () => {
  const POOL_COPY = "Pool rewards could not be read. Reload the page to try again.";
  const BURN_COPY = "Sources could not be loaded. Reload the page to try again.";
  const LOCK_COPY = "Lock activity could not be loaded. Reload the page to try again.";
  const TRENDS_COPY = "Trends could not be loaded. Reload the page to try again.";

  it("on the pool shows its error on the chart and '—' in the tiles, and nowhere else", async () => {
    mocks.pool = failed;
    const html = await renderPage();

    expect(html).toContain(POOL_COPY);
    expect(html).not.toContain(BURN_COPY);
    expect(html).not.toContain(LOCK_COPY);
    expect(html).toContain("Burn-routed rewards by source");
    expect(html).toContain(">Nov 26<");
  });

  it("on the burn table shows only the burn cards' error, and keeps the chart and tiles", async () => {
    mocks.burn = failed;
    const html = await renderPage();

    expect(html).toContain(BURN_COPY);
    expect(html).not.toContain(POOL_COPY);
    expect(html).not.toContain(LOCK_COPY);
    expect(metrics(html)).toContain(">2,186.3<");
    expect(html).toContain("Hatched weeks can still grow.");
  });

  it("on the lock table shows its own words, never 'No lock activity'", async () => {
    mocks.lock = failed;
    const html = await renderPage();

    expect(html).toContain(LOCK_COPY);
    expect(html).not.toContain("No lock activity");
    expect(html).not.toContain(BURN_COPY);
    expect(html).not.toContain(POOL_COPY);
  });

  it("on Trends puts each failure on the cards that read it, titles kept", async () => {
    mocks.search = { period: "3m", view: "trends" };
    mocks.burn = failed;
    const html = await renderPage();

    expect(html.split(BURN_COPY).length - 1).toBe(2);
    expect(html).toContain("Source Share Over Time (burn-routed only)");
    expect(html).toContain("Source Concentration (burn-routed only)");
    expect(html).toContain("Rewards Momentum");
    expect(html).toContain("Allocated Sep 10 – Dec 10 (3m): 23,592 LORDS + 1,662.7 LORDS still growing");
    expect(html).not.toContain(TRENDS_COPY);
  });

  it("on Trends says 'Trends could not be loaded' only when all three inputs fail", async () => {
    mocks.search = { period: "3m", view: "trends" };
    mocks.pool = failed;
    mocks.burn = failed;
    mocks.lock = failed;
    const html = await renderPage();

    expect(html).toContain(TRENDS_COPY);
    expect(html).not.toContain(BURN_COPY);

    mocks.lock = ready({ weekly: lockWeekly });
    const two = await renderPage();
    expect(two).not.toContain(TRENDS_COPY);
    expect(two).toContain(POOL_COPY);
    expect(two).toContain(BURN_COPY);
  });

  it("never prints a thrown error's own message", async () => {
    mocks.pool = { isLoading: false, isError: true, data: undefined, error: new Error("rpc secret detail") } as Query;

    expect(await renderPage()).not.toContain("rpc secret detail");
  });
});

describe("Trends", () => {
  beforeEach(() => {
    mocks.search = { period: "3m", view: "trends", source: BURNER };
  });

  it("shows the pool's allocation when no burn row exists, with the burn-only empty state and the filter line", async () => {
    mocks.burn = ready({ weekly: [{ week: "2026-11-05", totalWei: "0", txCount: 0, bySender: {} }], sources: [] });
    const html = await renderPage();

    expect(html).toContain("Allocated Sep 10 – Dec 10 (3m): 23,592 LORDS + 1,662.7 LORDS still growing");
    expect(html.split("No burn-routed $LORDS in this period.").length - 1).toBe(2);
    expect(html).toContain(`Filtered to ${BURNER}. The chart and tiles show all pool rewards.`);
    expect(html).toContain(">Clear filter<");
    expect(html).toContain("4-week average (final weeks)");
    expect(html).toContain("Still growing");
  });

  it("renames the series, drops the projection and says the burn views are burn-routed only", async () => {
    const html = await renderPage();

    expect(html).not.toContain("Projected period total");
    expect(html).not.toContain("Weekly Rewards");
    expect(html).toContain("LORDS allocated");
    expect(html).toContain("Source Share Over Time (burn-routed only)");
    expect(html).toContain("Source Concentration (burn-routed only)");
  });

  it("names the weeks of the cumulative curve, and the open ones across a rollover", async () => {
    mocks.pool = pool(rolloverRewards);
    const html = await renderPage();

    expect(html).toContain("Allocated Sep 10 – Dec 17 (3m): 23,592 LORDS + 1,702.7 LORDS still growing");
    expect(html).toContain("Cumulative LORDS allocated");
  });
});
