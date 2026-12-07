import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * A group of veLords MetricCard tiles, laid out by what the page container holds (the side panel
 * takes 256px of the viewport). The staking totals are three tiles, so they stay on one row of
 * three; the four reward tiles are 2 × 2, then one row of four once the container is wide.
 * Neither group leaves a tile alone on a row.
 */
const layouts = {
  totals: "grid-cols-3",
  rewards: "grid-cols-2 @2xl:grid-cols-4",
} as const;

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
