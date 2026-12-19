"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  FlaskConical,
  Heart,
  Info,
  Loader2,
  Plus,
  Scale,
  Send,
  SlidersHorizontal,
  Sparkles,
  User,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { SourceBadge } from "@/components/source-badge";
import { AddProductModal } from "@/components/add-product-modal";
import { formatCurrency, generateId } from "@/lib/utils";
import {
  addCustomProduct,
  getAllAvailableProducts,
  getCompareQueue,
  getSettings,
  getShoppingHistory,
  getWishlist,
  saveShoppingSession,
  toggleCompareQueue,
  toggleWishlistItem,
} from "@/lib/storage";
import type {
  ChatMessage,
  Product,
  ProductRecommendation,
  ScoringWeights,
  ShoppingRequirements,
  ShoppingSession,
} from "@/types/shopwise";
import { DEFAULT_SCORING_WEIGHTS } from "@/types/shopwise";

const STARTER_PROMPTS = [
  "I need a laptop for AI development and Python programming. My budget is ₹75,000. I want at least 16GB RAM, 512GB SSD and good battery life.",
  "I want a smartphone under ₹25,000 with a strong camera.",
  "Looking for over-ear headphones with active noise cancellation under ₹15,000.",
  "I want a phone",
];

function ShopAssistantContent() {
  const searchParams = useSearchParams();
  const initialQueryHandled = useRef(false);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [requirements, setRequirements] = useState<ShoppingRequirements | null>(null);
  const [recommendations, setRecommendations] = useState<ProductRecommendation[]>([]);
  const [overview, setOverview] = useState<string | null>(null);
  const [weights, setWeights] = useState<ScoringWeights>(DEFAULT_SCORING_WEIGHTS);
  const [includeDemo, setIncludeDemo] = useState(true);
  const [allowFlexibility, setAllowFlexibility] = useState(false);
  const [showWeights, setShowWeights] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string>(() => generateId("sess"));
  const [healthInfo, setHealthInfo] = useState<{ geminiConfigured: boolean; notice: string } | null>(null);

  useEffect(() => {
    const s = getSettings();
    setWeights(s.scoringWeights);
    setIncludeDemo(s.demoModeEnabled);
    setWishlistIds(getWishlist().map((i) => i.productId));
    setCompareIds(getCompareQueue());

    fetch("/api/health")
      .then((r) => r.json())
      .then((d) => setHealthInfo({ geminiConfigured: Boolean(d.geminiConfigured), notice: d.notice }))
      .catch(() => {});

    // Load saved session if specified
    const sessionId = searchParams.get("session");
    if (sessionId) {
      const found = getShoppingHistory().find((h) => h.id === sessionId);
      if (found) {
        setActiveSessionId(found.id);
        setMessages(found.messages);
        setRequirements(found.requirements);
        setRecommendations(found.recommendations);
        initialQueryHandled.current = true;
      }
    }
  }, [searchParams]);

  const runRecommendation = useCallback(
    async (
      req: ShoppingRequirements,
      customWeights?: ScoringWeights,
      demoFlag?: boolean,
      flexFlag?: boolean
    ) => {
      const useDemo = demoFlag ?? includeDemo;
      const pool = getAllAvailableProducts(useDemo);
      if (pool.length === 0) {
        setRecommendations([]);
        setOverview(
          "No products available in your workspace yet. Enable Illustrative Demo Mode or add a real product URL / manual entry to evaluate."
        );
        return [];
      }

      const finalReq: ShoppingRequirements = {
        ...req,
        allowBudgetFlexibility: flexFlag ?? allowFlexibility,
      };

      const res = await fetch("/api/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requirements: finalReq,
          products: pool,
          weights: customWeights ?? weights,
        }),
      });
      const data = await res.json();
      const recs: ProductRecommendation[] = data.recommendations ?? [];
      setRecommendations(recs);
      setOverview(data.overview ?? null);
      return recs;
    },
    [allowFlexibility, includeDemo, weights]
  );

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || loading) return;

      const userMsg: ChatMessage = {
        id: generateId("msg"),
        role: "user",
        content: trimmed,
        timestamp: new Date().toISOString(),
      };
      const nextMessages = [...messages, userMsg];
      setMessages(nextMessages);
      setInput("");
      setLoading(true);

      try {
        // Decide between parsing a new requirement vs Q&A about existing recommendations
        const isQa =
          recommendations.length > 0 &&
          /^(is|which|what|why|how|should|can|compare|worth|sacrifice|difference)/i.test(trimmed);

        if (isQa) {
          const contextProducts = recommendations.map((r) => ({
            id: r.product.id,
            name: r.product.name,
            brand: r.product.brand,
            category: r.product.category,
            price: r.product.price,
            currency: r.product.currency,
            specs: r.product.specs,
            warranty: r.product.warranty,
            rating: r.product.rating,
            reviewCount: r.product.reviewCount,
            isDemo: r.product.isDemo,
          }));
          const res = await fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              message: trimmed,
              mode: "qa",
              contextProducts,
            }),
          });
          const data = await res.json();
          const assistantMsg: ChatMessage = {
            id: generateId("msg"),
            role: "assistant",
            content: data.reply || "Could not generate an answer.",
            timestamp: new Date().toISOString(),
            aiPowered: data.aiPowered,
            notice: data.notice,
          };
          setMessages([...nextMessages, assistantMsg]);
          return;
        }

        // Parse requirements
        const settings = getSettings();
        const parseRes = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: trimmed,
            mode: "parse",
            currency: settings.currency,
            country: settings.country,
          }),
        });
        const parseData = await parseRes.json();
        const req: ShoppingRequirements = parseData.requirements;
        setRequirements(req);

        const recs = await runRecommendation(req);

        const assistantMsg: ChatMessage = {
          id: generateId("msg"),
          role: "assistant",
          content: parseData.reply || "I analyzed your request.",
          timestamp: new Date().toISOString(),
          requirements: req,
          followUpQuestions: parseData.followUpQuestions ?? [],
          recommendations: recs,
          aiPowered: parseData.aiPowered,
          notice: parseData.notice,
        };
        const updatedMsgs = [...nextMessages, assistantMsg];
        setMessages(updatedMsgs);

        // Save to local shopping history
        const session: ShoppingSession = {
          id: activeSessionId,
          title:
            req.category
              ? `${req.category.charAt(0).toUpperCase() + req.category.slice(1)} search`
              : trimmed.slice(0, 42),
          query: trimmed,
          requirements: req,
          recommendations: recs,
          messages: updatedMsgs,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          usedDemoData: recs.some((r) => Boolean(r.product.isDemo)),
        };
        saveShoppingSession(session);
      } catch {
        toast.error("Something went wrong while analyzing your request.");
      } finally {
        setLoading(false);
      }
    },
    [activeSessionId, loading, messages, recommendations, runRecommendation]
  );

  // Trigger query param ?q= once on mount
  useEffect(() => {
    const q = searchParams.get("q");
    if (q && !initialQueryHandled.current) {
      initialQueryHandled.current = true;
      void sendMessage(q);
    }
  }, [searchParams, sendMessage]);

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
      toast.error("Compare queue supports up to 5 products.");
      return;
    }
    setCompareIds(res.queue);
    toast.success(res.added ? `Added "${p.name}" to compare` : `Removed from compare`);
  };

  const handleRegenerateWithWeights = async () => {
    if (!requirements) return;
    setLoading(true);
    try {
      await runRecommendation(requirements, weights, includeDemo, allowFlexibility);
      toast.success("Updated heuristic scores and recommendations.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell
      title="AI Personal Shopping Agent"
      subtitle="Describe what you need naturally. ShopWise structures your specs, scores candidates transparently, and explains every trade-off."
      actions={
        <>
          <Button
            variant={includeDemo ? "secondary" : "outline"}
            size="sm"
            onClick={() => {
              const next = !includeDemo;
              setIncludeDemo(next);
              toast.info(
                next
                  ? "Illustrative Demo Catalog enabled (clearly labeled)."
                  : "Demo Catalog hidden — showing only your added/URL products."
              );
            }}
          >
            <FlaskConical className="h-3.5 w-3.5" />
            Demo Data: {includeDemo ? "ON" : "OFF"}
          </Button>
          <Button variant="outline" size="sm" onClick={() => setShowWeights((v) => !v)}>
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Scoring Weights
          </Button>
          <Button variant="outline" size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            Add URL / Product
          </Button>
        </>
      }
    >
      {/* Server AI status notice */}
      {healthInfo && !healthInfo.geminiConfigured && (
        <div className="mb-5 flex items-start gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/70 p-3.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <strong>Heuristic Mode Active:</strong> {healthInfo.notice}{" "}
            <Link href="/settings" className="underline font-semibold">
              Check Settings
            </Link>
          </div>
        </div>
      )}

      {/* Configurable Weights Panel */}
      {showWeights && (
        <Card className="mb-5 border-blue-200/70 dark:border-blue-900/60">
          <CardContent className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="text-sm font-bold">Configurable Heuristic Scoring Weights</h3>
                <p className="text-xs text-muted-foreground">
                  Values are automatically normalized to 100%. This is ShopWise AI&rsquo;s heuristic, not an objective quality ranking.
                </p>
              </div>
              <Button size="sm" onClick={handleRegenerateWithWeights} disabled={!requirements || loading}>
                Re-score Results
              </Button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {(
                [
                  ["requirementMatch", "Requirement Match"],
                  ["specifications", "Specifications"],
                  ["valueForMoney", "Value for Money"],
                  ["reviewEvidence", "Review Evidence"],
                  ["warrantySupport", "Warranty & Support"],
                ] as [keyof ScoringWeights, string][]
              ).map(([key, label]) => (
                <div key={key}>
                  <div className="flex justify-between text-xs font-medium mb-1">
                    <span>{label}</span>
                    <span className="tabular-nums text-blue-600">{weights[key]}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={80}
                    value={weights[key]}
                    onChange={(e) =>
                      setWeights((prev) => ({ ...prev, [key]: Number(e.target.value) }))
                    }
                    className="w-full accent-blue-600"
                  />
                </div>
              ))}
            </div>
            <label className="mt-4 inline-flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={allowFlexibility}
                onChange={(e) => setAllowFlexibility(e.target.checked)}
                className="accent-blue-600"
              />
              Allow slight budget flexibility (include items above max budget)
            </label>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Conversational Agent */}
        <div className="flex flex-col lg:col-span-5">
          <Card className="flex flex-col min-h-[540px] max-h-[calc(100vh-220px)]">
            <div className="border-b border-border px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 text-white">
                  <Sparkles className="h-3.5 w-3.5" />
                </span>
                Shopping Conversation
              </div>
              {messages.length > 0 && (
                <button
                  onClick={() => {
                    setMessages([]);
                    setRequirements(null);
                    setRecommendations([]);
                    setOverview(null);
                    setActiveSessionId(generateId("sess"));
                  }}
                  className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  New chat
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.length === 0 ? (
                <div className="space-y-4 py-4">
                  <div className="rounded-2xl bg-surface-muted p-4 text-sm text-muted-foreground">
                    Tell me what you&rsquo;re shopping for, your budget, and any must-have features. You can also ask follow-up questions about any recommended products!
                  </div>
                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Try an example
                    </p>
                    {STARTER_PROMPTS.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => sendMessage(p)}
                        className="w-full rounded-xl border border-border bg-surface p-3 text-left text-xs text-foreground hover:border-blue-400 hover:bg-accent-soft/50 transition-colors cursor-pointer"
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex gap-2.5 ${m.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    {m.role === "assistant" && (
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-blue-600 dark:text-blue-300">
                        <Bot className="h-4 w-4" />
                      </span>
                    )}
                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                        m.role === "user"
                          ? "bg-gradient-to-r from-blue-600 to-violet-600 text-white"
                          : "border border-border bg-surface-muted/70 text-foreground"
                      }`}
                    >
                      <p>{m.content}</p>
                      {m.followUpQuestions && m.followUpQuestions.length > 0 && (
                        <div className="mt-2.5 space-y-1.5 border-t border-border pt-2">
                          <p className="text-[11px] font-semibold text-muted-foreground">
                            Helpful follow-ups:
                          </p>
                          {m.followUpQuestions.map((fq) => (
                            <button
                              key={fq}
                              type="button"
                              onClick={() => setInput(fq + " ")}
                              className="block w-full rounded-lg bg-surface px-2.5 py-1.5 text-left text-xs hover:bg-accent-soft transition-colors cursor-pointer"
                            >
                              • {fq}
                            </button>
                          ))}
                        </div>
                      )}
                      {m.notice && (
                        <p className="mt-2 text-[10px] text-muted-foreground italic">{m.notice}</p>
                      )}
                    </div>
                    {m.role === "user" && (
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-foreground">
                        <User className="h-4 w-4" />
                      </span>
                    )}
                  </div>
                ))
              )}

              {loading && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                  Structuring requirements and scoring candidates...
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage(input);
              }}
              className="border-t border-border p-3 flex gap-2"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  recommendations.length > 0
                    ? "Ask a follow-up (e.g. Which has better battery?)"
                    : "Describe what you want to buy..."
                }
                className="flex-1 rounded-xl border border-border bg-surface px-3.5 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
              />
              <Button type="submit" size="icon" className="h-10 w-10" disabled={loading || !input.trim()}>
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </Card>

          {/* Structured Requirements Card */}
          {requirements && (
            <Card className="mt-4">
              <CardContent className="p-4">
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Extracted Shopping Spec
                  </h3>
                  <Badge variant="default">Structured</Badge>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-surface-muted p-2">
                    <span className="text-muted-foreground block">Category</span>
                    <span className="font-semibold capitalize">{requirements.category ?? "Not specified"}</span>
                  </div>
                  <div className="rounded-lg bg-surface-muted p-2">
                    <span className="text-muted-foreground block">Max Budget</span>
                    <span className="font-semibold tabular-nums">
                      {requirements.maxBudget
                        ? formatCurrency(requirements.maxBudget, requirements.currency)
                        : "Not specified"}
                    </span>
                  </div>
                  <div className="col-span-2 rounded-lg bg-surface-muted p-2">
                    <span className="text-muted-foreground block">Intended Usage</span>
                    <span className="font-semibold">{requirements.intendedUsage ?? "General use"}</span>
                  </div>
                  {requirements.requiredSpecs.length > 0 && (
                    <div className="col-span-2 flex flex-wrap gap-1.5 pt-1">
                      {requirements.requiredSpecs.map((s) => (
                        <Badge key={s} variant="violet">
                          {s}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right: Recommendations Results */}
        <div className="lg:col-span-7 space-y-4">
          {overview && (
            <div className="rounded-2xl border border-blue-200/70 bg-accent-soft/50 p-4 text-xs leading-relaxed text-foreground dark:border-blue-900/60">
              <strong className="text-blue-700 dark:text-blue-300">Analysis Summary:</strong>{" "}
              {overview}
            </div>
          )}

          {recommendations.length === 0 ? (
            <Card>
              <CardContent className="p-10 text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-blue-600">
                  <Sparkles className="h-6 w-6" />
                </span>
                <h3 className="mt-4 text-base font-bold">Personalized recommendations appear here</h3>
                <p className="mt-1.5 text-sm text-muted-foreground max-w-md mx-auto">
                  Start a search on the left. Every pick includes score breakdowns, satisfied vs. missing requirements, advantages, disadvantages, and honest trade-offs.
                </p>
              </CardContent>
            </Card>
          ) : (
            recommendations.map((rec) => {
              const p = rec.product;
              const inWish = wishlistIds.includes(p.id);
              const inComp = compareIds.includes(p.id);

              return (
                <Card key={p.id} className="overflow-hidden">
                  <div className="grid sm:grid-cols-12">
                    <div className="relative sm:col-span-4 bg-surface-muted min-h-[180px]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={p.imageUrl}
                        alt={p.name}
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute left-3 top-3 flex flex-col gap-1.5 items-start">
                        <span className="rounded-full bg-gradient-to-r from-blue-600 to-violet-600 px-2.5 py-0.5 text-[10px] font-semibold text-white shadow-sm">
                          {rec.badge}
                        </span>
                        <SourceBadge sourceType={p.sourceType} isDemo={p.isDemo} />
                      </div>
                    </div>

                    <div className="p-5 sm:col-span-8 flex flex-col">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                            {p.brand}
                          </p>
                          <Link
                            href={`/product/${p.id}`}
                            className="text-lg font-bold hover:text-blue-600 transition-colors"
                          >
                            {p.name}
                          </Link>
                          <p className="mt-0.5 text-base font-bold tabular-nums text-foreground">
                            {formatCurrency(p.price, p.currency)}
                          </p>
                        </div>
                        <div className="rounded-xl border border-blue-200 bg-accent-soft px-3 py-1.5 text-center dark:border-blue-800">
                          <div className="text-[10px] font-medium text-muted-foreground">
                            Heuristic
                          </div>
                          <div className="text-lg font-extrabold text-blue-600 dark:text-blue-300 tabular-nums leading-tight">
                            {rec.score.total}
                          </div>
                        </div>
                      </div>

                      <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">
                        {rec.whySelected}
                      </p>

                      {/* Score bars with visual meters */}
                      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
                        {[
                          { label: "Match", val: rec.score.requirementMatch, color: "bg-blue-600" },
                          { label: "Specs", val: rec.score.specifications, color: "bg-violet-600" },
                          { label: "Value", val: rec.score.valueForMoney, color: "bg-emerald-500" },
                          { label: "Reviews", val: rec.score.reviewEvidence, color: "bg-amber-500" },
                          { label: "Warranty", val: rec.score.warrantySupport, color: "bg-sky-500" },
                        ].map((s) => (
                          <div key={s.label} className="rounded-xl border border-border/60 bg-surface-muted/70 px-2.5 py-2 text-left">
                            <div className="flex items-center justify-between text-[10px]">
                              <span className="font-medium text-muted-foreground">{s.label}</span>
                              <span className="font-bold tabular-nums text-foreground">{s.val}</span>
                            </div>
                            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-border/80">
                              <div
                                className={`h-full rounded-full ${s.color} transition-all duration-500`}
                                style={{ width: `${Math.min(100, Math.max(0, s.val))}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Satisfied / Unsatisfied */}
                      <div className="mt-3 grid gap-2 sm:grid-cols-2 text-[11px]">
                        {rec.satisfiedRequirements.length > 0 && (
                          <div className="rounded-xl bg-emerald-50/70 p-2.5 dark:bg-emerald-950/25">
                            <div className="flex items-center gap-1 font-semibold text-emerald-800 dark:text-emerald-300 mb-1">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Satisfies
                            </div>
                            <ul className="space-y-0.5 text-muted-foreground">
                              {rec.satisfiedRequirements.slice(0, 3).map((x) => (
                                <li key={x}>• {x}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {(rec.unsatisfiedRequirements.length > 0 || rec.disadvantages.length > 0) && (
                          <div className="rounded-xl bg-rose-50/70 p-2.5 dark:bg-rose-950/25">
                            <div className="flex items-center gap-1 font-semibold text-rose-800 dark:text-rose-300 mb-1">
                              <XCircle className="h-3.5 w-3.5" />
                              Trade-offs / Gaps
                            </div>
                            <ul className="space-y-0.5 text-muted-foreground">
                              {[...rec.unsatisfiedRequirements, ...rec.disadvantages]
                                .slice(0, 3)
                                .map((x) => (
                                  <li key={x}>• {x}</li>
                                ))}
                            </ul>
                          </div>
                        )}
                      </div>

                      {rec.missingInformation.length > 0 && (
                        <div className="mt-2.5 flex items-start gap-1.5 text-[11px] text-amber-800 dark:text-amber-300">
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>Missing info: {rec.missingInformation.join(" · ")}</span>
                        </div>
                      )}

                      <div className="mt-4 flex flex-wrap items-center gap-2 pt-2 border-t border-border">
                        <Link href={`/product/${p.id}`}>
                          <Button variant="outline" size="sm">
                            View Details
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </Button>
                        </Link>
                        <Button
                          variant={inComp ? "secondary" : "outline"}
                          size="sm"
                          onClick={() => handleToggleCompare(p)}
                        >
                          <Scale className="h-3.5 w-3.5" />
                          {inComp ? "In Compare" : "Compare"}
                        </Button>
                        <Button
                          variant={inWish ? "secondary" : "outline"}
                          size="sm"
                          onClick={() => handleToggleWishlist(p)}
                        >
                          <Heart className={`h-3.5 w-3.5 ${inWish ? "fill-rose-500 text-rose-500" : ""}`} />
                          {inWish ? "Saved" : "Save"}
                        </Button>
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      </div>

      <AddProductModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSave={(product) => {
          addCustomProduct(product);
          if (requirements) {
            void runRecommendation(requirements);
          }
        }}
      />
    </AppShell>
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm text-muted-foreground">Loading AI Shopping Agent...</div>}>
      <ShopAssistantContent />
    </Suspense>
  );
}
