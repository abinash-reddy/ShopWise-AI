"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  Heart,
  Info,
  MessageSquare,
  Plus,
  Scale,
  Send,
  SlidersHorizontal,
  User,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { ScoreRing } from "@/components/score-ring";
import { ScoringWeightsEditor } from "@/components/scoring-weights-editor";
import { AddProductModal } from "@/components/add-product-modal";
import { CATEGORIES, getCategoryLabel } from "@/lib/categories";
import {
  cleanDisplayName,
  getBudgetDelta,
  getScoreBarClass,
  getScoreTextClass,
} from "@/lib/score-utils";
import { formatCurrency, generateId } from "@/lib/utils";
import {
  addCustomProduct,
  getAllAvailableProducts,
  getCompareQueue,
  getSettings,
  getWishlist,
  saveSettings,
  saveShoppingSession,
  toggleCompareQueue,
  toggleWishlistItem,
} from "@/lib/storage";
import type {
  ChatMessage,
  Product,
  ProductCategory,
  ProductRecommendation,
  ScoringWeights,
  ShoppingRequirements,
  ShoppingSession,
} from "@/types/shopwise";
import { DEFAULT_SCORING_WEIGHTS } from "@/types/shopwise";

const STARTER_PROMPTS = [
  "Laptop for coding under ₹60,000",
  "Headphones for flights under ₹8,000",
  "Smartphone under ₹25,000 with a strong camera",
];

const THINKING_STEPS = [
  "Understanding your request",
  "Finding products",
  "Comparing",
  "Ranking",
];

const SUGGESTED_FOLLOWUPS = [
  "Which has the best battery?",
  "Show lighter options",
  "What am I giving up with the cheapest one?",
];

