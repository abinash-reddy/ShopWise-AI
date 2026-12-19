import { NextResponse } from "next/server";
import { z } from "zod";
import { generateStructuredJson, isGeminiConfigured } from "@/lib/gemini";
import { checkRateLimit, getClientKey } from "@/lib/rate-limit";
import { buildRecommendations } from "@/lib/scoring";
import { DEFAULT_SCORING_WEIGHTS, type Product, type ShoppingRequirements } from "@/types/shopwise";

const RecommendSchema = z.object({
  requirements: z.object({
    rawQuery: z.string().min(1),
    category: z.string().nullable().optional(),
    intendedUsage: z.string().nullable().optional(),
    minBudget: z.number().nullable().optional(),
    maxBudget: z.number().nullable().optional(),
    currency: z.string().default("INR"),
    country: z.string().optional(),
    requiredSpecs: z.array(z.string()).default([]),
    optionalSpecs: z.array(z.string()).default([]),
    preferredBrands: z.array(z.string()).default([]),
    excludedBrands: z.array(z.string()).default([]),
    allowBudgetFlexibility: z.boolean().optional(),
  }),
  products: z.array(z.any()).min(1).max(30),
  weights: z
    .object({
      requirementMatch: z.number().min(0).max(100),
      specifications: z.number().min(0).max(100),
      valueForMoney: z.number().min(0).max(100),
      reviewEvidence: z.number().min(0).max(100),
      warrantySupport: z.number().min(0).max(100),
    })
    .optional(),
});

interface GeminiEnrichment {
  items?: {
    productId?: string;
    verdict_line?: string;
    why_it_fits?: string[];
    watch_out_for?: string[];
    not_verified?: string[];
    vs_top_pick_notes?: string[];
  }[];
  overview?: string;
}

