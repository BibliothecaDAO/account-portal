import type { Meta, StoryObj } from "@storybook/react-vite";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { MetricCard } from "@/components/ui/metric-card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  evidenceAsOf,
  evidenceRewards,
  evidenceWeeks,
  poolWeek,
  rolloverRewards,
  sec,
} from "@/lib/velords-pool.fixtures";
import type { PoolRewards, PoolWeek } from "@/lib/velords-pool";
import { personalRewards, poolTiles } from "@/lib/velords-pool";
import {
  computeTvlUsd,
  formatTvlDisplay,
  parseVelordsView,
  UNKNOWN_VALUE,
} from "@/lib/velords-utils";
import type { VelordsView } from "@/lib/velords-utils";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
  useRouterState,
} from "@tanstack/react-router";
import { Copy, Link2, Plus, Unlock } from "lucide-react";
import { parseEther } from "viem";
import { expect, fn } from "storybook/test";

import { VelordsRewardsView } from "./claim-rewards";
import { VelordsLockActivity } from "./lock-activity";
import { VeLordsRewardsChart } from "./rewards-chart";
import { VelordsSourceBreakdown } from "./source-breakdown";
import { StakeLordsView } from "./stake-lords";
import { VelordsTrendsPanel } from "./trends-panel";
import { VelordsPosition } from "./velords-position";
import { MetricValueSkeleton, TOTALS_LAST_TILE, VelordsStats } from "./velords-stats";

const e18 = (n: number) => (BigInt(n) * 10n ** 18n).toString();

const GAME_FEES =
  "0x045c587318c9ebcf2fbe21febf288ee2e3597a21cd48676005a5770a50d433c5";
const CRYPTS =
  "0x047230028629128ac5bfbb384d32f925e70e329b624fc5d82e9c60f5746795cd";
const UNKNOWN_SOURCE =
  "0x0789abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123";

const sources = [
  {
    sender: GAME_FEES,
    totalWei: e18(182_400),
    txCount: 12,
    sharePercent: "64.2",
  },
  {
    sender: CRYPTS,
    totalWei: e18(71_250),
    txCount: 8,
    sharePercent: "25.1",
  },
  {
    sender: UNKNOWN_SOURCE,
    totalWei: e18(30_400),
    txCount: 3,
    sharePercent: "10.7",
  },
];

const addressUrl = (address: string) =>
  `https://voyager.online/contract/${address}`;

const pastWeekOpen: PoolRewards = {
  ...evidenceRewards,
  weeks: evidenceRewards.weeks.map((w) =>
    w.weekStart === sec("2026-11-26T00:00:00Z") ? { ...w, allocationFinal: false } : w,
  ),
};
const allFinal: PoolRewards = {
  ...evidenceRewards,
  weeks: evidenceRewards.weeks.slice(0, 12),
};
const zeroWeek: PoolRewards = {
  ...evidenceRewards,
  weeks: [
    poolWeek("2026-10-29T00:00:00Z", "300", "17146193.9"),
    poolWeek("2026-11-05T00:00:00Z", "650", "17038631.7"),
    poolWeek("2026-11-12T00:00:00Z", "524.8", "16932154.5"),
    poolWeek("2026-11-19T00:00:00Z", "0", "16855788.9"),
    poolWeek("2026-11-26T00:00:00Z", "2186.3", "16748230.3"),
  ],
};
const noPool: PoolRewards = {
  ...evidenceRewards,
  weeks: evidenceRewards.weeks.map((w) => ({ ...w, allocationWei: "0" })),
};
const fourOf = (allocations: string[], supplies: (string | null)[]) =>
  allocations.map((lords, i) =>
    poolWeek(
      new Date((sec("2026-11-05T00:00:00Z") + i * 604_800) * 1000).toISOString(),
      lords,
      supplies[i] ?? null,
    ),
  );
const noSupplyWeeks = fourOf(["100", "0", "0", "0"], ["0", "100", "100", "100"]);
const notRecordedWeeks = fourOf(["10", "10", "10", "10"], ["100", "100", "100", null]);
const burnEmpty = evidenceRewards.weeks.slice(-4).map((w) => ({
  week: new Date(w.weekStart * 1000).toISOString().slice(0, 10),
  totalWei: "0",
  bySender: {},
}));

