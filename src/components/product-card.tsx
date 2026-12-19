"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Heart, Scale, Star, ArrowUpRight, ShieldCheck } from "lucide-react";
import type { Product } from "@/types/shopwise";
import { cn, formatCurrency } from "@/lib/utils";
import { SourceBadge } from "@/components/source-badge";
import { Button } from "@/components/ui/button";

export function ProductCard({
  product,
  inWishlist = false,
  inCompare = false,
  onToggleWishlist,
  onToggleCompare,
  highlightBadge,
  scoreTotal,
}: {
  product: Product;
  inWishlist?: boolean;
  inCompare?: boolean;
  onToggleWishlist?: (p: Product) => void;
  onToggleCompare?: (p: Product) => void;
  highlightBadge?: string;
  scoreTotal?: number;
}) {
  const topSpecs = Object.entries(product.specs).slice(0, 3);

  return (
    <motion.article
      whileHover={{ y: -3 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface card-elevated transition-colors duration-200 hover:border-blue-300/80 dark:hover:border-blue-700/70"
    >
      <Link href={`/product/${product.id}`} className="relative block aspect-[16/10] w-full overflow-hidden bg-surface-muted">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.imageUrl}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/35 via-transparent to-transparent opacity-60 transition-opacity duration-300 group-hover:opacity-80" />

        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          <SourceBadge sourceType={product.sourceType} isDemo={product.isDemo} />
          {highlightBadge && (
            <span className="rounded-full bg-gradient-to-r from-blue-600 to-violet-600 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-white shadow-sm">
              {highlightBadge}
            </span>
          )}
        </div>

        {typeof scoreTotal === "number" && (
          <div className="absolute right-3 top-3 rounded-xl border border-white/30 glass-surface px-2.5 py-1 text-center shadow-sm">
            <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground leading-none">
              Match
            </div>
            <div className="mt-0.5 text-sm font-extrabold text-blue-600 dark:text-blue-400 tabular-nums leading-none">
              {scoreTotal}
            </div>
          </div>
        )}

        {product.rating !== null && (
          <div className="absolute bottom-2.5 right-3 inline-flex items-center gap-1 rounded-full bg-slate-950/75 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm tabular-nums">
            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
            {product.rating.toFixed(1)}
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground truncate">
            {product.brand}
          </p>
          {product.warranty && (
            <span
              className="inline-flex shrink-0 items-center gap-1 text-[10px] font-medium text-emerald-700 dark:text-emerald-400"
              title={product.warranty}
            >
              <ShieldCheck className="h-3 w-3" />
              Warranty
            </span>
          )}
        </div>

        <Link
          href={`/product/${product.id}`}
          className="mt-1 line-clamp-1 font-display text-[15px] font-bold text-foreground transition-colors hover:text-blue-600 dark:hover:text-blue-400"
        >
          {product.name}
        </Link>

        <div className="mt-2 flex items-baseline gap-2">
          <span className="font-display text-lg font-extrabold tracking-tight text-foreground tabular-nums">
            {formatCurrency(product.price, product.currency)}
          </span>
          {product.reviewCount !== null && (
            <span className="text-[11px] text-muted-foreground tabular-nums">
              {product.reviewCount} reviews{product.isDemo ? " · demo" : ""}
            </span>
          )}
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {topSpecs.map(([k, v]) => (
            <span
              key={k}
              className="inline-flex max-w-full truncate rounded-lg border border-border/70 bg-surface-muted/80 px-2 py-1 text-[11px] text-muted-foreground"
              title={`${k}: ${v}`}
            >
              <strong className="mr-1 font-semibold text-foreground">{k}:</strong>
              <span className="truncate">{v}</span>
            </span>
          ))}
        </div>

        <div className="mt-auto flex items-center gap-2 border-t border-border/60 pt-3.5 mt-4">
          <Link href={`/product/${product.id}`} className="flex-1">
            <Button variant="outline" size="sm" className="w-full justify-center group/btn">
              View Details
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
            </Button>
          </Link>
          {onToggleCompare && (
            <Button
              variant={inCompare ? "secondary" : "outline"}
              size="icon"
              className={cn(
                "h-8 w-8 rounded-lg",
                inCompare && "ring-1 ring-blue-500/40 text-blue-600 dark:text-blue-300"
              )}
              onClick={() => onToggleCompare(product)}
              title={inCompare ? "Remove from compare" : "Add to compare"}
              aria-label={inCompare ? "Remove from compare" : "Add to compare"}
            >
              <Scale className="h-3.5 w-3.5" />
            </Button>
          )}
          {onToggleWishlist && (
            <Button
              variant={inWishlist ? "secondary" : "outline"}
              size="icon"
              className="h-8 w-8 rounded-lg"
              onClick={() => onToggleWishlist(product)}
              title={inWishlist ? "Remove from wishlist" : "Save to wishlist"}
              aria-label={inWishlist ? "Remove from wishlist" : "Save to wishlist"}
            >
              <Heart
                className={cn(
                  "h-3.5 w-3.5 transition-transform active:scale-125",
                  inWishlist && "fill-rose-500 text-rose-500"
                )}
              />
            </Button>
          )}
        </div>
      </div>
    </motion.article>
  );
}
