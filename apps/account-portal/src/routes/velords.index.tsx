import { lazy, Suspense } from "react";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { VelordsLockActivity } from "@/components/modules/velords/lock-activity";
import { VelordsSourceBreakdown } from "@/components/modules/velords/source-breakdown";
import { VelordsPosition } from "@/components/modules/velords/velords-position";
import {
  MetricValueSkeleton,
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
  estimatedWeeklyRewards,
  fourWeekRewardsWei,
  lastWeekRewardsWei,
  trailingApyPercent,
} from "@/lib/velords-pool";
import {
  buildVelordsSummary,
  formatTvlDisplay,
  knownOrUnknown,
  parseVelordsView,
  UNKNOWN_VALUE,
} from "@/lib/velords-utils";
import { seo } from "@/utils/seo";
import { formatNumber } from "@/utils/utils";
import { useAccount, useExplorer } from "@starknet-start/react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Copy, Link2 } from "lucide-react";
import { formatUnits } from "viem";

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

function formatWeiAmount(
  value?: bigint,
  maximumFractionDigits = 0,
): string | undefined {
  if (value === undefined) return undefined;
  return formatNumber(
    Number(formatUnits(value, 18)),
    maximumFractionDigits,
  );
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
    userSharePercent,
    userLocked,
    isTotalSupplyError,
    isLordsLockedError,
  } = velordsData;
  const sourceAddressUrl = (sender: string) => explorer.contract(sender);

  const poolWeeks = poolQuery.data?.weeks;
  const apyPercent = poolWeeks ? trailingApyPercent(poolWeeks) : undefined;
  const estimatedRewards = poolWeeks
    ? estimatedWeeklyRewards(poolWeeks, userSharePercent)
    : undefined;

  const rewardsLastWeek = knownOrUnknown(
    poolWeeks ? formatWeiAmount(lastWeekRewardsWei(poolWeeks)) : undefined,
    poolQuery.isLoading,
  );
  const rewards4Weeks = knownOrUnknown(
    poolWeeks ? formatWeiAmount(fourWeekRewardsWei(poolWeeks)) : undefined,
    poolQuery.isLoading,
  );
  const apyDisplay = knownOrUnknown(
    apyPercent === undefined ? undefined : formatNumber(apyPercent, 2),
    poolQuery.isLoading,
  );
  const tvlDisplay = formatTvlDisplay(tvl, isTVLLoading);

  const handleTimePeriodChange = (period: VelordsPeriod) => {
    void navigate({
      search: (prev) => ({
        ...prev,
        period,
      }),
    });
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
    } catch (error) {
      toast({
        variant: "destructive",
        description:
          error instanceof Error ? error.message : "Unable to copy link.",
      });
    }
  };

  const handleCopySummary = async () => {
    const summary = buildVelordsSummary({
      period: selectedPeriod,
      tvl: tvlDisplay,
      lordsLocked,
      rewards4Weeks,
      apyPercent: apyDisplay,
      date: new Date().toISOString().slice(0, 10),
    });

    try {
      await navigator.clipboard.writeText(summary);
      toast({ description: "veLords summary copied." });
    } catch (error) {
      toast({
        variant: "destructive",
        description:
          error instanceof Error ? error.message : "Unable to copy summary.",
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

      <VelordsStats>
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
        <MetricCard compact label="TVL" value={tvlDisplay ?? <MetricValueSkeleton />} />
        <MetricCard
          compact
          label="Rewards · last week (LORDS)"
          value={rewardsLastWeek ?? <MetricValueSkeleton />}
        />
        <MetricCard
          compact
          label="Rewards · 4 weeks (LORDS)"
          value={rewards4Weeks ?? <MetricValueSkeleton />}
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
        />
      </VelordsStats>

      <div className="grid grid-cols-1 gap-6 @5xl:grid-cols-5">
        <div className="flex min-w-0 flex-col gap-6 @5xl:col-span-3">
          <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
            <VeLordsRewardsChart
              selectedPeriod={selectedPeriod}
              weeks={poolWeeks}
              onTimePeriodChange={handleTimePeriodChange}
              isLoading={poolQuery.isLoading}
              errorMessage={
                poolQuery.error instanceof Error
                  ? poolQuery.error.message
                  : undefined
              }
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
                    addressUrl={sourceAddressUrl}
                  />
                  <VelordsLockActivity
                    data={lockActivityQuery.data?.weekly ?? []}
                    isLoading={lockActivityQuery.isLoading}
                  />
                </div>
              </div>
            </TabsContent>
            <TabsContent value="trends">
              <Suspense
                fallback={<Skeleton className="h-160 w-full rounded-xl" />}
              >
                <VelordsTrendsPanel
                  rewardsWeekly={rewardsSeriesQuery.data?.weekly ?? []}
                  lockWeekly={lockActivityQuery.data?.weekly ?? []}
                  isRewardsLoading={rewardsSeriesQuery.isLoading}
                  isLocksLoading={lockActivityQuery.isLoading}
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
            estimatedWeeklyRewards={
              estimatedRewards !== undefined
                ? `~${formatNumber(estimatedRewards, 2)} LORDS`
                : undefined
            }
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
