"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Clock,
  Heart,
  Plus,
  Scale,
  Sparkles,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CategoryIcon } from "@/components/category-icon";
import { ProductCard } from "@/components/product-card";
import { AddProductModal } from "@/components/add-product-modal";
import { CATEGORIES } from "@/lib/categories";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  addCustomProduct,
  getCompareQueue,
  getCustomProducts,
  getRecentlyViewed,
  getShoppingHistory,
  getWishlist,
  toggleCompareQueue,
  toggleWishlistItem,
} from "@/lib/storage";
import type { Product, ShoppingSession, WishlistItem } from "@/types/shopwise";

export default function DashboardPage() {
  const router = useRouter();
  const [prompt, setPrompt] = useState("");
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [history, setHistory] = useState<ShoppingSession[]>([]);
  const [recent, setRecent] = useState<Product[]>([]);
  const [customCount, setCustomCount] = useState(0);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [addOpen, setAddOpen] = useState(false);

  useEffect(() => {
    setWishlist(getWishlist());
    setHistory(getShoppingHistory());
    setRecent(getRecentlyViewed());
    setCustomCount(getCustomProducts().length);
    setCompareIds(getCompareQueue());
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) {
      router.push("/shop");
      return;
    }
    router.push(`/shop?q=${encodeURIComponent(prompt.trim())}`);
  };

  const handleToggleWish = (p: Product) => {
    const next = toggleWishlistItem(p);
    setWishlist(next);
    toast.success(
      next.some((i) => i.productId === p.id)
        ? `Saved "${p.name}" to wishlist`
        : `Removed "${p.name}" from wishlist`
    );
  };

  const handleToggleCompare = (p: Product) => {
    const res = toggleCompareQueue(p.id);
    if (res.limitReached) {
      toast.error("You can compare up to 5 products at a time.");
      return;
    }
    setCompareIds(res.queue);
    toast.success(res.added ? `Added "${p.name}" to compare` : `Removed from compare`);
  };

  const wishlistTotal = wishlist.reduce((acc, i) => acc + (i.product.price ?? 0), 0);

  return (
    <AppShell
      title="Welcome back"
      subtitle="Your private AI shopping workspace. Ask naturally, evaluate products honestly, and save research locally."
      actions={
        <>
          <Button variant="outline" size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" />
            Add Product / URL
          </Button>
          <Link href="/shop">
            <Button size="sm">
              <Sparkles className="h-4 w-4" />
              New AI Search
            </Button>
          </Link>
        </>
      }
    >
      {/* Hero Prompt Bar */}
      <Card className="mb-6 overflow-hidden border-blue-200/70 bg-gradient-to-br from-blue-50/70 via-surface to-violet-50/70 dark:border-blue-900/50 dark:from-blue-950/30 dark:to-violet-950/30">
        <CardContent className="p-5 sm:p-6">
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 dark:text-blue-300">
            <Sparkles className="h-3.5 w-3.5" />
            AI Personal Shopping Assistant
          </div>
          <form onSubmit={handleSubmit} className="mt-3 flex flex-col gap-3 sm:flex-row">
            <input
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder='Try: "I need a laptop for Python and AI development under ₹75,000 with 16GB RAM"'
              className="flex-1 rounded-xl border border-border bg-surface px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
            />
            <Button type="submit" size="lg" className="sm:px-6">
              Research Now
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
          <div className="mt-3 flex flex-wrap gap-2">
            {[
              "Laptop for AI dev under ₹75,000",
              "Camera smartphone under ₹25,000",
              "ANC headphones under ₹15,000",
            ].map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => router.push(`/shop?q=${encodeURIComponent(chip)}`)}
                className="rounded-full border border-border bg-surface px-3 py-1 text-[11px] font-medium text-muted-foreground hover:border-blue-400 hover:text-foreground transition-colors cursor-pointer"
              >
                {chip}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Stats Overview */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Saved Wishlist</p>
              <p className="mt-1 text-2xl font-bold tabular-nums">{wishlist.length}</p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400">
              <Heart className="h-5 w-5" />
            </span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Shopping Sessions</p>
              <p className="mt-1 text-2xl font-bold tabular-nums">{history.length}</p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400">
              <Clock className="h-5 w-5" />
            </span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Compare Queue</p>
              <p className="mt-1 text-2xl font-bold tabular-nums">{compareIds.length}/5</p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-950/50 dark:text-violet-400">
              <Scale className="h-5 w-5" />
            </span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                {wishlistTotal > 0 ? "Wishlist Est. Total" : "User-Added Items"}
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums">
                {wishlistTotal > 0 ? formatCurrency(wishlistTotal, "INR") : customCount}
              </p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
              <Wallet className="h-5 w-5" />
            </span>
          </CardContent>
        </Card>
      </div>

      {/* Popular Categories */}
      <section className="mb-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-bold">Popular Categories</h2>
          <Link href="/discover" className="text-xs font-medium text-blue-600 hover:underline">
            View all
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {CATEGORIES.slice(0, 6).map((c) => (
            <Link
              key={c.id}
              href={`/discover?category=${c.id}`}
              className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-surface p-4 text-center hover:border-blue-400 hover:shadow-sm transition-all"
            >
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${c.accent}`}>
                <CategoryIcon name={c.iconName} className="h-4.5 w-4.5" />
              </span>
              <span className="text-xs font-semibold">{c.shortName}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Two-column: Recent Sessions + Saved Products */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold">Recent Shopping Sessions</h2>
            <Link href="/history" className="text-xs font-medium text-blue-600 hover:underline">
              Full history
            </Link>
          </div>
          {history.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-center">
                <p className="text-sm font-medium text-foreground">No shopping sessions yet</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Start a conversation with the AI Shopping Assistant to save structured searches here.
                </p>
                <Link href="/shop" className="mt-4 inline-block">
                  <Button size="sm">Start First Search</Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {history.slice(0, 4).map((session) => (
                <Link
                  key={session.id}
                  href={`/shop?session=${session.id}`}
                  className="block rounded-2xl border border-border bg-surface p-4 hover:border-blue-300 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold line-clamp-1">{session.title}</p>
                    {session.usedDemoData && <Badge variant="warning">Demo</Badge>}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground line-clamp-1">
                    {session.query}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>{session.recommendations.length} recommendation(s)</span>
                    <span>{formatDate(session.createdAt)}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold">Saved Products</h2>
            <Link href="/wishlist" className="text-xs font-medium text-blue-600 hover:underline">
              Open wishlist
            </Link>
          </div>
          {wishlist.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-center">
                <p className="text-sm font-medium text-foreground">Your wishlist is empty</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Save products from Discover or AI recommendations to add notes and compare them later.
                </p>
                <Link href="/discover" className="mt-4 inline-block">
                  <Button variant="outline" size="sm">
                    Browse Products
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {wishlist.slice(0, 2).map((item) => (
                <ProductCard
                  key={item.productId}
                  product={item.product}
                  inWishlist
                  inCompare={compareIds.includes(item.productId)}
                  onToggleWishlist={handleToggleWish}
                  onToggleCompare={handleToggleCompare}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Recently Viewed */}
      {recent.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-base font-bold">Recently Viewed</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {recent.slice(0, 4).map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                inWishlist={wishlist.some((i) => i.productId === p.id)}
                inCompare={compareIds.includes(p.id)}
                onToggleWishlist={handleToggleWish}
                onToggleCompare={handleToggleCompare}
              />
            ))}
          </div>
        </section>
      )}

      <AddProductModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSave={(p) => {
          addCustomProduct(p);
          setCustomCount(getCustomProducts().length);
        }}
      />
    </AppShell>
  );
}