export async function POST(request: Request) {
  const rl = checkRateLimit(getClientKey(request, "recommend"), 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please wait before regenerating recommendations." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = RecommendSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request data", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const req = parsed.data.requirements as ShoppingRequirements;
  const products = parsed.data.products as Product[];
  const weights = parsed.data.weights ?? DEFAULT_SCORING_WEIGHTS;

  // Deterministic transparent heuristic scoring always runs first
  const recommendations = buildRecommendations(products, req, weights);

  if (!isGeminiConfigured() || recommendations.length === 0) {
    return NextResponse.json({
      recommendations,
      overview:
        recommendations.length > 0
          ? `Ranked ${recommendations.length} candidate(s) using ShopWise AI's configurable heuristic weights (Requirement Match ${weights.requirementMatch}%, Specs ${weights.specifications}%, Value ${weights.valueForMoney}%, Reviews ${weights.reviewEvidence}%, Warranty ${weights.warrantySupport}%).`
          : "No products matched your current filters. Try relaxing your budget or adding a product URL manually.",
      aiPowered: false,
      disclaimer:
        "Scores reflect ShopWise AI's configurable heuristic — not an objective universal quality ranking.",
    });
  }

  const compactCandidates = recommendations.map((r) => ({
    id: r.product.id,
    name: r.product.name,
    brand: r.product.brand,
    price: r.product.price,
    currency: r.product.currency,
    specs: r.product.specs,
    warranty: r.product.warranty,
    badge: r.badge,
    heuristicScore: r.score.total,
    satisfied: r.satisfiedRequirements,
    unsatisfied: r.unsatisfiedRequirements,
    missingInfo: r.missingInformation,
    isDemo: Boolean(r.product.isDemo),
  }));

  const prompt = `
Analyze these already-scored shopping candidates against the user's requirements.
STRICT RULES:
- Only mention specs that appear in the provided product data. Never invent specs, prices, URLs, ratings, or numbers.
- Do NOT say "Matches category" in why_it_fits. Tie reasons directly to the user's use case (e.g. "16 GB RAM handles IDEs and Docker").
- Do NOT repeat budget overrun/under-budget amounts in watch_out_for (those are shown separately in the price chip).
- For vs_top_pick_notes, include ONLY qualitative differences (price and spec number deltas are computed in code). Leave empty [] for the #1 ranked item.

User Requirements:
${JSON.stringify(req, null, 2)}

Candidates:
${JSON.stringify(compactCandidates, null, 2)}

Return JSON:
{
  "overview": "1-2 concise sentences summarizing the shortlist and main trade-off.",
  "items": [
    {
      "productId": "exact id",
      "verdict_line": "1 crisp sentence summarizing why it fits or trails",
      "why_it_fits": ["2-3 specific reasons tied to user's use case"],
      "watch_out_for": ["max 2 concrete trade-offs, no budget repeats"],
      "not_verified": ["short list of missing/unverified details"],
      "vs_top_pick_notes": ["optional short qualitative note for runner-ups, [] for #1"]
    }
  ]
}`;

  const { data } = await generateStructuredJson<GeminiEnrichment>(
    prompt,
    "You are ShopWise's concise shopping analyst. Only reference provided product data. Never invent specs or numbers."
  );

  const safeStringArray = (val: unknown, max: number): string[] =>
    Array.isArray(val)
      ? val
          .filter((x): x is string => typeof x === "string" && x.trim().length > 0)
          .map((x) => x.trim())
          .slice(0, max)
      : [];

  if (data?.items && Array.isArray(data.items)) {
    const map = new Map(
      data.items
        .filter((it) => typeof it?.productId === "string")
        .map((it) => [it.productId!, it])
    );

    const enriched = recommendations.map((rec) => {
      const extra = map.get(rec.product.id);
      if (!extra) return rec;

      const whyItFits = safeStringArray(extra.why_it_fits, 3).filter(
        (l) => !l.toLowerCase().startsWith("matches category")
      );
      const watchOut = safeStringArray(extra.watch_out_for, 2).filter(
        (l) =>
          !l.toLowerCase().includes("over budget") &&
          !l.toLowerCase().includes("under budget")
      );
      const notVerified = safeStringArray(extra.not_verified, 5);
      const verdictLine =
        typeof extra.verdict_line === "string" && extra.verdict_line.trim()
          ? extra.verdict_line.trim()
          : rec.verdict_line ?? rec.whySelected;

      // Preserve code-computed numeric deltas FIRST; append at most 1 qualitative note if present
      const existingDeltas = rec.vs_top_pick ?? [];
      const qualNotes = safeStringArray(extra.vs_top_pick_notes, 1).map((label) => ({
        label,
        tone: "neutral" as const,
      }));

      return {
        ...rec,
        whySelected: verdictLine,
        verdict_line: verdictLine,
        why_it_fits: whyItFits.length > 0 ? whyItFits : rec.why_it_fits,
        watch_out_for: watchOut.length > 0 ? watchOut : rec.watch_out_for,
        not_verified: notVerified.length > 0 ? notVerified : rec.not_verified,
        vs_top_pick: [...existingDeltas, ...qualNotes].slice(0, 3),
        advantages: whyItFits.length > 0 ? whyItFits : rec.advantages,
        disadvantages: watchOut.length > 0 ? watchOut : rec.disadvantages,
      };
    });

    return NextResponse.json({
      recommendations: enriched,
      overview:
        typeof data.overview === "string" && data.overview.trim()
          ? data.overview.trim()
          : `Ranked ${enriched.length} option(s) based on your priorities.`,
      aiPowered: true,
      disclaimer:
        "Scores reflect ShopWise's configurable weights — not an objective universal ranking.",
    });
  }

  return NextResponse.json({
    recommendations,
    overview:
      "Generated using ShopWise AI's heuristic engine (Gemini narrative enrichment was unavailable).",
    aiPowered: false,
    disclaimer:
      "Scores reflect ShopWise AI's configurable heuristic — not an objective universal quality ranking.",
  });
}
