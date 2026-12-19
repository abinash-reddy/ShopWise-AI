"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Heart, Scale, Trash2, ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SourceBadge } from "@/components/source-badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  getWishlist,
  removeWishlistItem,
  setCompareQueue,
  updateWishlistItem,
} from "@/lib/storage";
import type { WishlistItem } from "@/types/shopwise";

export default function WishlistPage() {
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [folderFilter, setFolderFilter] = useState("all");

  useEffect(() => {
    setItems(getWishlist());
  }, []);

  const folders = useMemo(() => {
    return Array.from(new Set(["Saved", "Shortlist", "Gift Ideas", ...items.map((i) => i.folder)]));
  }, [items]);

  const visible = folderFilter === "all" ? items : items.filter((i) => i.folder === folderFilter);

  const handleCompareAll = () => {
    const ids = visible.slice(0, 5).map((i) => i.productId);
    if (ids.length < 2) {
      toast.error("Save at least 2 products to compare them.");
      return;
    }
    setCompareQueue(ids);
    toast.success(`Loaded ${ids.length} saved product(s) into Compare.`);
  };

  return (
    <AppShell
      title="Wishlist"
      subtitle="Save, annotate, and organize products you are researching. Stored privately in your browser."
      actions={
        visible.length >= 2 ? (
          <Link href="/compare" onClick={handleCompareAll}>
            <Button size="sm">
              <Scale className="h-4 w-4" />
              Compare Saved ({Math.min(visible.length, 5)})
            </Button>
          </Link>
        ) : undefined
      }
    >
      {items.length > 0 && (
        <div className="mb-5 flex flex-wrap gap-2">
          <button
            onClick={() => setFolderFilter("all")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
              folderFilter === "all"
                ? "bg-gradient-to-r from-blue-600 to-violet-600 text-white"
                : "border border-border bg-surface hover:bg-surface-muted"
            }`}
          >
            All ({items.length})
          </button>
          {folders.map((f) => (
            <button
              key={f}
              onClick={() => setFolderFilter(f)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                folderFilter === f
                  ? "bg-gradient-to-r from-blue-600 to-violet-600 text-white"
                  : "border border-border bg-surface hover:bg-surface-muted"
              }`}
            >
              {f} ({items.filter((i) => i.folder === f).length})
            </button>
          ))}
        </div>
      )}

      {visible.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-500 dark:bg-rose-950/40">
              <Heart className="h-6 w-6" />
            </span>
            <h3 className="mt-4 text-base font-bold">No saved products here yet</h3>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Click the heart icon on any product in Discover or the AI Shopping Assistant to keep notes and compare later.
            </p>
            <Link href="/discover" className="mt-4 inline-block">
              <Button size="sm">Discover Products</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {visible.map((item) => (
            <Card key={item.productId} className="overflow-hidden">
              <CardContent className="p-4 flex gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.product.imageUrl}
                  alt={item.product.name}
                  className="h-24 w-28 shrink-0 rounded-xl object-cover bg-surface-muted"
                />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <SourceBadge sourceType={item.product.sourceType} isDemo={item.product.isDemo} />
                      <Link
                        href={`/product/${item.productId}`}
                        className="mt-1 block truncate text-sm font-bold hover:text-blue-600"
                      >
                        {item.product.name}
                      </Link>
                      <p className="text-sm font-bold tabular-nums">
                        {formatCurrency(item.product.price, item.product.currency)}
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setItems(removeWishlistItem(item.productId));
                        toast.info("Removed from wishlist.");
                      }}
                      className="rounded-lg p-1.5 text-muted-foreground hover:bg-surface-muted hover:text-rose-600 cursor-pointer"
                      aria-label="Remove item"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex gap-2">
                    <select
                      value={item.folder}
                      onChange={(e) => {
                        setItems(updateWishlistItem(item.productId, { folder: e.target.value }));
                      }}
                      className="h-8 rounded-lg border border-border bg-surface px-2 text-xs"
                    >
                      {folders.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                    <Input
                      value={item.notes}
                      onChange={(e) => {
                        setItems(updateWishlistItem(item.productId, { notes: e.target.value }));
                      }}
                      placeholder="Add personal note..."
                      className="h-8 text-xs"
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1">
                    <span>Saved {formatDate(item.addedAt)}</span>
                    <Link
                      href={`/product/${item.productId}`}
                      className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline"
                    >
                      Details <ArrowUpRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </AppShell>
  );
}
