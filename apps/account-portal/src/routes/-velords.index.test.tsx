import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { parseEther } from "viem";

import { Route } from "./velords.index";

const e18 = (lords: string) => parseEther(lords).toString();
const poolWeek = (week: string, lords: string, inProgress = false) => ({
  week,
  tokensWei: e18(lords),
  veSupplyWei: e18("10000000"),
  inProgress,
});

const mocks = vi.hoisted(() => ({
  velordsData: {} as Record<string, unknown>,
  pool: {} as { data?: { weeks: unknown[] }; isLoading?: boolean; isError?: boolean },
}));

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: object) => ({
    ...options,
    options,
    useNavigate: () => vi.fn(),
    useSearch: () => ({ period: "3m", view: "breakdown" }),
  }),
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
}));
vi.mock("@tanstack/react-query", () => ({
  useQuery: (options?: { kind?: string }) =>
    options?.kind === "pool"
      ? mocks.pool
      : { data: { weekly: [], sources: [] }, isLoading: false, isError: false },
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
  getVelordsRewardsSeriesQueryOptions: vi.fn(),
  getVelordsLockActivityQueryOptions: vi.fn(),
}));
vi.mock("@/lib/getVeLordsPoolRewards", () => ({
  getVelordsPoolRewardsQueryOptions: () => ({ kind: "pool" }),
}));
vi.mock("@/lib/velords-sources", () => ({
  getVelordsSourceLabel: (sender: string) => sender,
}));

function metrics() {
  const Page = (Route as unknown as { options: { component: React.FC } }).options
    .component;
  const html = renderToStaticMarkup(<Page />);
  const start = html.indexOf('aria-label="veLords metrics"');
  return html.slice(start, html.indexOf("</section>", start));
}

/** Five pool weeks; the last is still open, so last week is 2,000 and the four weeks sum to 2,800. */
const poolWeeks = [
  poolWeek("2026-11-05", "300"),
  poolWeek("2026-11-12", "500"),
  poolWeek("2026-11-19", "0"),
  poolWeek("2026-11-26", "2000"),
  poolWeek("2026-12-03", "9999", true),
];

const skeletons = (html: string) => html.split('data-slot="skeleton"').length - 1;

const { validateSearch } = (
  Route as unknown as {
    options: {
      validateSearch: (search: Record<string, unknown>) => { view: string };
    };
  }
).options;

describe("veLORDS views", () => {
  beforeEach(() => {
    mocks.velordsData = { isTVLLoading: true };
  });

  it.each(["overview", "sources", "locks", "breakdown", "nonsense", undefined])(
    "lands ?view=%s on Breakdown",
    (view) => {
      expect(validateSearch({ view }).view).toBe("breakdown");
    },
  );

  it("keeps Trends", () => {
    expect(validateSearch({ view: "trends" }).view).toBe("trends");
  });

  it("offers Breakdown and Trends, with Breakdown holding sources and locks", () => {
    const Page = (Route as unknown as { options: { component: React.FC } }).options
      .component;
    const html = renderToStaticMarkup(<Page />);
    const tabs = [...html.matchAll(/role="tab"[^>]*>([^<]+)</g)].map((m) => m[1]);

    expect(tabs).toEqual(["Breakdown", "Trends"]);
    expect(html).toContain("Reward sources");
    expect(html).toContain("Lock activity");
  });
});

describe("veLORDS metrics", () => {
  beforeEach(() => {
    mocks.velordsData = { isTVLLoading: true };
    mocks.pool = { data: { weeks: poolWeeks }, isLoading: false, isError: false };
  });

  it("waits while the contract reads are pending", () => {
    expect(skeletons(metrics())).toBe(3);
  });

  it("shows what the pool paid, from the pool's weeks", () => {
    const html = metrics();

    expect(html).toContain("Rewards · last week (LORDS)");
    expect(html).toContain("Rewards · 4 weeks (LORDS)");
    expect(html).not.toContain("7d");
    expect(html).not.toContain("30d");
    expect(html).toContain(">2,000<");
    expect(html).toContain(">2,800<");
    expect(html).toContain(">0.36%<");
  });

  it("waits for the pool, and shows unknown when it fails", () => {
    mocks.pool = { isLoading: true };
    expect(skeletons(metrics())).toBe(6);

    mocks.pool = { isLoading: false, isError: true };
    const html = metrics();
    expect(skeletons(html)).toBe(3);
    expect(html.split(">—<").length - 1).toBe(3);
  });

  it("shows unknown, not an endless skeleton, when the reads fail", () => {
    mocks.velordsData = {
      isTVLLoading: false,
      isTotalSupplyError: true,
      isLordsLockedError: true,
    };

    const html = metrics();
    expect(skeletons(html)).toBe(0);
    expect(html.split(">—<").length - 1).toBe(3);
  });

  it("does not let one failed read clear the other's skeleton", () => {
    mocks.velordsData = { isTVLLoading: true, isLordsLockedError: true };

    expect(skeletons(metrics())).toBe(2);
  });
});
