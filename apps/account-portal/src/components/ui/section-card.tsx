import type { ReactNode } from "react";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/utils/utils";

export interface SectionCardProps {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  footer?: ReactNode;
  children?: ReactNode;
  className?: string;
  headerClassName?: string;
  contentClassName?: string;
}

/** A titled page section built on Card: brass Realms Letterpress SC title, optional action and footer. */
export function SectionCard({
  title,
  description,
  action,
  footer,
  children,
  className,
  headerClassName,
  contentClassName,
}: SectionCardProps) {
  return (
    <Card className={cn("flex flex-col", className)}>
      <CardHeader className={cn("pb-4", headerClassName)}>
        <div className="min-w-0 space-y-1">
          <CardTitle role="heading" aria-level={2}>
            {title}
          </CardTitle>
          {description ? <CardDescription>{description}</CardDescription> : null}
        </div>
        {action ? <CardAction>{action}</CardAction> : null}
      </CardHeader>
      {children !== undefined ? (
        <CardContent className={cn("flex-1", contentClassName)}>
          {children}
        </CardContent>
      ) : null}
      {footer ? (
        <CardFooter className="flex-col gap-2 sm:flex-row">{footer}</CardFooter>
      ) : null}
    </Card>
  );
}
