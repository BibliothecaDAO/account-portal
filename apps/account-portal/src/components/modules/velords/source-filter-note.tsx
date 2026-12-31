import { Button } from "@/components/ui/button";

/** Said on every burn-routed card while `source` filters it, since the chart and tiles are not filtered. */
export function SourceFilterNote({
  label,
  onClear,
}: {
  label: string;
  onClear?: () => void;
}) {
  return (
    <p className="text-muted-foreground text-sm">
      Filtered to {label}. The chart and tiles show all pool rewards.{" "}
      <Button
        variant="link"
        size="sm"
        className="h-auto min-h-6 px-1 py-0.5 align-baseline"
        onClick={onClear}
      >
        Clear filter
      </Button>
    </p>
  );
}