const locks = [
  { week: "2026-11-05", updates: 41, uniqueWallets: 33 },
  { week: "2026-11-12", updates: 37, uniqueWallets: 29 },
  { week: "2026-11-19", updates: 52, uniqueWallets: 44 },
  { week: "2026-11-26", updates: 48, uniqueWallets: 40 },
];

const rewardsWeekly = locks.map(({ week }, i) => {
  const totalWei = parseEther(String(30_000 + i * 4_000)).toString();
  return { week, totalWei, bySender: { [sources[0].sender]: totalWei } };
});

const lordsSupply = parseEther("16673638");
const position = {
  balance: "84,120",
  sharePercent: "0.62%",
  locked: "120,000",
  unlockDate: "3/14/2028",
  rewards: personalRewards(evidenceWeeks, parseEther("84120"), lordsSupply),
};

function Stats({
  loading = false,
  readFailed = false,
  tvl = "$642,118",
  weeks = evidenceWeeks,
}: {
  loading?: boolean;
  readFailed?: boolean;
  tvl?: string;
  weeks?: PoolWeek[];
}) {
  const tiles = poolTiles(weeks, evidenceAsOf);
  const v = (value: string | undefined) =>
    loading ? <MetricValueSkeleton /> : (value ?? UNKNOWN_VALUE);
  const read = (value: string) => v(readFailed ? UNKNOWN_VALUE : value);
  const pool = (value: string | undefined) => v(readFailed ? undefined : value);
  return (
    <div className="flex flex-col gap-6">
    <VelordsStats label="veLords staking totals" group="totals">
      <MetricCard compact label="Voting power" value={read("13,600,000")} />
      <MetricCard compact label="LORDS locked" value={read("21,400,000")} />
      <MetricCard compact label="TVL" value={v(tvl)} className={TOTALS_LAST_TILE} />
    </VelordsStats>
    <VelordsStats label="veLords rewards" group="rewards">
      <MetricCard
        compact
        label="Rewards · Last Week (LORDS)"
        value={pool(tiles.finalWeek?.lords)}
        hint={readFailed || loading ? undefined : tiles.finalWeek?.hint}
      />
      <MetricCard
        compact
        label="Rewards · Last 4 Weeks (LORDS)"
        value={pool(tiles.fourWeeks?.lords)}
        hint={readFailed || loading ? undefined : (tiles.fourWeeks?.hint ?? tiles.fourWeeksHint)}
      />
      <MetricCard
        compact
        label="Current Week"
        value={pool(tiles.currentWeek?.lords)}
        hint={readFailed || loading ? undefined : tiles.currentWeek?.hint}
      />
      <MetricCard
        compact
        label="Trailing APY · 4w"
        value={pool(tiles.apy ? `${tiles.apy.percent}%` : undefined)}
        valueClassName={readFailed || !tiles.apy ? undefined : "text-trade-up"}
        hint={readFailed || loading ? undefined : tiles.apyHint}
      />
    </VelordsStats>
    </div>
  );
}

const stakeActions = (
  <>
    <Button>
      <Plus />
      Stake
    </Button>
    <Button variant="outline">
      <Unlock />
      Early Unlock
    </Button>
  </>
);

function Panel({ children }: { children: React.ReactNode }) {
  return <div className="max-w-md">{children}</div>;
}

function RewardsChart({ rewards = evidenceRewards }: { rewards?: PoolRewards }) {
  return <VeLordsRewardsChart rewards={rewards} selectedPeriod="3m" />;
}

function SourcesAndLocks() {
  return (
    <div className="@container">
      <div className="grid grid-cols-1 gap-6 @3xl:grid-cols-2">
        <VelordsSourceBreakdown data={sources} addressUrl={addressUrl} />
        <VelordsLockActivity data={locks} />
      </div>
    </div>
  );
}

function ViewTabs({ defaultView = "breakdown" }: { defaultView?: VelordsView }) {
  return (
    <Tabs defaultValue={defaultView} className="gap-4">
      <TabsList>
        <TabsTrigger value="breakdown">Breakdown</TabsTrigger>
        <TabsTrigger value="trends">Trends</TabsTrigger>
      </TabsList>
      <TabsContent value="breakdown">
        <SourcesAndLocks />
      </TabsContent>
      <TabsContent value="trends">
        <VelordsTrendsPanel
          pool={evidenceRewards}
          rewardsWeekly={rewardsWeekly}
          lockWeekly={locks}
        />
      </TabsContent>
    </Tabs>
  );
}

