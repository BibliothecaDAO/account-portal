import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * A group of veLords MetricCard tiles, laid out by what the page container holds (the side panel
 * takes 256px of the viewport). Both groups are two columns on a narrow container. The staking
 * totals are three tiles, so on a narrow container the last one (`TOTALS_LAST_TILE`) takes the
 * whole row, and from `@md` the three share one. The four reward tiles are 2 × 2, then one row of
 * four from `@2xl`. No tile is left with an empty cell beside it.
 */
const layouts = {
  totals: "grid-cols-2 @md:grid-cols-3",
  rewards: "grid-cols-2 @2xl:grid-cols-4",
} as const;

/** Put on the third staking tile: full width while the totals are two columns. */
export const TOTALS_LAST_TILE = "col-span-2 @md:col-span-1";

export function VelordsStats({
  label,
  group,
  children,
}: {
  label: string;
  group: keyof typeof layouts;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={label}
      className={`grid gap-3 sm:gap-4 ${layouts[group]}`}
    >
      {children}
    </section>
  );
}

/** Value placeholder for a MetricCard whose data is still loading. */
export function MetricValueSkeleton() {
  return <Skeleton className="mt-1 h-7 w-20" />;
}