function ShopAssistantContent() {
  const searchParams = useSearchParams();
  const initialQueryHandled = useRef(false);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [thinkingStep, setThinkingStep] = useState(0);
  const [errorState, setErrorState] = useState<string | null>(null);
  const [lastSubmitted, setLastSubmitted] = useState<string>("");

  const [requirements, setRequirements] = useState<ShoppingRequirements | null>(null);
  const [recommendations, setRecommendations] = useState<ProductRecommendation[]>([]);
  const [overview, setOverview] = useState<string | null>(null);
  const [weights, setWeights] = useState<ScoringWeights>(DEFAULT_SCORING_WEIGHTS);
  const [includeDemo, setIncludeDemo] = useState(true);

  const [weightsDrawerOpen, setWeightsDrawerOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [chatOpenDesktop, setChatOpenDesktop] = useState(true);
  const [chatOpenMobile, setChatOpenMobile] = useState(false);
  const [sendSpin, setSendSpin] = useState(0);

  const [editingChip, setEditingChip] = useState<"budget" | "category" | null>(null);
  const [chipBudgetDraft, setChipBudgetDraft] = useState("");
  const [expandedRunnerId, setExpandedRunnerId] = useState<string | null>(null);
  const [unverifiedOpenId, setUnverifiedOpenId] = useState<string | null>(null);
  const [quickCompareOpen, setQuickCompareOpen] = useState(false);
  const [diffOnly, setDiffOnly] = useState(false);

  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string>(() => generateId("sess"));

  useEffect(() => {
    const s = getSettings();
    setWeights(s.scoringWeights);
    setIncludeDemo(s.demoModeEnabled);
    setWishlistIds(getWishlist().map((i) => i.productId));
    setCompareIds(getCompareQueue());

    const sessionId = searchParams.get("session");
    if (sessionId) {
      try {
        const raw = window.localStorage.getItem("shopwise_history_v1");
        const list = raw ? (JSON.parse(raw) as ShoppingSession[]) : [];
        const found = list.find((h) => h.id === sessionId);
        if (found) {
          setActiveSessionId(found.id);
          setMessages(found.messages);
          setRequirements(found.requirements);
          setRecommendations(found.recommendations);
          initialQueryHandled.current = true;
        }
      } catch {
        // ignore
      }
    }
  }, [searchParams]);

  // Esc closes drawers
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setWeightsDrawerOpen(false);
        setChatOpenMobile(false);
        setEditingChip(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Animate thinking stepper while loading
  useEffect(() => {
    if (!loading) {
      setThinkingStep(0);
      return;
    }
    setThinkingStep(0);
    const t1 = window.setTimeout(() => setThinkingStep(1), 350);
    const t2 = window.setTimeout(() => setThinkingStep(2), 750);
    const t3 = window.setTimeout(() => setThinkingStep(3), 1150);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [loading]);

  const runRecommendation = useCallback(
    async (
      req: ShoppingRequirements,
      customWeights?: ScoringWeights,
      demoFlag?: boolean
    ) => {
      const useDemo = demoFlag ?? includeDemo;
      const pool = getAllAvailableProducts(useDemo);
      if (pool.length === 0) {
        setRecommendations([]);
        setOverview(
          "No products available yet. Turn on sample data or add a product link to evaluate."
        );
        return [];
      }

      const res = await fetch("/api/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requirements: req,
          products: pool,
          weights: customWeights ?? weights,
        }),
      });
      if (!res.ok) throw new Error("Failed to load recommendations");
      const data = await res.json();
      const recs: ProductRecommendation[] = data.recommendations ?? [];
      setRecommendations(recs);
      setOverview(data.overview ?? null);
      return recs;
    },
    [includeDemo, weights]
  );

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || loading) return;
      setLastSubmitted(trimmed);
      setErrorState(null);
      setSendSpin((s) => s + 1);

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
        const isQa =
          recommendations.length > 0 &&
          /^(is|which|what|why|how|should|can|compare|worth|sacrifice|difference|show lighter)/i.test(
            trimmed
          );

        if (isQa) {
          const contextProducts = recommendations.map((r) => ({
            id: r.product.id,
            name: cleanDisplayName(r.product.name),
            brand: cleanDisplayName(r.product.brand),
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
            body: JSON.stringify({ message: trimmed, mode: "qa", contextProducts }),
          });
          if (!res.ok) throw new Error("Chat request failed");
          const data = await res.json();
          setMessages([
            ...nextMessages,
            {
              id: generateId("msg"),
              role: "assistant",
              content: data.reply || "Here is what I found from the shortlisted specs.",
              timestamp: new Date().toISOString(),
              aiPowered: data.aiPowered,
            },
          ]);
          return;
        }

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
        if (!parseRes.ok) throw new Error("Could not parse request");
        const parseData = await parseRes.json();
        const req: ShoppingRequirements = parseData.requirements;
        setRequirements(req);

        const recs = await runRecommendation(req);

        const assistantMsg: ChatMessage = {
          id: generateId("msg"),
          role: "assistant",
          content: parseData.reply || "I updated your shortlist based on your requirements.",
          timestamp: new Date().toISOString(),
          requirements: req,
          followUpQuestions: parseData.followUpQuestions ?? [],
          recommendations: recs,
          aiPowered: parseData.aiPowered,
        };
        const updatedMsgs = [...nextMessages, assistantMsg];
        setMessages(updatedMsgs);

        saveShoppingSession({
          id: activeSessionId,
          title: req.category
            ? `${getCategoryLabel(req.category)} search`
            : trimmed.slice(0, 42),
          query: trimmed,
          requirements: req,
          recommendations: recs,
          messages: updatedMsgs,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          usedDemoData: recs.some((r) => Boolean(r.product.isDemo)),
        });
      } catch {
        setErrorState("We couldn't load results. Try again.");
      } finally {
        setLoading(false);
      }
    },
    [activeSessionId, loading, messages, recommendations, runRecommendation]
  );

  // Auto-run ?q= query once
  useEffect(() => {
    const q = searchParams.get("q");
    if (q && !initialQueryHandled.current) {
      initialQueryHandled.current = true;
      void sendMessage(q);
    }
  }, [searchParams, sendMessage]);

  const handleToggleWishlist = (p: Product) => {
    const next = toggleWishlistItem(p);
    const saved = next.some((i) => i.productId === p.id);
    setWishlistIds(next.map((i) => i.productId));
    toast.success(saved ? "Saved" : "Removed", {
      action: !saved
        ? {
            label: "Undo",
            onClick: () => {
              const restored = toggleWishlistItem(p);
              setWishlistIds(restored.map((i) => i.productId));
            },
          }
        : undefined,
    });
  };

  const handleToggleCompare = (p: Product) => {
    const res = toggleCompareQueue(p.id);
    if (res.limitReached) {
      toast.error("Compare holds up to 5 products.");
      return;
    }
    setCompareIds(res.queue);
    toast.success(res.added ? "Added to compare" : "Removed from compare");
  };

  const handleWeightsChange = (next: ScoringWeights) => {
    setWeights(next);
    const currentSettings = getSettings();
    saveSettings({ ...currentSettings, scoringWeights: next });
    if (requirements) {
      void runRecommendation(requirements, next);
    }
  };

  const handleSaveBudgetEdit = () => {
    if (!requirements) return;
    const num = Number(chipBudgetDraft.replace(/[^0-9]/g, ""));
    const nextReq: ShoppingRequirements = {
      ...requirements,
      maxBudget: Number.isFinite(num) && num > 0 ? num : null,
    };
    setRequirements(nextReq);
    setEditingChip(null);
    void runRecommendation(nextReq);
  };

  const handleCategoryEdit = (cat: ProductCategory) => {
    if (!requirements) return;
    const nextReq: ShoppingRequirements = { ...requirements, category: cat };
    setRequirements(nextReq);
    setEditingChip(null);
    void runRecommendation(nextReq);
  };

  const toggleSampleData = () => {
    const next = !includeDemo;
    setIncludeDemo(next);
    const s = getSettings();
    saveSettings({ ...s, demoModeEnabled: next });
    if (requirements) {
      void runRecommendation(requirements, weights, next);
    }
    toast.info(next ? "Sample products shown." : "Sample products hidden.");
  };

  const topPick = recommendations[0] ?? null;
  const runners = recommendations.slice(1);

  // Check if nothing meets max budget
  const budgetOverrunAlert = useMemo(() => {
    if (!requirements?.maxBudget || recommendations.length === 0) return null;
    const anyUnder = recommendations.some(
      (r) => r.product.price !== null && r.product.price <= requirements.maxBudget!
    );
    if (anyUnder) return null;
    const priced = recommendations
      .filter((r) => r.product.price !== null)
      .sort((a, b) => (a.product.price ?? 0) - (b.product.price ?? 0));
    const closest = priced[0]?.product;
    if (!closest || closest.price === null) return null;
    const pctOver = Math.round(
      ((closest.price - requirements.maxBudget) / requirements.maxBudget) * 100
    );
    const suggestedCap = Math.ceil(closest.price / 5000) * 5000;
    return {
      closestPrice: closest.price,
      pctOver,
      suggestedCap,
      currency: requirements.currency,
    };
  }, [recommendations, requirements]);

  // Quick compare spec rows
  const compareSpecKeys = useMemo(() => {
    const keys = new Set<string>();
    recommendations.slice(0, 4).forEach((r) => {
      Object.keys(r.product.specs).forEach((k) => keys.add(k));
    });
    return Array.from(keys).filter((k) => {
      if (!diffOnly) return true;
      const vals = recommendations.slice(0, 4).map((r) => r.product.specs[k] || "—");
      return new Set(vals).size > 1;
    });
  }, [diffOnly, recommendations]);

  const poolCount = useMemo(() => getAllAvailableProducts(includeDemo).length, [includeDemo]);

  // Render conversation panel content (reused for desktop side panel + mobile sheet)
  const chatPanelBody = (
    <div className="flex h-full flex-col bg-surface">
      <div className="flex h-14 items-center justify-between border-b border-line px-4">
        <span className="inline-flex items-center gap-2 font-display text-[15px] font-bold text-foreground">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-lavender/25 text-ink dark:text-lavender">
            <Bot className="h-4 w-4" />
          </span>
          Ask ShopWise
        </span>
        <button
          type="button"
          onClick={() => {
            setChatOpenDesktop(false);
            setChatOpenMobile(false);
          }}
          className="rounded-lg p-1.5 text-muted-foreground hover:bg-surface-muted hover:text-foreground cursor-pointer"
          aria-label="Close conversation panel"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 ? (
          <div className="rounded-[14px] bg-lavender/15 p-4 text-[13.5px] leading-relaxed text-foreground">
            Tell me what you need and your budget. Once picks appear, ask follow-ups like comparing battery life or swapping priorities.
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`flex gap-2 ${m.role === "user" ? "justify-end" : "justify-start"}`}
            >
              {m.role === "assistant" && (
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-lavender/25 text-ink dark:text-lavender">
                  <Bot className="h-3.5 w-3.5" />
                </span>
              )}
              <div
                className={`max-w-[85%] rounded-[14px] px-3.5 py-2.5 text-[13.5px] leading-relaxed ${
                  m.role === "user"
                    ? "bg-midnight text-white"
                    : "bg-lavender/18 text-foreground border border-lavender/30"
                }`}
              >
                <p>{m.content}</p>
                {m.followUpQuestions && m.followUpQuestions.length > 0 && (
                  <div className="mt-2 space-y-1 border-t border-line/60 pt-2">
                    {m.followUpQuestions.map((fq) => (
                      <button
                        key={fq}
                        type="button"
                        onClick={() => setInput(fq + " ")}
                        className="block w-full rounded-lg bg-surface px-2.5 py-1.5 text-left text-[12px] text-foreground hover:bg-surface-muted cursor-pointer"
                      >
                        {fq}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {m.role === "user" && (
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-midnight text-white">
                  <User className="h-3.5 w-3.5" />
                </span>
              )}
            </div>
          ))
        )}
      </div>

      {/* Sticky 52px Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!input.trim()) {
            toast.info("Type a question first");
            return;
          }
          void sendMessage(input);
        }}
        className="border-t border-line p-3 bg-surface"
      >
        <div className="flex h-[52px] items-center gap-2 rounded-[12px] border border-line bg-background px-3 focus-within:border-marigold">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a follow-up or new search…"
            className="min-w-0 flex-1 bg-transparent text-[14px] text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          <motion.button
            type="submit"
            key={sendSpin}
            initial={sendSpin > 0 ? { rotate: 0, x: 0 } : false}
            animate={sendSpin > 0 ? { rotate: 45, x: 2 } : { rotate: 0, x: 0 }}
            transition={{ duration: 0.2 }}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-marigold text-ink cursor-pointer"
            aria-label="Send message"
            title={input.trim() ? "Send" : "Type a question first"}
          >
            <Send className="h-4 w-4" />
          </motion.button>
        </div>
      </form>
    </div>
  );

  return (
    <AppShell
      title="Shopping assistant"
      subtitle="Describe what you need and compare ranked picks with transparent scores and reasons."
      actions={
        <>
          <Button variant="outline" size="sm" onClick={() => setWeightsDrawerOpen(true)}>
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Scoring weights
          </Button>
          <Button variant="outline" size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            Add product link
          </Button>
          {!chatOpenDesktop && (
            <Button
              size="sm"
              className="hidden xl:inline-flex"
              onClick={() => setChatOpenDesktop(true)}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              Ask ShopWise
            </Button>
          )}
        </>
      }
    >
      {/* Single Official Store Attribution Banner */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-line bg-surface px-4 py-2.5 text-[13px]">
        <span className="inline-flex items-center gap-2 text-muted-foreground">
          <Info className="h-4 w-4 shrink-0 text-mist dark:text-lavender" />
          {includeDemo
            ? "Products link to official Indian brand stores. Prices are indicative — click View on store to confirm live price and stock."
            : "Built-in catalog hidden. Showing only links or items you added."}
        </span>
        <button
          type="button"
          onClick={toggleSampleData}
          className="rounded-full border border-line bg-surface-muted px-3 py-1 text-[12px] font-semibold text-foreground hover:border-foreground/40 cursor-pointer"
        >
          {includeDemo ? "Hide built-in catalog" : "Show built-in catalog"}
        </button>
      </div>

      {/* Main Layout: Results (max 880px) + Right Chat Panel (380px on xl) */}
      <div className="flex items-start gap-6">
        <div className="min-w-0 flex-1 max-w-[880px] space-y-5">
          {/* "You asked for" Editable Chip Bar */}
          {requirements && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[13px] font-medium text-muted-foreground mr-1">
                You asked for
              </span>

              {/* Category Chip */}
              {editingChip === "category" ? (
                <select
                  autoFocus
                  value={requirements.category ?? "laptops"}
                  onChange={(e) => handleCategoryEdit(e.target.value as ProductCategory)}
                  onBlur={() => setEditingChip(null)}
                  className="h-8 rounded-full border border-marigold bg-surface px-3 text-[13px] font-medium"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              ) : (
                <motion.button
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.04 }}
                  type="button"
                  onClick={() => setEditingChip("category")}
                  className="rounded-full border border-line bg-surface px-3 py-1 text-[13px] font-medium text-foreground hover:border-marigold cursor-pointer"
                >
                  {getCategoryLabel(requirements.category)}
                </motion.button>
              )}

              {/* Budget Chip */}
              {editingChip === "budget" ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSaveBudgetEdit();
                  }}
                  className="inline-flex items-center gap-1"
                >
                  <input
                    autoFocus
                    type="number"
                    value={chipBudgetDraft}
                    onChange={(e) => setChipBudgetDraft(e.target.value)}
                    placeholder="60000"
                    className="h-8 w-28 rounded-full border border-marigold bg-surface px-3 text-[13px] tabular-nums"
                  />
                  <Button type="submit" size="sm" className="h-8 rounded-full px-3">
                    Save
                  </Button>
                </form>
              ) : (
                <motion.button
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.08 }}
                  type="button"
                  onClick={() => {
                    setChipBudgetDraft(requirements.maxBudget ? String(requirements.maxBudget) : "");
                    setEditingChip("budget");
                  }}
                  className="rounded-full border border-line bg-surface px-3 py-1 text-[13px] font-medium text-foreground hover:border-marigold tabular-nums cursor-pointer"
                >
                  {requirements.maxBudget
                    ? `Under ${formatCurrency(requirements.maxBudget, requirements.currency)}`
                    : "Set budget"}
                </motion.button>
              )}

              {requirements.intendedUsage && (
                <motion.span
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.12 }}
                  className="rounded-full border border-line bg-surface px-3 py-1 text-[13px] font-medium text-foreground"
                >
                  {requirements.intendedUsage}
                </motion.span>
              )}

              <button
                type="button"
                onClick={() => {
                  setChatOpenDesktop(true);
                  setChatOpenMobile(true);
                }}
                className="rounded-full border border-dashed border-line px-3 py-1 text-[13px] text-muted-foreground hover:border-marigold hover:text-foreground cursor-pointer"
              >
                + Add preference
              </button>
            </div>
          )}

          {/* Error State */}
          {errorState && (
            <div className="flex items-center justify-between gap-3 rounded-[16px] border border-chilli/40 bg-chilli/12 p-4 text-[14px]">
              <span className="font-medium text-foreground">{errorState}</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => lastSubmitted && void sendMessage(lastSubmitted)}
              >
                Retry
              </Button>
            </div>
          )}

          {/* Loading Thinking Stepper */}
          {loading && (
            <div className="space-y-4">
              <div className="rounded-[16px] border border-lavender/35 bg-lavender/14 p-5">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px]">
                  {THINKING_STEPS.map((step, i) => {
                    const done = i < thinkingStep;
                    const active = i === thinkingStep;
                    return (
                      <span
                        key={step}
                        className={`inline-flex items-center gap-1.5 font-medium ${
                          done
                            ? "text-[#11805D] dark:text-mint"
                            : active
                            ? "text-foreground"
                            : "text-muted-foreground"
                        }`}
                      >
                        {done ? (
                          <CheckCircle2 className="h-4 w-4 text-mint" />
                        ) : (
                          <span
                            className={`h-2.5 w-2.5 rounded-full ${
                              active ? "bg-marigold animate-pulse" : "bg-line"
                            }`}
                          />
                        )}
                        {step}
                      </span>
                    );
                  })}
                </div>
                <p className="mt-2.5 text-[12px] text-muted-foreground tabular-nums">
                  Checking {poolCount} product(s) against your criteria…
                </p>
              </div>
              {[1, 2].map((n) => (
                <div
                  key={n}
                  className="h-44 rounded-[16px] border border-line bg-surface shimmer-bar"
                />
              ))}
            </div>
          )}

          {/* Empty State */}
          {!loading && recommendations.length === 0 && !errorState && (
            <div className="rounded-[16px] border border-line bg-surface p-8 sm:p-10">
              <h2 className="font-display text-[1.4rem] font-bold text-foreground">
                Nothing here yet. Tell us what you need.
              </h2>
              <p className="mt-1.5 text-[0.9375rem] text-muted-foreground">
                Start with a plain sentence and a budget. ShopWise will rank the options and show clear reasons.
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendMessage(input);
                }}
                className="mt-5 flex flex-col gap-2 sm:flex-row"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="e.g. Laptop for coding under ₹60,000"
                  className="h-11 flex-1 rounded-[10px] border border-line bg-background px-3.5 text-[14px] text-foreground placeholder:text-muted-foreground focus:border-marigold focus:outline-none"
                />
                <Button type="submit">Find products</Button>
              </form>
              <div className="mt-4 flex flex-wrap gap-2">
                {STARTER_PROMPTS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => void sendMessage(p)}
                    className="rounded-full border border-line bg-surface-muted px-3.5 py-1.5 text-[13px] font-medium text-foreground hover:border-marigold cursor-pointer"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Results */}
          {!loading && recommendations.length > 0 && (
            <div className="space-y-5">
              {/* Budget Overrun Alert (above verdict) */}
              {budgetOverrunAlert && (
                <motion.div
                  initial={{ opacity: 0, y: -12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-[16px] border border-marigold/60 bg-marigold/18 p-4 text-ink dark:text-white"
                >
                  <div className="flex items-start gap-2.5 text-[14px] font-medium">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#9A6700] dark:text-marigold" />
                    <span>
                      None of these are under{" "}
                      {formatCurrency(requirements?.maxBudget, budgetOverrunAlert.currency)}. The
                      closest is{" "}
                      <strong className="tabular-nums">
                        {formatCurrency(budgetOverrunAlert.closestPrice, budgetOverrunAlert.currency)}
                      </strong>{" "}
                      ({budgetOverrunAlert.pctOver}% over).
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      onClick={() => {
                        if (!requirements) return;
                        const nextReq = {
                          ...requirements,
                          maxBudget: budgetOverrunAlert.suggestedCap,
                        };
                        setRequirements(nextReq);
                        void runRecommendation(nextReq);
                      }}
                    >
                      Raise budget to{" "}
                      {formatCurrency(budgetOverrunAlert.suggestedCap, budgetOverrunAlert.currency)}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void sendMessage("Relax specs to fit my budget")}
                    >
                      Relax specs
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (!requirements) return;
                        const nextReq = { ...requirements, allowBudgetFlexibility: true };
                        setRequirements(nextReq);
                        void runRecommendation(nextReq);
                      }}
                    >
                      Show closest options
                    </Button>
                  </div>
                </motion.div>
              )}

              {/* Lavender Verdict Card */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-start gap-3.5 rounded-[16px] border border-lavender/40 bg-lavender/14 p-5"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-lavender/30 text-ink dark:text-lavender">
                  <Bot className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0 space-y-1">
                  <p className="font-display text-[17px] font-bold leading-snug text-foreground">
                    {cleanDisplayName(topPick?.verdict_line || topPick?.whySelected)}
                  </p>
                  {overview && (
                    <p className="text-[13.5px] leading-relaxed text-muted-foreground">
                      {overview}
                    </p>
                  )}
                </div>
              </motion.div>

              {/* Top Pick Card (Horizontal) */}
              {topPick && (() => {
                const p = topPick.product;
                const displayName = cleanDisplayName(p.name);
                const displayBrand = cleanDisplayName(p.brand);
                const delta = getBudgetDelta(p.price, requirements?.maxBudget, p.currency);
                const fits = (topPick.why_it_fits ?? topPick.advantages ?? []).slice(0, 3);
                const watchOut = (topPick.watch_out_for ?? topPick.disadvantages ?? []).slice(0, 2);
                const notVerified = topPick.not_verified ?? topPick.missingInformation ?? [];
                const inWish = wishlistIds.includes(p.id);
                const inComp = compareIds.includes(p.id);

                return (
                  <motion.article
                    layout
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ type: "spring", stiffness: 260, damping: 24 }}
                    className="overflow-hidden rounded-[16px] border border-line bg-surface transition-colors hover:border-marigold/60"
                  >
                    <div className="flex flex-col sm:flex-row">
                      {/* Soft tinted image panel (220px max) */}
                      <div className="relative shrink-0 bg-surface-muted sm:w-[220px] min-h-[180px]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={p.imageUrl}
                          alt={displayName}
                          className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.04]"
                        />
                        <motion.span
                          layoutId="best-pick-stamp"
                          initial={{ scale: 1.4, rotate: -10, opacity: 0 }}
                          animate={{ scale: 1, rotate: -3, opacity: 1 }}
                          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                          className="absolute left-3 top-3 rounded-[4px] bg-marigold px-2.5 py-0.5 text-[12px] font-bold text-ink shadow-sm"
                        >
                          Best pick
                        </motion.span>
                        {p.isDemo && (
                          <span className="absolute bottom-2.5 left-3 rounded-[4px] bg-[#1A1838]/75 px-2 py-0.5 text-[11px] font-medium text-white">
                            Sample
                          </span>
                        )}
                      </div>

                      <div className="flex flex-1 flex-col p-5">
                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0">
                            <p className="text-[12.5px] font-medium text-muted-foreground">
                              {displayBrand}
                            </p>
                            <Link
                              href={`/product/${p.id}`}
                              className="font-display text-[1.25rem] font-bold leading-snug text-foreground hover:text-marigold transition-colors"
                            >
                              {displayName}
                            </Link>
                            <div className="mt-2 flex flex-wrap items-center gap-2">
                              <span className="font-display text-[1.5rem] font-bold tabular-nums leading-none text-foreground">
                                {formatCurrency(p.price, p.currency)}
                              </span>
                              {delta.status !== "none" && (
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-[12px] font-medium tabular-nums ${delta.chipClass}`}
                                >
                                  {delta.label}
                                </span>
                              )}
                            </div>
                          </div>

                          <ScoreRing score={topPick.score.total} size={64} showLabel label="ShopWise score" />
                        </div>

                        {/* Why it fits + Watch out for */}
                        <div className="mt-4 grid gap-3 sm:grid-cols-2 text-[13.5px]">
                          <div>
                            <p className="mb-1.5 text-[12.5px] font-semibold text-foreground">
                              Why it fits
                            </p>
                            <ul className="space-y-1 text-muted-foreground">
                              {fits.map((line) => (
                                <li key={line} className="flex items-start gap-2">
                                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-mint" />
                                  <span>{line}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <p className="mb-1.5 text-[12.5px] font-semibold text-foreground">
                              Watch out for
                            </p>
                            <ul className="space-y-1 text-muted-foreground">
                              {watchOut.map((line) => (
                                <li key={line} className="flex items-start gap-2">
                                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-chilli" />
                                  <span>{line}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        {/* 5 mini sub-score bars (strict mint / marigold / chilli) */}
                        <div className="mt-4 grid grid-cols-5 gap-2">
                          {[
                            { label: "Match", val: topPick.score.requirementMatch },
                            { label: "Specs", val: topPick.score.specifications },
                            { label: "Value", val: topPick.score.valueForMoney },
                            { label: "Reviews", val: topPick.score.reviewEvidence },
                            { label: "Warranty", val: topPick.score.warrantySupport },
                          ].map((sub, i) => (
                            <div key={sub.label} title={`${sub.label}: ${sub.val}/100`}>
                              <div className="flex items-center justify-between text-[11px] mb-1">
                                <span className="text-muted-foreground truncate">{sub.label}</span>
                                <span className={`font-semibold tabular-nums ${getScoreTextClass(sub.val)}`}>
                                  {sub.val}
                                </span>
                              </div>
                              <div className="h-1.5 w-full overflow-hidden rounded-full bg-line">
                                <motion.div
                                  initial={{ scaleX: 0 }}
                                  animate={{ scaleX: sub.val / 100 }}
                                  transition={{ duration: 0.55, delay: i * 0.06 }}
                                  className={`h-full origin-left rounded-full ${getScoreBarClass(sub.val)}`}
                                />
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Collapsed "Not verified yet" */}
                        {notVerified.length > 0 && (
                          <div className="mt-3">
                            <button
                              type="button"
                              onClick={() =>
                                setUnverifiedOpenId(unverifiedOpenId === p.id ? null : p.id)
                              }
                              className="inline-flex items-center gap-1.5 text-[12.5px] text-muted-foreground hover:text-foreground cursor-pointer"
                            >
                              <Info className="h-3.5 w-3.5" />
                              {notVerified.length} things not verified yet
                              <ChevronDown
                                className={`h-3.5 w-3.5 transition-transform ${
                                  unverifiedOpenId === p.id ? "rotate-180" : ""
                                }`}
                              />
                            </button>
                            <AnimatePresence initial={false}>
                              {unverifiedOpenId === p.id && (
                                <motion.ul
                                  initial={{ height: 0, opacity: 0 }}
                                  animate={{ height: "auto", opacity: 1 }}
                                  exit={{ height: 0, opacity: 0 }}
                                  className="mt-1.5 space-y-0.5 overflow-hidden pl-5 text-[12px] text-muted-foreground list-disc"
                                >
                                  {notVerified.map((item) => (
                                    <li key={item}>{item}</li>
                                  ))}
                                </motion.ul>
                              )}
                            </AnimatePresence>
                          </div>
                        )}

                        {/* Actions */}
                        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3.5">
                          {p.productUrl && (
                            <a
                              href={p.productUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <Button size="sm">View on store</Button>
                            </a>
                          )}
                          <Link href={`/product/${p.id}`}>
                            <Button variant={p.productUrl ? "outline" : "default"} size="sm">
                              View details
                            </Button>
                          </Link>
                          <Button
                            variant={inComp ? "secondary" : "outline"}
                            size="sm"
                            onClick={() => handleToggleCompare(p)}
                          >
                            {inComp ? <Check className="h-3.5 w-3.5" /> : <Scale className="h-3.5 w-3.5" />}
                            {inComp ? "Comparing" : "Compare"}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleToggleWishlist(p)}
                          >
                            <Heart className={`h-3.5 w-3.5 ${inWish ? "fill-chilli text-chilli" : ""}`} />
                            {inWish ? "Saved" : "Save"}
                          </Button>
                        </div>
                      </div>
                    </div>
                  </motion.article>
                );
              })()}

              {/* Runner-up Rows (compact, expandable) */}
              {runners.length > 0 && (
                <div className="space-y-3">
                  {runners.map((rec, idx) => {
                    const p = rec.product;
                    const name = cleanDisplayName(p.name);
                    const isOpen = expandedRunnerId === p.id;
                    const inComp = compareIds.includes(p.id);
                    const inWish = wishlistIds.includes(p.id);
                    const deltas = rec.vs_top_pick ?? [];

                    return (
                      <motion.div
                        key={p.id}
                        layout
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.08 }}
                        className="overflow-hidden rounded-[16px] border border-line bg-surface transition-colors hover:border-foreground/30"
                      >
                        <button
                          type="button"
                          onClick={() => setExpandedRunnerId(isOpen ? null : p.id)}
                          className="flex w-full items-center gap-4 p-3.5 text-left cursor-pointer"
                        >
                          <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-[10px] bg-surface-muted">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={p.imageUrl} alt={name} className="h-full w-full object-cover" />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[12px] font-semibold text-muted-foreground tabular-nums">
                                #{idx + 2}
                              </span>
                              <span className="font-display text-[16px] font-bold text-foreground truncate">
                                {name}
                              </span>
                              {p.isDemo && (
                                <span className="rounded-[4px] bg-surface-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                                  Sample
                                </span>
                              )}
                            </div>

                            {deltas.length > 0 && (
                              <div className="mt-1.5 flex flex-wrap gap-1.5">
                                {deltas.map((d) => (
                                  <span
                                    key={d.label}
                                    className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-medium tabular-nums ${
                                      d.tone === "mint"
                                        ? "bg-mint/20 text-[#11805D] dark:text-mint"
                                        : d.tone === "chilli"
                                        ? "bg-chilli/18 text-[#9E2A1C] dark:text-chilli"
                                        : "bg-surface-muted text-muted-foreground"
                                    }`}
                                  >
                                    {d.label}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className="flex shrink-0 items-center gap-3">
                            <span className="hidden font-display text-[15px] font-bold tabular-nums sm:inline">
                              {formatCurrency(p.price, p.currency)}
                            </span>
                            <ScoreRing score={rec.score.total} size={46} strokeWidth={4} />
                          </div>
                        </button>

                        <AnimatePresence initial={false}>
                          {isOpen && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              className="overflow-hidden border-t border-line"
                            >
                              <div className="p-4 space-y-3 text-[13.5px]">
                                <p className="text-foreground font-medium">
                                  {rec.verdict_line ?? rec.whySelected}
                                </p>
                                <div className="grid gap-3 sm:grid-cols-2">
                                  <ul className="space-y-1 text-muted-foreground">
                                    {(rec.why_it_fits ?? rec.advantages ?? []).slice(0, 3).map((x) => (
                                      <li key={x} className="flex items-start gap-2">
                                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mint" />
                                        <span>{x}</span>
                                      </li>
                                    ))}
                                  </ul>
                                  <ul className="space-y-1 text-muted-foreground">
                                    {(rec.watch_out_for ?? rec.disadvantages ?? []).slice(0, 2).map((x) => (
                                      <li key={x} className="flex items-start gap-2">
                                        <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-chilli" />
                                        <span>{x}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                                <div className="flex flex-wrap gap-2 pt-1">
                                  {p.productUrl && (
                                    <a
                                      href={p.productUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                    >
                                      <Button size="sm">View on store</Button>
                                    </a>
                                  )}
                                  <Link href={`/product/${p.id}`}>
                                    <Button variant={p.productUrl ? "outline" : "default"} size="sm">
                                      View details
                                    </Button>
                                  </Link>
                                  <Button
                                    variant={inComp ? "secondary" : "outline"}
                                    size="sm"
                                    onClick={() => handleToggleCompare(p)}
                                  >
                                    {inComp ? "Comparing" : "Compare"}
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleToggleWishlist(p)}
                                  >
                                    <Heart className={`h-3.5 w-3.5 ${inWish ? "fill-chilli text-chilli" : ""}`} />
                                    {inWish ? "Saved" : "Save"}
                                  </Button>
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    );
                  })}
                </div>
              )}

              {/* Quick Compare Table (collapsed by default) */}
              <div className="overflow-hidden rounded-[16px] border border-line bg-surface">
                <button
                  type="button"
                  onClick={() => setQuickCompareOpen((v) => !v)}
                  className="flex w-full items-center justify-between px-5 py-3.5 text-[14px] font-semibold text-foreground hover:bg-surface-muted/50 cursor-pointer"
                >
                  <span>Compare all side by side</span>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${quickCompareOpen ? "rotate-180" : ""}`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {quickCompareOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden border-t border-line"
                    >
                      <div className="flex items-center justify-end px-4 py-2 bg-surface-muted/40 border-b border-line">
                        <label className="inline-flex items-center gap-2 text-[12.5px] text-muted-foreground cursor-pointer">
                          <input
                            type="checkbox"
                            checked={diffOnly}
                            onChange={(e) => setDiffOnly(e.target.checked)}
                            className="accent-[#FFB627]"
                          />
                          Show differences only
                        </label>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[600px] border-collapse text-[13px]">
                          <thead>
                            <tr className="border-b border-line bg-surface-muted/40">
                              <th className="sticky left-0 bg-surface p-3 text-left font-semibold text-muted-foreground w-36">
                                Spec
                              </th>
                              {recommendations.slice(0, 4).map((r) => (
                                <th key={r.product.id} className="p-3 text-left font-display font-bold">
                                  {cleanDisplayName(r.product.name)}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-line">
                            <tr>
                              <td className="sticky left-0 bg-surface p-3 font-medium text-muted-foreground">
                                Price
                              </td>
                              {(() => {
                                const prices = recommendations
                                  .slice(0, 4)
                                  .map((r) => r.product.price)
                                  .filter((x): x is number => x !== null);
                                const min = prices.length ? Math.min(...prices) : null;
                                return recommendations.slice(0, 4).map((r) => (
                                  <td
                                    key={r.product.id}
                                    className={`p-3 tabular-nums font-semibold ${
                                      min !== null && r.product.price === min
                                        ? "bg-mint/15 text-[#11805D] dark:text-mint"
                                        : ""
                                    }`}
                                  >
                                    {formatCurrency(r.product.price, r.product.currency)}
                                  </td>
                                ));
                              })()}
                            </tr>
                            {compareSpecKeys.map((k) => (
                              <tr key={k}>
                                <td className="sticky left-0 bg-surface p-3 font-medium text-muted-foreground">
                                  {k}
                                </td>
                                {recommendations.slice(0, 4).map((r) => (
                                  <td key={r.product.id} className="p-3">
                                    {r.product.specs[k] || "—"}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Suggested follow-ups */}
              <div className="flex flex-wrap gap-2 pt-1">
                {SUGGESTED_FOLLOWUPS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => void sendMessage(f)}
                    className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-[13px] font-medium text-foreground hover:border-marigold cursor-pointer"
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Desktop Right-side Conversation Panel (380px on xl) */}
        {chatOpenDesktop && (
          <aside className="hidden w-[380px] shrink-0 overflow-hidden rounded-[16px] border border-line xl:flex flex-col sticky top-20 h-[calc(100vh-112px)]">
            {chatPanelBody}
          </aside>
        )}
      </div>

      {/* Compare Tray (slides up above mobile bottom tab bar when 2+ selected) */}
      <AnimatePresence>
        {compareIds.length >= 2 && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            className="fixed bottom-[72px] left-4 right-4 z-40 mx-auto flex max-w-xl items-center justify-between gap-3 rounded-[14px] bg-midnight px-4 py-3 text-white shadow-xl lg:bottom-5"
          >
            <span className="text-[13.5px] font-medium tabular-nums">
              {compareIds.length} products selected to compare
            </span>
            <Link href="/compare">
              <Button size="sm">Open compare</Button>
            </Link>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Floating "Ask" Button (stacked ABOVE compare tray and bottom tab bar) */}
      <button
        type="button"
        onClick={() => setChatOpenMobile(true)}
        className={`fixed right-4 z-40 inline-flex h-11 items-center gap-2 rounded-full bg-marigold px-4 text-[14px] font-bold text-ink shadow-lg xl:hidden cursor-pointer ${
          compareIds.length >= 2 ? "bottom-[132px] lg:bottom-20" : "bottom-[76px] lg:bottom-6"
        }`}
      >
        <MessageSquare className="h-4 w-4" />
        Ask
      </button>

      {/* Mobile / Tablet Chat Bottom Sheet */}
      <AnimatePresence>
        {chatOpenMobile && (
          <div className="fixed inset-0 z-[75] flex items-end xl:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setChatOpenMobile(false)}
              className="fixed inset-0 bg-[#08061a]/65"
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 280, damping: 30 }}
              className="relative z-10 h-[78vh] w-full overflow-hidden rounded-t-[20px] border-t border-line bg-surface"
            >
              {chatPanelBody}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Scoring Weights Right Drawer */}
      <AnimatePresence>
        {weightsDrawerOpen && (
          <div className="fixed inset-0 z-[75] flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setWeightsDrawerOpen(false)}
              className="fixed inset-0 bg-[#08061a]/55"
            />
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 280, damping: 30 }}
              className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-line bg-surface p-6 shadow-2xl overflow-y-auto"
            >
              <div className="mb-5 flex items-center justify-between border-b border-line pb-4">
                <div>
                  <h2 className="font-display text-[1.25rem] font-bold">Scoring weights</h2>
                  <p className="text-[13px] text-muted-foreground">
                    Changes re-rank results immediately.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setWeightsDrawerOpen(false)}
                  className="rounded-lg p-1.5 hover:bg-surface-muted cursor-pointer"
                  aria-label="Close scoring weights"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <ScoringWeightsEditor weights={weights} onChange={handleWeightsChange} compact />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <AddProductModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSave={(product) => {
          addCustomProduct(product);
          if (requirements) void runRecommendation(requirements);
        }}
      />
    </AppShell>
  );
}

export default function ShopPage() {
  return (
    <Suspense
      fallback={
        <div className="p-10 text-center text-[14px] text-muted-foreground">
          Loading shopping assistant…
        </div>
      }
    >
      <ShopAssistantContent />
    </Suspense>
  );
}