/** The address bar once an old link has opened: this is what Copy link copies. */
function AddressBar() {
  const href = useRouterState({ select: (state) => state.location.href });
  return <output className="realm-stat text-sm">{href}</output>;
}

const oldViewLink = createRouter({
  routeTree: (() => {
    const root = createRootRoute();
    return root.addChildren([
      createRoute({
        getParentRoute: () => root,
        path: "/velords",
        validateSearch: (search: Record<string, unknown>) => ({
          view: parseVelordsView(search.view),
        }),
        component: AddressBar,
      }),
    ]);
  })(),
  history: createMemoryHistory({ initialEntries: ["/velords?view=sources"] }),
});

const rewardsProps = {
  claimable: { status: "read", amount: parseEther("312.4") } as const,
  recipient: "0x04a1c0f3b2e8d7c6a5b4e3d2c1b0a9f8e7d6c5b4a3f2e1d0c9b8a7f6e5d49c2e",
  isRecipientValid: true,
  canClaim: true,
  onClaim: fn(),
};

const meta = {
  title: "Pages/veLORDS/Sections",
  parameters: { layout: "padded" },
  decorators: [
    (Story) => (
      <div className="@container">
        <Story />
      </div>
    ),
  ],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Metrics: Story = { render: () => <Stats /> };
export const MetricsLoading: Story = { render: () => <Stats loading /> };
export const MetricsReadFailed: Story = {
  render: () => <Stats readFailed tvl={UNKNOWN_VALUE} />,
};
export const MetricsFewerThanFourFinalWeeks: Story = {
  name: "Metrics · fewer than four final weeks",
  render: () => <Stats weeks={evidenceWeeks.slice(-3)} />,
};
export const MetricsApyNoSupply: Story = {
  name: "Metrics · APY hint, week paid into no supply",
  render: () => <Stats weeks={noSupplyWeeks} />,
};
export const MetricsApyNotRecorded: Story = {
  name: "Metrics · APY hint, supply not recorded yet",
  render: () => <Stats weeks={notRecordedWeeks} />,
};

export const TabsBreakdown: Story = {
  name: "Tabs · Breakdown",
  render: () => <ViewTabs />,
  play: async ({ canvas }) => {
    const tabs = await canvas.findAllByRole("tab");
    await expect(tabs.map((tab) => tab.textContent)).toEqual(["Breakdown", "Trends"]);
    await expect(canvas.getByRole("tab", { name: "Breakdown" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  },
};
export const TabsOldLink: Story = {
  name: "Tabs · old ?view=sources link",
  render: () => <RouterProvider router={oldViewLink} />,
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("/velords?view=breakdown")).toBeInTheDocument();
  },
};
export const TabsTrends: Story = {
  name: "Tabs · Trends",
  render: () => <ViewTabs defaultView="trends" />,
};

export const Position: Story = {
  render: () => (
    <div className="max-w-md">
      <VelordsPosition {...position} />
    </div>
  ),
};
export const PositionZero: Story = {
  name: "Position · 0 LORDS",
  render: () => (
    <div className="max-w-md">
      <VelordsPosition
        {...position}
        rewards={personalRewards(
          [poolWeek("2026-11-19T00:00:00Z", "0", "16855788.9")],
          parseEther("84120"),
          lordsSupply,
        )}
      />
    </div>
  ),
};
export const PositionDust: Story = {
  name: "Position · <0.01 LORDS",
  render: () => (
    <div className="max-w-md">
      <VelordsPosition
        {...position}
        balance="0.001"
        rewards={personalRewards(evidenceWeeks, parseEther("0.001"), lordsSupply)}
      />
    </div>
  ),
};
export const PositionEmpty: Story = {
  render: () => (
    <div className="max-w-md">
      <VelordsPosition />
    </div>
  ),
};

export const TvlKnown: Story = {
  name: "TVL · known",
  render: () => (
    <Stats tvl={formatTvlDisplay(computeTvlUsd(parseEther("21400000"), "0.03"), false)} />
  ),
};
export const TvlUnknown: Story = {
  name: "TVL · unknown",
  render: () => (
    <Stats tvl={formatTvlDisplay(computeTvlUsd(parseEther("21400000"), undefined), false)} />
  ),
};
export const TvlZero: Story = {
  name: "TVL · real zero",
  render: () => <Stats tvl={formatTvlDisplay(computeTvlUsd(0n, "0.03"), false)} />,
};

export const StakingNoneStaked: Story = {
  name: "Staking · 0%",
  render: () => (
    <Panel>
      <StakeLordsView stakedLords={0} availableLords={1_350_000} actions={stakeActions} />
    </Panel>
  ),
};
export const StakingPartStaked: Story = {
  name: "Staking · 15%",
  render: () => (
    <Panel>
      <StakeLordsView
        stakedLords={202_000}
        availableLords={1_148_581.45}
        actions={stakeActions}
      />
    </Panel>
  ),
};
export const StakingAllStaked: Story = {
  name: "Staking · 100%",
  render: () => (
    <Panel>
      <StakeLordsView stakedLords={1_350_000} availableLords={0} actions={stakeActions} />
    </Panel>
  ),
};
export const StakingLongNumbers: Story = {
  name: "Staking · long numbers",
  render: () => (
    <Panel>
      <StakeLordsView
        stakedLords={98_765_432_109.87}
        availableLords={1_234_567_890_123.45}
        actions={stakeActions}
      />
    </Panel>
  ),
};
export const StakingLoading: Story = {
  name: "Staking · loading",
  render: () => (
    <Panel>
      <StakeLordsView actions={stakeActions} />
    </Panel>
  ),
};
export const StakingWide: Story = {
  name: "Staking · full width",
  render: () => (
    <StakeLordsView
      stakedLords={202_000}
      availableLords={1_148_581.45}
      actions={stakeActions}
    />
  ),
};
export const StakingDisconnected: Story = {
  name: "Staking · disconnected",
  render: () => (
    <Panel>
      <StakeLordsView connectAction={<Button>Connect Wallet to Stake</Button>} />
    </Panel>
  ),
};

export const RewardsPanel: Story = {
  name: "Rewards · claimable",
  render: () => (
    <Panel>
      <VelordsRewardsView {...rewardsProps} />
    </Panel>
  ),
};
export const RewardsPanelEmpty: Story = {
  name: "Rewards · nothing to claim",
  render: () => (
    <Panel>
      <VelordsRewardsView
        {...rewardsProps}
        claimable={{ status: "read", amount: 0n }}
        canClaim={false}
      />
    </Panel>
  ),
};
export const RewardsPanelReading: Story = {
  name: "Rewards · reading",
  render: () => (
    <Panel>
      <VelordsRewardsView {...rewardsProps} claimable={{ status: "reading" }} canClaim={false} />
    </Panel>
  ),
};
export const RewardsPanelFailed: Story = {
  name: "Rewards · read failed",
  render: () => (
    <Panel>
      <VelordsRewardsView {...rewardsProps} claimable={{ status: "failed" }} canClaim={false} />
    </Panel>
  ),
};
export const RewardsPanelSubmitting: Story = {
  name: "Rewards · submitting",
  render: () => (
    <Panel>
      <VelordsRewardsView {...rewardsProps} isSubmitting />
    </Panel>
  ),
};

export const Chart: Story = {
  name: "Chart · provisional current week",
  render: () => <RewardsChart />,
};
export const ChartFinal: Story = {
  name: "Chart · every week final",
  render: () => <RewardsChart rewards={allFinal} />,
};
export const ChartPastWeekOpen: Story = {
  name: "Chart · provisional past week",
  render: () => <RewardsChart rewards={pastWeekOpen} />,
};
export const ChartZeroWeek: Story = {
  name: "Chart · zero week",
  render: () => <RewardsChart rewards={zeroWeek} />,
};
export const ChartLoading: Story = {
  name: "Chart · loading",
  render: () => <VeLordsRewardsChart isLoading selectedPeriod="3m" />,
};
export const ChartEmpty: Story = {
  name: "Chart · empty",
  render: () => <RewardsChart rewards={noPool} />,
};
export const ChartError: Story = {
  name: "Chart · pool error",
  render: () => <VeLordsRewardsChart isError selectedPeriod="3m" />,
};

export const TrendsMomentum: Story = {
  name: "Trends · momentum and cumulative",
  render: () => (
    <VelordsTrendsPanel
      pool={evidenceRewards}
      rewardsWeekly={rewardsWeekly}
      lockWeekly={locks}
    />
  ),
};
export const TrendsCumulativeTwoOpen: Story = {
  name: "Trends · cumulative with two open weeks",
  render: () => (
    <VelordsTrendsPanel
      pool={rolloverRewards}
      rewardsWeekly={rewardsWeekly}
      lockWeekly={locks}
    />
  ),
};
export const TrendsBurnOnlyEmpty: Story = {
  name: "Trends · burn-only empty state, filtered",
  render: () => (
    <VelordsTrendsPanel
      pool={evidenceRewards}
      rewardsWeekly={burnEmpty}
      lockWeekly={locks}
      sourceFilter="Game + Marketplace Fees"
    />
  ),
};
export const TrendsBurnError: Story = {
  name: "Trends · burn table failed",
  render: () => (
    <VelordsTrendsPanel
      pool={evidenceRewards}
      rewardsWeekly={[]}
      lockWeekly={locks}
      burnStatus={{ isError: true }}
    />
  ),
};
export const TrendsPoolError: Story = {
  name: "Trends · pool failed",
  render: () => (
    <VelordsTrendsPanel
      rewardsWeekly={rewardsWeekly}
      lockWeekly={locks}
      poolStatus={{ isError: true }}
    />
  ),
};
export const TrendsLockError: Story = {
  name: "Trends · lock table failed",
  render: () => (
    <VelordsTrendsPanel
      pool={evidenceRewards}
      rewardsWeekly={rewardsWeekly}
      lockWeekly={[]}
      lockStatus={{ isError: true }}
    />
  ),
};
export const TrendsAllFailed: Story = {
  name: "Trends · all three failed",
  render: () => (
    <VelordsTrendsPanel
      rewardsWeekly={[]}
      lockWeekly={[]}
      poolStatus={{ isError: true }}
      burnStatus={{ isError: true }}
      lockStatus={{ isError: true }}
    />
  ),
};

export const Sources: Story = {
  render: () => <VelordsSourceBreakdown data={sources} addressUrl={addressUrl} />,
};
export const SourcesLongLabels: Story = {
  name: "Sources · long labels and numbers",
  render: () => (
    <Panel>
      <VelordsSourceBreakdown
        addressUrl={addressUrl}
        data={[
          {
            sender: GAME_FEES,
            totalWei: e18(98_765_432_109),
            txCount: 12_345,
            sharePercent: "99.9",
          },
          {
            sender: UNKNOWN_SOURCE,
            totalWei: e18(1_234_567),
            txCount: 8,
            sharePercent: "0.1",
          },
        ]}
      />
    </Panel>
  ),
};
export const SourcesLoading: Story = {
  render: () => (
    <VelordsSourceBreakdown data={[]} isLoading addressUrl={addressUrl} />
  ),
};
export const SourcesError: Story = {
  render: () => <VelordsSourceBreakdown data={[]} isError addressUrl={addressUrl} />,
};
export const SourcesFiltered: Story = {
  render: () => (
    <VelordsSourceBreakdown
      data={sources.slice(0, 1)}
      addressUrl={addressUrl}
      filterLabel="Game + Marketplace Fees"
    />
  ),
};
export const SourcesEmpty: Story = {
  render: () => <VelordsSourceBreakdown data={[]} addressUrl={addressUrl} />,
};

export const Locks: Story = {
  render: () => <VelordsLockActivity data={locks} />,
};
export const LocksError: Story = {
  render: () => <VelordsLockActivity data={[]} isError />,
};
export const LocksEmpty: Story = {
  render: () => <VelordsLockActivity data={[]} />,
};

export const FullPage: Story = {
  name: "Full page",
  parameters: { layout: "fullscreen" },
  render: () => (
    <PageContainer>
      <PageHeader
        title="veLords"
        description="Stake $LORDS for voting power and a share of weekly protocol rewards."
        actions={
          <>
            <Button variant="outline" size="sm">
              <Link2 />
              Copy link
            </Button>
            <Button variant="outline" size="sm">
              <Copy />
              Copy summary
            </Button>
          </>
        }
      />
      <Stats />
      <div className="grid grid-cols-1 gap-6 @5xl:grid-cols-5">
        <div className="flex min-w-0 flex-col gap-6 @5xl:col-span-3">
          <RewardsChart />
          <ViewTabs />
        </div>
        <div className="order-first flex min-w-0 flex-col gap-6 @5xl:order-none @5xl:col-span-2">
          <VelordsPosition {...position} />
          <StakeLordsView
            stakedLords={202_000}
            availableLords={1_148_581.45}
            actions={stakeActions}
          />
          <VelordsRewardsView {...rewardsProps} />
        </div>
      </div>
    </PageContainer>
  ),
};
