import { Button } from "@/components/ui/button";
import { cn } from "@/utils/utils";

/** The card shown in place of content whose read failed. */
export function LoadFailed({
  message,
  onRetry,
  className,
}: {
  message: string;
  onRetry: () => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "bg-card border-border flex flex-col items-center gap-3 rounded-lg border px-4 py-8 text-center",
        className,
      )}
    >
      <p role="alert" className="text-muted-foreground text-sm">
        {message}
      </p>
      <Button variant="outline" size="sm" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
