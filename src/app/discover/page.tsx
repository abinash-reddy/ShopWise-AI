"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FlaskConical, Plus, Scale, Search, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ProductCard } from "@/components/product-card";
import { CategoryIcon } from "@/components/category-icon";
import { AddProductModal } from "@/components/add-product-modal";
import { CATEGORIES, getCategoryMeta } from "@/lib/categories";
import { formatCurrency } from "@/lib/utils";
import {
  addCustomProduct,
  getAllAvailableProducts,
  getCompareQueue,
  getSettings,
  getWishlist,
  toggleCompareQueue,
  toggleWishlistItem,
} from "@/lib/storage";
import type { Product } from "@/types/shopwise";

function DiscoverContent() {
  const searchParams = useSearchParams();
  const initialCat = searchParams.get("category") ?? "all";

  const [products, setProducts] = useState<Product[]>([]);
  const [includeDemo, setIncludeDemo] = useState(true);
  const [category, setCategory] = useState(initialCat);
  const [search, setSearch] = useState("");
  const [maxBudget, setMaxBudget] = useState<number>(150000);
  const [brandFilter, setBrandFilter] = useState("all");
  const [specFilters, setSpecFilters] = useState<Record<string, string>>({});
  const [sortBy, setSortBy] = useState<"relevance" | "price-asc" | "price-desc" | "rating">("relevance");
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [addOpen, setAddOpen] = useState(false);

  const reload = (demoFlag: boolean) => {
    setProducts(getAllAvailableProducts(demoFlag));
  };

  useEffect(() => {
    const s = getSettings();
    setIncludeDemo(s.demoModeEnabled);
    reload(s.demoModeEnabled);
    setWishlistIds(getWishlist().map((i) => i.productId));
    setCompareIds(getCompareQueue());
  }, []);

  useEffect(() => {
    setCategory(initialCat);
    setSpecFilters({});
    setBrandFilter("all");
  }, [initialCat]);

  const activeCategoryMeta = category !== "all" ? getCategoryMeta(category) : undefined;

  const categoryProducts = useMemo(() => {
    return category === "all" ? products : products.filter((p) => p.category === category);
  }, [category, products]);

  const brands = useMemo(() => {
    return Array.from(new Set(categoryProducts.map((p) => p.brand))).sort();
  }, [categoryProducts]);

  // Dynamic category-specific filter options
  const dynamicSpecOptions = useMemo(() => {
    if (!activeCategoryMeta) return [];
    return activeCategoryMeta.filters
      .map((f) => {
        const vals = new Set<string>();
        for (const p of categoryProducts) {
          for (const [k, v] of Object.entries(p.specs)) {
            if (f.specKeys.some((sk) => k.toLowerCase().includes(sk.toLowerCase()))) {
              vals.add(v);
            }
          }
        }
        return { ...f, options: Array.from(vals) };
      })
      .filter((f) => f.options.length > 0);
  }, [activeCategoryMeta, categoryProducts]);

  const filtered = useMemo(() => {
    let list = categoryProducts;

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          Object.values(p.specs).some((v) => v.toLowerCase().includes(q))
      );
    }

    if (brandFilter !== "all") {
      list = list.filter((p) => p.brand === brandFilter);
    }

    list = list.filter((p) => p.price === null || p.price <= maxBudget);

    for (const [filterKey, selectedVal] of Object.entries(specFilters)) {
      if (!selectedVal || selectedVal === "all") continue;
      const def = activeCategoryMeta?.filters.find((f) => f.key === filterKey);
      if (!def) continue;
      list = list.filter((p) =>
        Object.entries(p.specs).some(
          ([k, v]) =>
            def.specKeys.some((sk) => k.toLowerCase().includes(sk.toLowerCase())) &&
            v === selectedVal
        )
      );
    }

    const sorted = [...list];
    if (sortBy === "price-asc") {
      sorted.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
    } else if (sortBy === "price-desc") {
      sorted.sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
    } else if (sortBy === "rating") {
      sorted.sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1));
    }
    return sorted;
  }, [activeCategoryMeta, brandFilter, categoryProducts, maxBudget, search, sortBy, specFilters]);

  const handleToggleWishlist = (p: Product) => {
    const next = toggleWishlistItem(p);
    setWishlistIds(next.map((i) => i.productId));
    toast.success(
      next.some((i) => i.productId === p.id)
        ? `Saved "${p.name}" to wishlist`
        : `Removed "${p.name}" from wishlist`
    );
  };

  const handleToggleCompare = (p: Product) => {
    const res = toggleCompareQueue(p.id);
    if (res.limitReached) {
      toast.error("You can compare up to 5 products.");
      return;
    }
    setCompareIds(res.queue);
    toast.success(res.added ? `Added "${p.name}" to compare` : `Removed from compare`);
  };

  return (
    <AppShell
      title="Discover Products"
      subtitle="Explore categories with tailored specification filters. Demo entries are always clearly labeled and separated from your added URLs."
      actions={
        <>
          <Button
            variant={includeDemo ? "secondary" : "outline"}
            size="sm"
            onClick={() => {
              const next = !includeDemo;
              setIncludeDemo(next);
              reload(next);
            }}
          >
            <FlaskConical className="h-3.5 w-3.5" />
            Demo Data: {includeDemo ? "ON" : "OFF"}
          </Button>
          {compareIds.length >= 2 && (
            <Link href="/compare">
              <Button variant="solid" size="sm">
                <Scale className="h-3.5 w-3.5" />
                Compare ({compareIds.length})
              </Button>
            </Link>
          )}
          <Button size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" />
            Add URL / Product
          </Button>
        </>
      }
    >
      {/* Category Pills */}
      <div id="categories" className="mb-6 flex gap-2 overflow-x-auto pb-2">
        <button
          onClick={() => {
            setCategory("all");
            setSpecFilters({});
            setBrandFilter("all");
          }}
          className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
            category === "all"
              ? "bg-gradient-to-r from-blue-600 to-violet-600 text-white"
              : "border border-border bg-surface text-foreground hover:bg-surface-muted"
          }`}
        >
          All Categories ({products.length})
        </button>
        {CATEGORIES.map((c) => {
          const active = category === c.id;
          return (
            <button
              key={c.id}
              onClick={() => {
                setCategory(c.id);
                setSpecFilters({});
                setBrandFilter("all");
              }}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? "bg-gradient-to-r from-blue-600 to-violet-600 text-white"
                  : "border border-border bg-surface text-foreground hover:bg-surface-muted"
              }`}
            >
              <CategoryIcon name={c.iconName} className="h-3.5 w-3.5" />
              {c.shortName}
            </button>
          );
        })}
      </div>

      {/* Filters Toolbar */}
      <Card className="mb-6">
        <CardContent className="p-4 space-y-4">
          <div className="grid gap-3 md:grid-cols-12 md:items-center">
            <div className="relative md:col-span-4">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products, brands, specs..."
                className="pl-9"
              />
            </div>

            <div className="md:col-span-3">
              <div className="flex justify-between text-[11px] font-medium mb-1">
                <span className="text-muted-foreground">Max Budget</span>
                <span className="tabular-nums font-bold">{formatCurrency(maxBudget, "INR")}</span>
              </div>
              <input
                type="range"
                min={500}
                max={150000}
                step={500}
                value={maxBudget}
                onChange={(e) => setMaxBudget(Number(e.target.value))}
                className="w-full accent-blue-600"
              />
            </div>

            <div className="md:col-span-2">
              <select
                value={brandFilter}
                onChange={(e) => setBrandFilter(e.target.value)}
                className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-xs font-medium"
              >
                <option value="all">All Brands</option>
                {brands.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-xs font-medium"
              >
                <option value="relevance">Sort: Default</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating">Rating: Highest First</option>
              </select>
            </div>
          </div>

          {/* Category-Specific Specification Filters */}
          {dynamicSpecOptions.length > 0 && (
            <div className="border-t border-border pt-3">
              <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
                <SlidersHorizontal className="h-3.5 w-3.5" />
                {activeCategoryMeta?.name} Specification Filters
              </div>
              <div className="flex flex-wrap gap-2">
                {dynamicSpecOptions.map((f) => (
                  <select
                    key={f.key}
                    value={specFilters[f.key] ?? "all"}
                    onChange={(e) =>
                      setSpecFilters((prev) => ({ ...prev, [f.key]: e.target.value }))
                    }
                    className="h-8 rounded-lg border border-border bg-surface-muted px-2.5 text-xs"
                  >
                    <option value="all">{f.label}: Any</option>
                    {f.options.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Results Header */}
      <div className="mb-4 flex items-center justify-between text-xs text-muted-foreground">
        <span>
          Showing <strong className="text-foreground">{filtered.length}</strong> product(s)
        </span>
        {includeDemo && (
          <Badge variant="warning">
            <FlaskConical className="h-3 w-3" />
            Includes clearly labeled Demo Data
          </Badge>
        )}
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center">
            <p className="text-base font-bold">No matching products found</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Try raising your budget slider, clearing category filters, enabling Demo Data, or adding a real product URL manually.
            </p>
            <div className="mt-4 flex justify-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setMaxBudget(150000)}>
                Reset Budget
              </Button>
              <Button size="sm" onClick={() => setAddOpen(true)}>
                <Plus className="h-4 w-4" />
                Add Product
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              inWishlist={wishlistIds.includes(p.id)}
              inCompare={compareIds.includes(p.id)}
              onToggleWishlist={handleToggleWishlist}
              onToggleCompare={handleToggleCompare}
            />
          ))}
        </div>
      )}

      <AddProductModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSave={(p) => {
          addCustomProduct(p);
          reload(includeDemo);
        }}
      />
    </AppShell>
  );
}

export default function DiscoverPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm text-muted-foreground">Loading catalog...</div>}>
      <DiscoverContent />
    </Suspense>
  );
}
