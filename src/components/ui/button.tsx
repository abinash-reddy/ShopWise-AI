import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] text-[14px] font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marigold disabled:pointer-events-none disabled:opacity-50 cursor-pointer active:scale-[0.97]",
  {
    variants: {
      variant: {
        default:
          "bg-marigold text-ink font-semibold hover:brightness-95",
        solid:
          "bg-midnight text-white hover:bg-midnight-2 dark:bg-marigold dark:text-ink dark:font-semibold dark:hover:brightness-95",
        outline:
          "border border-line bg-surface text-foreground hover:border-foreground/40 hover:bg-surface-muted",
        ghost:
          "text-muted-foreground hover:text-foreground hover:bg-surface-muted",
        secondary:
          "bg-surface-muted text-foreground border border-line hover:border-foreground/30",
        danger:
          "bg-chilli text-ink font-semibold hover:brightness-95",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 px-3 text-[13px]",
        lg: "h-12 px-5 text-[15px]",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
);
Button.displayName = "Button";
