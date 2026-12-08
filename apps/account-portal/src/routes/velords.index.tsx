import { lazy, Suspense } from "react";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { VelordsLockActivity } from "@/components/modules/velords/lock-activity";
import { VelordsSourceBreakdown } from "@/components/modules/velords/source-breakdown";
import { VelordsPosition } from "@/components/modules/velords/velords-position";
import {
  MetricValueSkeleton,
  TOTALS_LAST_TILE,
  VelordsStats,
} from "@/components/modules/velords/velords-stats";
import { Button } from "@/components/ui/button";
import { MetricCard } from "@/components/ui/metric-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useVelordsData } from "@/hooks/use-velords-data";
import {
  getVelordsLockActivityQueryOptions,
  getVelordsRewardsSeriesQueryOptions,
} from "@/lib/getVeLordsAnalytics";
import { getVelordsPoolRewardsQueryOptions } from "@/lib/getVeLordsPoolRewards";
import {
  fourFinalWeeksRange,
  personalRewards,
  poolTiles,
} from "@/lib/velords-pool";
import { getVelordsSourceLabel } from "@/lib/velords-sources";
import {
  buildVelordsSummary,
  formatTvlDisplay,
  knownOrUnknown,
  parseVelordsView,
  UNKNOWN_VALUE,
} from "@/lib/velords-utils";
import { seo } from "@/utils/seo";
import { useAccount, useExplorer } from "@starknet-start/react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Copy, Link2 } from "lucide-react";

type VelordsPeriod = "3m" | "6m" | "1y";

const VeLordsRewardsChart = lazy(() =>
  import("@/components/modules/velords/rewards-chart").then((mod) => ({
    default: mod.VeLordsRewardsChart,
  })),
);
const StakeLords = lazy(() =>
  import("@/components/modules/velords/stake-lords").then((mod) => ({
    default: mod.StakeLords,
  })),
);
const VelordsRewards = lazy(() =>
  import("@/components/modules/velords/claim-rewards").then((mod) => ({
    default: mod.VelordsRewards,
  })),
);
const VelordsTrendsPanel = lazy(() =>
  import("@/components/modules/velords/trends-panel").then((mod) => ({
    default: mod.VelordsTrendsPanel,
  })),
);

function parsePeriod(period: unknown): VelordsPeriod {
  return period === "6m" || period === "1y" ? period : "3m";
}

export const Route = createFileRoute("/velords/")({
  validateSearch: (search: Record<string, unknown>) => ({
    period: parsePeriod(search.period),
    view: parseVelordsView(search.view),
    source:
      typeof search.source === "string" && search.source.trim().length > 0
        ? search.source
        : undefined,
  }),
  head: () => ({
    meta: [
      ...seo({
        title: "Realms.World | veLords Dashboard",
        description:
          "Track veLords rewards, lock activity, and your staking position.",
      }),
    ],
  }),
  component: RouteComponent,
});

