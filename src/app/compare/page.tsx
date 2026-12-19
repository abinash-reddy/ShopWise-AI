"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  Bookmark,
  Loader2,
  Plus,
  Scale,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SourceBadge } from "@/components/source-badge";
import { formatCurrency, generateId } from "@/lib/utils";
import {
  findProductById,
  getAllAvailableProducts,
  getCompareQueue,
  getSettings,
  saveComparison,
  setCompareQueue,
} from "@/lib/storage";
import type { ComparisonResult, Product } from "@/types/shopwise";

export default function ComparePage() {
  const [selected, setSelected] = useState<Product[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [priority, setPriority] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<ComparisonResult | null>(null);

  useEffect(() => {
    const s = getSettings();
    const pool = getAllAvailableProducts(s.demoModeEnabled);
    setAllProducts(pool);
    const ids = getCompareQueue();
    const found = ids
      .map((id) => findProductById(id))
      .filter((p): p is Product => Boolean(p));
    setSelected(found);
  }, []);

  const addProduct = (id: string) => {
    if (!id) return;
    if (selected.some((p) => p.id === id)) return;
    if (selected.length >= 5) {
      toast.error("You can compare up to 5 products.");
      return;
    }
    const p = allProducts.find((item) => item.id === id);
    if (!p) return;
    const next = [...selected, p];
    setSelected(next);
    setCompareQueue(next.map((x) => x.id));
    setAnalysis(null);
  };

  const removeProduct = (id: string) => {
    const next = selected.filter((p) => p.id !== id);
    setSelected(next);
    setCompareQueue(next.map((x) => x.id));
    setAnalysis(null);
  };

  const allSpecKeys = useMemo(() => {
    const keys = new Set<string>();
    selected.forEach((p) => Object.keys(p.specs).forEach((k) => keys.add(k)));
    return Array.from(keys);
  }, [selected]);

  const chartData = useMemo(() => {
    return selected
      .filter((p) => p.price !== null)
      .map((p) => ({
        name: p.name.length > 18 ? p.name.slice(0, 18) + "…" : p.name,
        price: p.price ?? 0,
      }));
  }, [selected]);

  const runComparison = async () => {
    if (selected.length < 2) {
      toast.error("Select at least 2 products to compare.");
      return;
    }
    setAnalyzing(true);
    try {
      const res = await fetch("/api/compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          products: selected,
          requirements: priority.trim() || "Best overall balance of specs, warranty, and value",
        }),
      });
      const data = await res.json();
      setAnalysis(data);
    } catch {
      toast.error("Comparison analysis failed.");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSaveComparison = () => {
    if (selected.length < 2) return;
    saveComparison({
      id: generateId("cmp"),
      title: selected.map((p) => p.name.split(" ")[0]).join(" vs "),
      productIds: selected.map((p) => p.id),
      products: selected,
      summary: analysis?.summary,
      createdAt: new Date().toISOString(),
    });
    toast.success("Saved comparison to Shopping History.");
  };

  return (
    <AppShell
      title="Compare Products"
      subtitle="Compare 2 to 5 products side by side with clear specification differences, price charts, and honest missing-data warnings."
      actions={
        selected.length >= 2 ? (
          <Button variant="outline" size="sm" onClick={handleSaveComparison}>
            <Bookmark className="h-3.5 w-3.5" />
            Save Comparison
          </Button>
        ) : undefined
      }
    >
      {/* Selector Bar */}
      <Card className="mb-6">
        <CardContent className="p-4 flex flex-col gap-3 md:flex-row md:items-center">
          <div className="flex-1 flex items-center gap-2">
            <Plus className="h-4 w-4 text-muted-foreground shrink-0" />
            <select
              defaultValue=""
              onChange={(e) => {
                addProduct(e.target.value);
                e.target.value = "";
              }}
              className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm"
            >
              <option value="">Add a product to compare ({selected.length}/5)...</option>
              {allProducts
                .filter((p) => !selected.some((s) => s.id === p.id))
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {formatCurrency(p.price, p.currency)} {p.isDemo ? "(Demo)" : ""}
                  </option>
                ))}
            </select>
          </div>

          <Input
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            placeholder="Your priority (e.g. battery life for travel)"
            className="md:max-w-xs"
          />

          <Button onClick={runComparison} disabled={selected.length < 2 || analyzing}>
            {analyzing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            Analyze Differences
          </Button>
        </CardContent>
      </Card>

      {selected.length < 2 ? (
        <Card>
          <CardContent className="p-10 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-blue-600">
              <Scale className="h-6 w-6" />
            </span>
            <h3 className="mt-4 text-base font-bold">
              Select at least 2 products to compare
            </h3>
            <p className="mt-1.5 text-sm text-muted-foreground max-w-md mx-auto">
              Use the dropdown above or click the Compare icon on any product in Discover or the AI Shopping Assistant.
            </p>
            <div className="mt-5 flex justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const laptops = allProducts.filter((p) => p.category === "laptops").slice(0, 2);
                  if (laptops.length >= 2) {
                    setSelected(laptops);
                    setCompareQueue(laptops.map((l) => l.id));
                  }
                }}
              >
                Load 2 Demo Laptops
              </Button>
              <Link href="/discover">
                <Button size="sm">Browse Products</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* AI Summary */}
          {analysis && (
            <Card className="border-blue-200/70 bg-accent-soft/40 dark:border-blue-900/60">
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-blue-700 dark:text-blue-300">
                    <Sparkles className="h-4 w-4" />
                    Comparison Synthesis
                  </div>
                  <span className="text-[11px] text-muted-foreground">
                    {analysis.aiPowered ? "Gemini Assisted" : "Local Heuristic"}
                  </span>
                </div>
                <p className="text-sm leading-relaxed">{analysis.summary}</p>
                <p className="text-xs font-medium text-foreground bg-surface rounded-xl p-3 border border-border">
                  <strong>Best Alignment:</strong> {analysis.bestForQuery}
                </p>
                {analysis.keyDifferences.length > 0 && (
                  <div className="grid gap-3 sm:grid-cols-2 text-xs">
                    <div>
                      <p className="font-semibold mb-1">Key Differences</p>
                      <ul className="space-y-1 text-muted-foreground">
                        {analysis.keyDifferences.map((d) => (
                          <li key={d}>• {d}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="font-semibold mb-1">Trade-offs</p>
                      <ul className="space-y-1 text-muted-foreground">
                        {analysis.tradeOffs.map((t) => (
                          <li key={t}>• {t}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
                {analysis.missingDataWarnings.length > 0 && (
                  <div className="flex items-start gap-2 rounded-xl bg-amber-50/80 p-3 text-xs text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{analysis.missingDataWarnings.join(" · ")}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Price Comparison Chart */}
          {chartData.length >= 2 && (
            <Card>
              <CardContent className="p-5">
                <h3 className="text-sm font-bold mb-4">Price Comparison Chart</h3>
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip
                        formatter={(value) => formatCurrency(Number(value), selected[0]?.currency ?? "INR")}
                      />
                      <Bar dataKey="price" fill="#2563eb" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Responsive Comparison Table with sticky first column and highlight leaders */}
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-border bg-surface-muted/70">
                    <th className="sticky left-0 z-10 bg-surface-muted/95 p-4 text-left text-[11px] font-bold uppercase tracking-wider text-muted-foreground backdrop-blur w-44 border-r border-border/60">
                      Attribute
                    </th>
                    {selected.map((p) => (
                      <th key={p.id} className="p-4 text-left align-top min-w-[190px]">
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-2">
                            <div className="relative h-20 w-full overflow-hidden rounded-xl border border-border bg-surface-muted">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={p.imageUrl}
                                alt={p.name}
                                className="h-full w-full object-cover"
                              />
                            </div>
                            <SourceBadge sourceType={p.sourceType} isDemo={p.isDemo} />
                            <Link
                              href={`/product/${p.id}`}
                              className="block font-display text-sm font-bold text-foreground hover:text-blue-600 transition-colors"
                            >
                              {p.name}
                            </Link>
                            <p className="text-[11px] font-medium text-muted-foreground">{p.brand}</p>
                          </div>
                          <button
                            onClick={() => removeProduct(p.id)}
                            className="rounded-lg p-1.5 text-muted-foreground hover:bg-surface hover:text-rose-600 cursor-pointer shrink-0"
                            title="Remove from comparison"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/80 text-xs">
                  {(() => {
                    const priced = selected.filter((x) => x.price !== null).map((x) => x.price as number);
                    const minPrice = priced.length > 0 ? Math.min(...priced) : null;
                    const rated = selected.filter((x) => x.rating !== null).map((x) => x.rating as number);
                    const maxRating = rated.length > 0 ? Math.max(...rated) : null;
                    return (
                      <>
                        <tr className="hover:bg-surface-muted/30 transition-colors">
                          <td className="sticky left-0 z-10 bg-surface p-4 font-semibold text-muted-foreground border-r border-border/60">
                            Price
                          </td>
                          {selected.map((p) => {
                            const isLowest = minPrice !== null && p.price === minPrice && priced.length > 1;
                            return (
                              <td key={p.id} className="p-4 text-sm font-extrabold tabular-nums">
                                <span className={isLowest ? "text-emerald-600 dark:text-emerald-400" : ""}>
                                  {formatCurrency(p.price, p.currency)}
                                </span>
                                {isLowest && (
                                  <span className="ml-2 inline-flex rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                                    Lowest
                                  </span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                        <tr className="hover:bg-surface-muted/30 transition-colors">
                          <td className="sticky left-0 z-10 bg-surface p-4 font-semibold text-muted-foreground border-r border-border/60">
                            Rating
                          </td>
                          {selected.map((p) => {
                            const isTop = maxRating !== null && p.rating === maxRating && rated.length > 1;
                            return (
                              <td key={p.id} className="p-4 tabular-nums">
                                {p.rating !== null ? (
                                  <span className={isTop ? "font-bold text-blue-600 dark:text-blue-400" : ""}>
                                    {p.rating.toFixed(1)} / 5 ({p.reviewCount ?? "?"} reviews)
                                  </span>
                                ) : (
                                  "Unavailable"
                                )}
                                {isTop && (
                                  <span className="ml-2 inline-flex rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-semibold text-blue-700 dark:text-blue-300">
                                    Highest
                                  </span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      </>
                    );
                  })()}
                  <tr className="hover:bg-surface-muted/30 transition-colors">
                    <td className="sticky left-0 z-10 bg-surface p-4 font-semibold text-muted-foreground border-r border-border/60">Warranty</td>
                    {selected.map((p) => (
                      <td key={p.id} className="p-4">
                        {p.warranty || "Not specified"}
                      </td>
                    ))}
                  </tr>
                  <tr className="hover:bg-surface-muted/30 transition-colors">
                    <td className="sticky left-0 z-10 bg-surface p-4 font-semibold text-muted-foreground border-r border-border/60">Seller / Source</td>
                    {selected.map((p) => (
                      <td key={p.id} className="p-4">
                        {p.seller}
                      </td>
                    ))}
                  </tr>
                  <tr className="hover:bg-surface-muted/30 transition-colors">
                    <td className="sticky left-0 z-10 bg-surface p-4 font-semibold text-muted-foreground border-r border-border/60">Availability</td>
                    {selected.map((p) => (
                      <td key={p.id} className="p-4 capitalize">
                        {p.availability}
                      </td>
                    ))}
                  </tr>
                  {allSpecKeys.map((key) => (
                    <tr key={key} className="hover:bg-surface-muted/30 transition-colors">
                      <td className="sticky left-0 z-10 bg-surface p-4 font-semibold text-muted-foreground border-r border-border/60">{key}</td>
                      {selected.map((p) => (
                        <td key={p.id} className="p-4">
                          {p.specs[key] || <span className="text-muted-foreground italic">Not listed</span>}
                        </td>
                      ))}
                    </tr>
                  ))}
                  <tr className="hover:bg-surface-muted/30 transition-colors">
                    <td className="sticky left-0 z-10 bg-surface p-4 font-semibold text-muted-foreground align-top border-r border-border/60">Advantages</td>
                    {selected.map((p) => (
                      <td key={p.id} className="p-4 align-top">
                        {p.pros && p.pros.length > 0 ? (
                          <ul className="space-y-1 text-emerald-700 dark:text-emerald-400">
                            {p.pros.map((x) => (
                              <li key={x}>+ {x}</li>
                            ))}
                          </ul>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                    ))}
                  </tr>
                  <tr className="hover:bg-surface-muted/30 transition-colors">
                    <td className="sticky left-0 z-10 bg-surface p-4 font-semibold text-muted-foreground align-top border-r border-border/60">Disadvantages</td>
                    {selected.map((p) => (
                      <td key={p.id} className="p-4 align-top">
                        {p.cons && p.cons.length > 0 ? (
                          <ul className="space-y-1 text-rose-700 dark:text-rose-400">
                            {p.cons.map((x) => (
                              <li key={x}>− {x}</li>
                            ))}
                          </ul>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
