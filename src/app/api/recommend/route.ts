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
  items: {
    productId: string;
    whySelected: string;
    advantages: string[];
    disadvantages: string[];
    tradeOffs: string[];
  }[];
  overview: string;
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
Do NOT invent any specs, prices, URLs, or reviews. Never claim a product is universally the best.

User Requirements:
${JSON.stringify(req, null, 2)}

Candidates:
${JSON.stringify(compactCandidates, null, 2)}

Return JSON:
{
  "overview": "2-sentence helpful summary referencing trade-offs and demo/verification status if applicable.",
  "items": [
    {
      "productId": "exact id",
      "whySelected": "concise rationale tied directly to user requirements",
      "advantages": ["up to 3 factual pros"],
      "disadvantages": ["up to 3 factual cons"],
      "tradeOffs": ["1-2 honest trade-offs"]
    }
  ]
}`;

  const { data } = await generateStructuredJson<GeminiEnrichment>(
    prompt,
    "You are ShopWise AI's transparent recommendation analyst. Explain trade-offs honestly without hallucinating product facts."
  );

  if (data?.items) {
    const map = new Map(data.items.map((it) => [it.productId, it]));
    const enriched = recommendations.map((rec) => {
      const extra = map.get(rec.product.id);
      if (!extra) return rec;
      return {
        ...rec,
        whySelected: extra.whySelected || rec.whySelected,
        advantages: extra.advantages?.length ? extra.advantages : rec.advantages,
        disadvantages: extra.disadvantages?.length ? extra.disadvantages : rec.disadvantages,
        tradeOffs: extra.tradeOffs?.length ? extra.tradeOffs : rec.tradeOffs,
      };
    });

    return NextResponse.json({
      recommendations: enriched,
      overview: data.overview,
      aiPowered: true,
      disclaimer:
        "Scores reflect ShopWise AI's configurable heuristic — not an objective universal quality ranking.",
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