function RouteComponent() {
  const { toast } = useToast();
  const navigate = Route.useNavigate();
  const search = Route.useSearch();
  const selectedPeriod = search.period;
  const selectedView = search.view;

  const poolQuery = useQuery(
    getVelordsPoolRewardsQueryOptions({ period: selectedPeriod }),
  );
  const rewardsSeriesQuery = useQuery(
    getVelordsRewardsSeriesQueryOptions({
      period: selectedPeriod,
      source: search.source,
    }),
  );
  const lockActivityQuery = useQuery(
    getVelordsLockActivityQueryOptions({
      period: selectedPeriod,
    }),
  );
  const { address } = useAccount();
  const explorer = useExplorer();
  const velordsData = useVelordsData();

  const {
    totalSupply,
    lordsLocked,
    tvl,
    isTVLLoading,
    userBalance,
    userBalanceRaw,
    totalSupplyRaw,
    userSharePercent,
    userLocked,
    isTotalSupplyError,
    isLordsLockedError,
  } = velordsData;
  const sourceAddressUrl = (sender: string) => explorer.contract(sender);

  // After a failed refetch the query still holds its last good data. Nothing derived from it is
  // shown or copied: every pool figure reads as unknown, and the cards show their error.
  const poolData = poolQuery.isError ? undefined : poolQuery.data;
  const poolWeeks = poolData?.weeks;
  const tiles = poolWeeks ? poolTiles(poolWeeks, poolData?.asOf ?? 0) : undefined;

  const rewardsFinalWeek = knownOrUnknown(
    tiles?.finalWeek?.lords,
    poolQuery.isLoading,
  );
  const rewards4Weeks = knownOrUnknown(
    tiles?.fourWeeks?.lords,
    poolQuery.isLoading,
  );
  const rewardsCurrentWeek = knownOrUnknown(
    tiles?.currentWeek?.lords,
    poolQuery.isLoading,
  );
  const apyDisplay = knownOrUnknown(tiles?.apy?.percent, poolQuery.isLoading);
  const rewards = personalRewards(poolWeeks, userBalanceRaw, totalSupplyRaw);
  const filterLabel = search.source
    ? getVelordsSourceLabel(search.source)
    : undefined;
  const tvlDisplay = formatTvlDisplay(tvl, isTVLLoading);

  const handleTimePeriodChange = (period: VelordsPeriod) => {
    void navigate({
      search: (prev) => ({
        ...prev,
        period,
      }),
    });
  };

  const handleClearSourceFilter = () => {
    void navigate({ search: (prev) => ({ ...prev, source: undefined }) });
  };

  const handleViewChange = (view: string) => {
    void navigate({
      search: (prev) => ({
        ...prev,
        view: parseVelordsView(view),
      }),
    });
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast({ description: "veLords dashboard link copied." });
    } catch {
      toast({
        variant: "destructive",
        description: "Unable to copy link.",
      });
    }
  };

  const handleCopySummary = async () => {
    const summary = buildVelordsSummary({
      tvl: tvlDisplay,
      lordsLocked,
      rewards4Weeks,
      rewardsRange: poolWeeks ? fourFinalWeeksRange(poolWeeks, " to ") : undefined,
      apyPercent: apyDisplay,
      date: new Date().toISOString().slice(0, 10),
    });

    try {
      await navigator.clipboard.writeText(summary);
      toast({ description: "veLords summary copied." });
    } catch {
      toast({
        variant: "destructive",
        description: "Unable to copy summary.",
      });
    }
  };

  return (
    <PageContainer>
      <PageHeader
        title="veLords"
        description="Stake $LORDS for voting power and a share of weekly protocol rewards."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={handleCopyLink}>
              <Link2 />
              Copy link
            </Button>
            <Button variant="outline" size="sm" onClick={handleCopySummary}>
              <Copy />
              Copy summary
            </Button>
          </>
        }
      />

      <VelordsStats label="veLords staking totals" group="totals">
        <MetricCard
          compact
          label="Voting power"
          value={totalSupply ?? (isTotalSupplyError ? UNKNOWN_VALUE : <MetricValueSkeleton />)}
        />
        <MetricCard
          compact
          label="LORDS locked"
          value={lordsLocked ?? (isLordsLockedError ? UNKNOWN_VALUE : <MetricValueSkeleton />)}
        />
        <MetricCard
          compact
          label="TVL"
          value={tvlDisplay ?? <MetricValueSkeleton />}
          className={TOTALS_LAST_TILE}
        />
      </VelordsStats>

      <VelordsStats label="veLords rewards" group="rewards">
        <MetricCard
          compact
          label="Rewards · Last Week (LORDS)"
          value={rewardsFinalWeek ?? <MetricValueSkeleton />}
          hint={tiles?.finalWeek?.hint}
        />
        <MetricCard
          compact
          label="Rewards · Last 4 Weeks (LORDS)"
          value={rewards4Weeks ?? <MetricValueSkeleton />}
          hint={tiles?.fourWeeks?.hint ?? tiles?.fourWeeksHint}
        />
        <MetricCard
          compact
          label="Current Week"
          value={rewardsCurrentWeek ?? <MetricValueSkeleton />}
          hint={tiles?.currentWeek?.hint}
        />
        <MetricCard
          compact
          label="Trailing APY · 4w"
          value={
            apyDisplay === undefined ? (
              <MetricValueSkeleton />
            ) : apyDisplay === UNKNOWN_VALUE ? (
              apyDisplay
            ) : (
              `${apyDisplay}%`
            )
          }
          valueClassName={apyDisplay === UNKNOWN_VALUE ? undefined : "text-trade-up"}
          hint={tiles?.apyHint}
        />
      </VelordsStats>

      <div className="grid grid-cols-1 gap-6 @5xl:grid-cols-5">
        <div className="flex min-w-0 flex-col gap-6 @5xl:col-span-3">
          <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
            <VeLordsRewardsChart
              selectedPeriod={selectedPeriod}
              rewards={poolData}
              onTimePeriodChange={handleTimePeriodChange}
              isLoading={poolQuery.isLoading}
              isError={poolQuery.isError}
            />
          </Suspense>

          <Tabs
            value={selectedView}
            onValueChange={handleViewChange}
            className="gap-4"
          >
            <TabsList>
              <TabsTrigger value="breakdown">Breakdown</TabsTrigger>
              <TabsTrigger value="trends">Trends</TabsTrigger>
            </TabsList>
            <TabsContent value="breakdown">
              <div className="@container">
                <div className="grid grid-cols-1 gap-6 @3xl:grid-cols-2">
                  <VelordsSourceBreakdown
                    data={rewardsSeriesQuery.data?.sources ?? []}
                    isLoading={rewardsSeriesQuery.isLoading}
                    isError={rewardsSeriesQuery.isError}
                    addressUrl={sourceAddressUrl}
                    filterLabel={filterLabel}
                    onClearFilter={handleClearSourceFilter}
                  />
                  <VelordsLockActivity
                    data={lockActivityQuery.data?.weekly ?? []}
                    isLoading={lockActivityQuery.isLoading}
                    isError={lockActivityQuery.isError}
                  />
                </div>
              </div>
            </TabsContent>
            <TabsContent value="trends">
              <Suspense
                fallback={<Skeleton className="h-160 w-full rounded-xl" />}
              >
                <VelordsTrendsPanel
                  pool={poolData}
                  period={selectedPeriod}
                  rewardsWeekly={rewardsSeriesQuery.data?.weekly ?? []}
                  lockWeekly={lockActivityQuery.data?.weekly ?? []}
                  poolStatus={poolQuery}
                  burnStatus={rewardsSeriesQuery}
                  lockStatus={lockActivityQuery}
                  sourceFilter={filterLabel}
                  onClearSourceFilter={handleClearSourceFilter}
                />
              </Suspense>
            </TabsContent>
          </Tabs>
        </div>

        <div className="order-first flex min-w-0 flex-col gap-6 @5xl:order-none @5xl:col-span-2">
          <VelordsPosition
            balance={userBalance}
            sharePercent={userSharePercent ? `${userSharePercent}%` : undefined}
            locked={userLocked?.amount}
            unlockDate={
              userLocked?.unlockTime
                ? new Date(userLocked.unlockTime * 1000).toLocaleDateString()
                : undefined
            }
            rewards={rewards}
          />
          <Suspense fallback={<Skeleton className="h-80 w-full rounded-xl" />}>
            <StakeLords />
          </Suspense>
          {address && (
            <Suspense
              fallback={<Skeleton className="h-56 w-full rounded-xl" />}
            >
              <VelordsRewards />
            </Suspense>
          )}
        </div>
      </div>
    </PageContainer>
  );
}
