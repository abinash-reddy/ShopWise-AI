"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  CheckCircle2,
  ExternalLink,
  Heart,
  Loader2,
  MessageSquareText,
  Scale,
  Star,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { SourceBadge } from "@/components/source-badge";
import { ProductCard } from "@/components/product-card";
import { formatCurrency, formatDate, generateId, safeExternalUrl } from "@/lib/utils";
import {
  findProductById,
  getAllAvailableProducts,
  getCompareQueue,
  getPriceTracks,
  getSettings,
  getWishlist,
  recordRecentlyViewed,
  toggleCompareQueue,
  toggleWishlistItem,
  upsertPriceTrack,
} from "@/lib/storage";
import type { PriceTrackEntry, Product, ReviewAnalysisResult } from "@/types/shopwise";

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [similar, setSimilar] = useState<Product[]>([]);
  const [inWish, setInWish] = useState(false);
  const [inComp, setInComp] = useState(false);

  // Review analysis state
  const [reviewInput, setReviewInput] = useState("");
  const [reviewAnalysis, setReviewAnalysis] = useState<ReviewAnalysisResult | null>(null);
  const [analyzingReviews, setAnalyzingReviews] = useState(false);

  // Manual Price Tracking state
  const [targetPrice, setTargetPrice] = useState("");
  const [observedPrice, setObservedPrice] = useState("");
  const [priceTrack, setPriceTrack] = useState<PriceTrackEntry | null>(null);

  useEffect(() => {
    const id = params?.id;
    if (!id) return;
    const found = findProductById(id);
    setProduct(found);
    if (found) {
      recordRecentlyViewed(found);
      setInWish(getWishlist().some((i) => i.productId === found.id));
      setInComp(getCompareQueue().includes(found.id));
      const pool = getAllAvailableProducts(getSettings().demoModeEnabled);
      setSimilar(
        pool
          .filter((p) => p.id !== found.id && p.category === found.category)
          .slice(0, 3)
      );
      const track = getPriceTracks().find((t) => t.productId === found.id) ?? null;
      setPriceTrack(track);
      if (track) setTargetPrice(String(track.targetPrice));
      else if (found.price) setTargetPrice(String(Math.round(found.price * 0.9)));
      if (found.price) setObservedPrice(String(found.price));
    }
  }, [params?.id]);

  const handleAnalyzeReviews = async () => {
    if (!product) return;
    const existing = product.reviews ?? [];
    const customLines = reviewInput
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l.length > 5)
      .map((text, idx) => ({
        author: `Pasted Review ${idx + 1}`,
        rating: null,
        text,
        sourceLabel: "User-Provided Review Text",
      }));

    const combined = [...existing, ...customLines];
    setAnalyzingReviews(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productName: product.name,
          reviews: combined,
        }),
      });
      const data = await res.json();
      setReviewAnalysis(data);
    } catch {
      toast.error("Failed to analyze reviews.");
    } finally {
      setAnalyzingReviews(false);
    }
  };

  const handleRecordPriceObservation = () => {
    if (!product) return;
    const obs = Number(observedPrice.replace(/[^0-9.]/g, ""));
    const tgt = Number(targetPrice.replace(/[^0-9.]/g, ""));
    if (!Number.isFinite(obs) || obs <= 0) {
      toast.error("Enter a valid observed price.");
      return;
    }
    const now = new Date().toISOString();
    const entry: PriceTrackEntry = {
      productId: product.id,
      targetPrice: Number.isFinite(tgt) && tgt > 0 ? tgt : obs,
      currency: product.currency,
      lastChecked: now,
      observations: [
        { id: generateId("obs"), price: obs, currency: product.currency, checkedAt: now },
        ...(priceTrack?.observations ?? []),
      ].slice(0, 20),
    };
    upsertPriceTrack(entry);
    setPriceTrack(entry);
    toast.success("Recorded manual price observation.");
  };

  if (!product) {
    return (
      <AppShell title="Product not found">
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-sm text-muted-foreground">
              This product may have been removed or belongs to a different local workspace.
            </p>
            <Link href="/discover" className="mt-4 inline-block">
              <Button size="sm">Back to Discover</Button>
            </Link>
          </CardContent>
        </Card>
      </AppShell>
    );
  }

  const externalUrl = safeExternalUrl(product.productUrl);

  return (
    <AppShell>
      <div className="mb-4">
        <Link
          href="/discover"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Discover
        </Link>
      </div>

      {/* Verification Banner */}
      <div
        className={`mb-5 flex items-start gap-2.5 rounded-2xl border p-3.5 text-xs ${
          product.isDemo
            ? "border-amber-200 bg-amber-50/80 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200"
            : "border-blue-200 bg-accent-soft/50 text-foreground dark:border-blue-900/60"
        }`}
      >
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <div>
          {product.isDemo ? (
            <>
              <strong>Illustrative Demo Entry:</strong> Specs and pricing are sample values for exploring ShopWise AI workflows — not a live verified retailer listing.
            </>
          ) : (
            <>
              <strong>Verification Status:</strong> Source: {product.source}. Last checked:{" "}
              {formatDate(product.lastVerified)}. Always verify final price, stock, and warranty directly on the seller&rsquo;s official page before purchasing.
            </>
          )}
        </div>
      </div>

      {/* Main Product Split */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div className="overflow-hidden rounded-3xl border border-border bg-surface-muted aspect-[4/3]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={product.imageUrl}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          </div>
        </div>

        <div className="lg:col-span-7 space-y-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <SourceBadge sourceType={product.sourceType} isDemo={product.isDemo} />
              <Badge variant="outline" className="capitalize">
                {product.category}
              </Badge>
            </div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {product.brand}
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
              {product.name}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-4">
              <span className="text-3xl font-extrabold tabular-nums">
                {formatCurrency(product.price, product.currency)}
              </span>
              {product.rating !== null && (
                <div className="flex items-center gap-1 rounded-full bg-surface-muted px-3 py-1 text-xs font-semibold tabular-nums">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {product.rating.toFixed(1)} ({product.reviewCount ?? "?"} reviews)
                </div>
              )}
            </div>

            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              {product.description}
            </p>
          </div>

          {/* Seller & Warranty Summary */}
          <div className="grid gap-3 sm:grid-cols-3 text-xs">
            <div className="rounded-xl border border-border bg-surface p-3">
              <span className="text-muted-foreground block">Seller</span>
              <span className="font-semibold">{product.seller}</span>
            </div>
            <div className="rounded-xl border border-border bg-surface p-3">
              <span className="text-muted-foreground block">Warranty</span>
              <span className="font-semibold">{product.warranty || "Not specified"}</span>
            </div>
            <div className="rounded-xl border border-border bg-surface p-3">
              <span className="text-muted-foreground block">Availability</span>
              <span className="font-semibold capitalize">{product.availability}</span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap gap-2.5">
            {externalUrl ? (
              <a href={externalUrl} target="_blank" rel="noopener noreferrer">
                <Button>
                  Open Official Seller Page
                  <ExternalLink className="h-4 w-4" />
                </Button>
              </a>
            ) : (
              <Button variant="outline" disabled title="No verified external seller URL attached">
                No Official Seller Link Attached
              </Button>
            )}
            <Button
              variant={inWish ? "secondary" : "outline"}
              onClick={() => {
                const next = toggleWishlistItem(product);
                setInWish(next.some((i) => i.productId === product.id));
                toast.success(inWish ? "Removed from wishlist" : "Saved to wishlist");
              }}
            >
              <Heart className={`h-4 w-4 ${inWish ? "fill-rose-500 text-rose-500" : ""}`} />
              {inWish ? "Saved in Wishlist" : "Add to Wishlist"}
            </Button>
            <Button
              variant={inComp ? "secondary" : "outline"}
              onClick={() => {
                const res = toggleCompareQueue(product.id);
                if (res.limitReached) {
                  toast.error("Compare queue limit is 5 products.");
                  return;
                }
                setInComp(res.queue.includes(product.id));
                toast.success(res.added ? "Added to compare" : "Removed from compare");
              }}
            >
              <Scale className="h-4 w-4" />
              {inComp ? "In Compare Queue" : "Compare Product"}
            </Button>
          </div>
          <p className="text-[11px] text-muted-foreground">
            ShopWise AI never processes orders or payments. Purchases are always completed directly on the retailer&rsquo;s official website.
          </p>
        </div>
      </div>

      {/* Specs + Pros/Cons */}
      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardContent className="p-5">
            <h2 className="text-base font-bold mb-4">Available Specifications</h2>
            <div className="divide-y divide-border text-sm">
              {Object.entries(product.specs).map(([k, v]) => (
                <div key={k} className="grid grid-cols-3 py-2.5 gap-2">
                  <span className="text-muted-foreground font-medium">{k}</span>
                  <span className="col-span-2 font-medium">{v}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="lg:col-span-5 space-y-4">
          <Card>
            <CardContent className="p-5">
              <h2 className="text-base font-bold mb-3 flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                Advantages
              </h2>
              {product.pros && product.pros.length > 0 ? (
                <ul className="space-y-2 text-xs leading-relaxed">
                  {product.pros.map((p) => (
                    <li key={p}>• {p}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-muted-foreground">No structured pros listed yet.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <h2 className="text-base font-bold mb-3 flex items-center gap-2 text-rose-700 dark:text-rose-400">
                <XCircle className="h-4 w-4" />
                Disadvantages & Trade-offs
              </h2>
              {product.cons && product.cons.length > 0 ? (
                <ul className="space-y-2 text-xs leading-relaxed">
                  {product.cons.map((c) => (
                    <li key={c}>• {c}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-muted-foreground">No structured cons listed yet.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Review Analysis Agent + Manual Price Tracking */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardContent className="p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold flex items-center gap-2">
                <MessageSquareText className="h-4 w-4 text-violet-600" />
                Review Analysis Agent
              </h2>
              <Button size="sm" onClick={handleAnalyzeReviews} disabled={analyzingReviews}>
                {analyzingReviews ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  "Analyze Available Reviews"
                )}
              </Button>
            </div>

            {product.reviews && product.reviews.length > 0 ? (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground">
                  {product.reviews.length} attached review sample(s) {product.isDemo ? "(Demo samples)" : ""}:
                </p>
                {product.reviews.map((r) => (
                  <div key={r.id} className="rounded-xl bg-surface-muted p-3 text-xs">
                    <div className="font-semibold mb-0.5">
                      {r.author} {r.rating ? `· ${r.rating}/5` : ""}
                    </div>
                    <p className="text-muted-foreground italic">&ldquo;{r.text}&rdquo;</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-border p-3.5 text-xs text-muted-foreground">
                Review information unavailable. Paste legitimate customer review excerpts below (one per line) to analyze them without fabricating data.
              </div>
            )}

            <Textarea
              value={reviewInput}
              onChange={(e) => setReviewInput(e.target.value)}
              placeholder="Optional: Paste legitimate review snippets here (one per line) to synthesize themes..."
              className="text-xs"
            />

            {reviewAnalysis && (
              <div className="space-y-3 rounded-2xl border border-border bg-surface-muted/50 p-4 text-xs">
                <p className="font-semibold">{reviewAnalysis.sourceSummary}</p>
                {reviewAnalysis.positiveThemes.length > 0 && (
                  <div>
                    <p className="font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                      Positive Themes
                    </p>
                    {reviewAnalysis.positiveThemes.map((t, i) => (
                      <p key={i} className="text-muted-foreground">
                        • <strong>{t.theme}:</strong> &ldquo;{t.evidence}&rdquo;
                      </p>
                    ))}
                  </div>
                )}
                {reviewAnalysis.negativeThemes.length > 0 && (
                  <div>
                    <p className="font-semibold text-rose-700 dark:text-rose-400 mb-1">
                      Negative Themes
                    </p>
                    {reviewAnalysis.negativeThemes.map((t, i) => (
                      <p key={i} className="text-muted-foreground">
                        • <strong>{t.theme}:</strong> &ldquo;{t.evidence}&rdquo;
                      </p>
                    ))}
                  </div>
                )}
                <p className="text-[11px] text-muted-foreground italic border-t border-border pt-2">
                  {reviewAnalysis.evidenceVsInterpretationNote}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Honest Manual Price Tracking */}
        <Card className="lg:col-span-5">
          <CardContent className="p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-blue-600" />
              <h2 className="text-base font-bold">Manual Price Tracker</h2>
            </div>
            <p className="text-xs text-muted-foreground">
              Automated background retailer scraping is not enabled. Log manual price observations here with your target price to track real checks you make.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-medium block mb-1">Observed Price</label>
                <Input
                  value={observedPrice}
                  onChange={(e) => setObservedPrice(e.target.value)}
                  inputMode="decimal"
                />
              </div>
              <div>
                <label className="text-[11px] font-medium block mb-1">Target Price</label>
                <Input
                  value={targetPrice}
                  onChange={(e) => setTargetPrice(e.target.value)}
                  inputMode="decimal"
                />
              </div>
            </div>
            <Button variant="outline" size="sm" className="w-full" onClick={handleRecordPriceObservation}>
              Log Manual Price Check
            </Button>

            {priceTrack && priceTrack.observations.length > 0 && (() => {
              const latest = priceTrack.observations[0].price;
              const hitTarget = latest <= priceTrack.targetPrice;
              const pct = Math.min(100, Math.max(8, Math.round((priceTrack.targetPrice / Math.max(latest, 1)) * 100)));
              return (
                <div className="space-y-3 border-t border-border pt-3 text-xs">
                  <div className="flex justify-between font-medium">
                    <span>Target: {formatCurrency(priceTrack.targetPrice, priceTrack.currency)}</span>
                    <span className={hitTarget ? "font-bold text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"}>
                      {hitTarget ? "At or below target!" : `Last checked: ${formatDate(priceTrack.lastChecked)}`}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${hitTarget ? "bg-emerald-500" : "bg-gradient-to-r from-blue-600 to-violet-600"}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="max-h-40 overflow-y-auto space-y-1.5">
                    {priceTrack.observations.map((obs) => (
                      <div
                        key={obs.id}
                        className="flex justify-between rounded-lg bg-surface-muted px-3 py-1.5 tabular-nums"
                      >
                        <span className="font-semibold">
                          {formatCurrency(obs.price, obs.currency)}
                        </span>
                        <span className="text-muted-foreground">{formatDate(obs.checkedAt)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
          </CardContent>
        </Card>
      </div>

      {/* Similar Products */}
      {similar.length > 0 && (
        <section className="mt-10">
          <h2 className="text-base font-bold mb-4">Similar Products</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {similar.map((s) => (
              <ProductCard key={s.id} product={s} />
            ))}
          </div>
        </section>
      )}
    </AppShell>
  );
}
