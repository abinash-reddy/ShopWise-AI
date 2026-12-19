import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-[4px] px-2 py-0.5 text-[12px] font-medium tracking-tight",
  {
    variants: {
      variant: {
        default: "bg-shelf text-ink border border-line",
        marigold: "bg-marigold text-marigold-ink font-semibold",
        deal: "bg-deal/10 text-deal",
        violet: "bg-shelf text-ink border border-line",
        success: "bg-deal/10 text-deal",
        warning: "bg-marigold/25 text-ink border border-marigold/50",
        danger: "bg-rose-50 text-rose-800 dark:bg-rose-950/50 dark:text-rose-200 border border-rose-200/70 dark:border-rose-800/60",
        outline: "border border-line text-slate bg-paper",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
