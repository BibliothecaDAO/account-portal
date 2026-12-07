import type { ReactNode } from "react";
import { SectionCard } from "@/components/ui/section-card";
import type { PersonalRewards } from "@/lib/velords-pool";

export interface VelordsPositionProps {
  balance?: ReactNode;
  sharePercent?: ReactNode;
  locked?: ReactNode;
  unlockDate?: ReactNode;
  /** The wallet's share of the latest final week, from `personalRewards`. */
  rewards?: PersonalRewards;
}

function Row({
  label,
  title,
  children,
  detail,
}: {
  label: string;
  title?: string;
  children: ReactNode;
  detail?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
      <dt className="realm-label">{label}</dt>
      <dd className="min-w-0 text-right" title={title}>
        <div className="realm-stat truncate text-sm font-semibold">
          {children ?? <span className="text-muted-foreground">—</span>}
        </div>
        {detail ? (
          <div className="text-muted-foreground text-xs">{detail}</div>
        ) : null}
      </dd>
    </div>
  );
}

/** The connected wallet's veLORDS lock summary. Missing values render "—". */
export function VelordsPosition({
  balance,
  sharePercent,
  locked,
  unlockDate,
  rewards,
}: VelordsPositionProps) {
  const rewardsTitle =
    rewards?.range && rewards.allocationLords
      ? `${rewards.range}: ${rewards.allocationLords} LORDS × your veLords ÷ total veLords today`
      : undefined;

  return (
    <SectionCard
      title="Your position"
      description="Your lock and your share of pool rewards."
    >
      <dl className="divide-border divide-y">
        <Row label="veLords balance">{balance}</Row>
        <Row label="Supply share">{sharePercent}</Row>
        <Row label="Locked LORDS">{locked}</Row>
        <Row label="Unlocks">{unlockDate}</Row>
        <Row
          label="Last final week at your share"
          title={rewardsTitle}
          detail={rewards?.value ? rewards.range : undefined}
        >
          {rewards?.value}
        </Row>
      </dl>
    </SectionCard>
  );
}
