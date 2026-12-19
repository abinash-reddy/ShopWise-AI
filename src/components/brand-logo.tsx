import Link from "next/link";
import { Tag } from "lucide-react";
import { cn } from "@/lib/utils";

export function BrandLogo({
  href = "/",
  className,
  showTagline = false,
  inverted = false,
}: {
  href?: string;
  className?: string;
  showTagline?: boolean;
  inverted?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn("inline-flex items-center gap-2.5 rounded-[10px]", className)}
    >
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-marigold text-ink">
        <Tag className="h-4 w-4" strokeWidth={2.4} />
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-display text-[17px] font-bold tracking-tight",
            inverted ? "text-white" : "text-foreground"
          )}
        >
          ShopWise
        </span>
        {showTagline && (
          <span
            className={cn(
              "mt-0.5 text-[11px] font-normal",
              inverted ? "text-mist-dark" : "text-muted-foreground"
            )}
          >
            Personal shopping assistant
          </span>
        )}
      </span>
    </Link>
  );
}
