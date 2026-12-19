import { NextResponse } from "next/server";
import { z } from "zod";
import { generateStructuredJson, isGeminiConfigured } from "@/lib/gemini";
import { checkRateLimit, getClientKey } from "@/lib/rate-limit";
import { parseRequirementsHeuristic } from "@/lib/product-parser";
import type { ShoppingRequirements } from "@/types/shopwise";

const ProductSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  brand: z.string(),
  category: z.string(),
  price: z.number().nullable(),
  currency: z.string(),
  specs: z.record(z.string(), z.string()),
  warranty: z.string().nullable().optional(),
  rating: z.number().nullable().optional(),
  reviewCount: z.number().nullable().optional(),
  isDemo: z.boolean().optional(),
});

const ChatRequestSchema = z.object({
  message: z.string().min(1).max(2000),
  mode: z.enum(["parse", "qa"]).default("parse"),
  currency: z.string().default("INR"),
  country: z.string().default("India"),
  contextProducts: z.array(ProductSummarySchema).max(12).optional(),
  currentRequirements: z.any().optional(),
});

interface GeminiParseResponse {
  reply: string;
  requirements: ShoppingRequirements;
  followUpQuestions: string[];
}

interface GeminiQaResponse {
  reply: string;
  limitations?: string[];
}

export async function POST(request: Request) {
  const rl = checkRateLimit(getClientKey(request, "chat"), 25, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment and try again." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = ChatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { message, mode, currency, country, contextProducts } = parsed.data;

  // Contextual Q&A mode grounded strictly in supplied products
  if (mode === "qa") {
    const productList = contextProducts ?? [];
    if (!isGeminiConfigured()) {
      const names = productList.map((p) => p.name).join(", ");
      return NextResponse.json({
        reply:
          productList.length > 0
            ? `AI API key is not configured on the server, so I can't generate a deep conversational answer right now. However, based strictly on the provided specs for ${names}, you can compare exact values side-by-side in the Compare tab or check each item's Advantages & Trade-offs.`
            : "GEMINI_API_KEY is not configured on the server. Add your key in `.env.local` to enable live Gemini-powered Q&A. You can still browse, filter, score, and compare products locally.",
        aiPowered: false,
        notice: "Running without server-side GEMINI_API_KEY (fallback mode).",
      });
    }

    const prompt = `
User Question: ${message}

Available Products (ONLY use these facts; do NOT invent specs, prices, ratings, or links):
${JSON.stringify(productList, null, 2)}

Return JSON with shape:
{
  "reply": "Clear, concise, honest answer strictly grounded in the provided products.",
  "limitations": ["Any missing specs or unverified facts the user should check before buying"]
}`;

    const { data, error } = await generateStructuredJson<GeminiQaResponse>(
      prompt,
      "You are ShopWise AI, a candid personal shopping advisor. Never fabricate specifications, prices, ratings, reviews, or URLs. Clearly state when information is missing or demo-only."
    );

    if (error || !data) {
      return NextResponse.json({
        reply: "I couldn't reach the Gemini service right now. Please rely on the verified specification table or try again shortly.",
        aiPowered: false,
        notice: "AI provider unavailable; fallback message returned.",
      });
    }

    return NextResponse.json({
      reply: data.reply,
      limitations: data.limitations ?? [],
      aiPowered: true,
    });
  }

  // Requirement Parsing Mode
  const heuristic = parseRequirementsHeuristic(message, currency, country);

  if (!isGeminiConfigured()) {
    const hasMissing = heuristic.followUpQuestions.length > 0;
    return NextResponse.json({
      reply: hasMissing
        ? "I parsed your request locally. A couple of details would help narrow down better matches:"
        : `Got it! I structured your ${heuristic.requirements.category ?? "shopping"} requirements${
            heuristic.requirements.maxBudget
              ? ` with a budget of ${heuristic.requirements.currency} ${heuristic.requirements.maxBudget.toLocaleString()}`
              : ""
          }. Reviewing available products now.`,
      requirements: heuristic.requirements,
      followUpQuestions: heuristic.followUpQuestions,
      aiPowered: false,
      notice: "Parsed using local heuristic engine (add GEMINI_API_KEY for Gemini-powered intent understanding).",
    });
  }

  const prompt = `
Parse this shopping request into structured requirements.
User message: "${message}"
Default currency: ${currency}
Default country: ${country}

Allowed categories: electronics, laptops, smartphones, headphones, smartwatches, home-appliances, fashion, footwear, beauty, furniture, gaming, accessories (or null if unclear).

Ask followUpQuestions ONLY when essential information (like category or budget) is genuinely missing. If the user already provided budget and usage, keep followUpQuestions empty [].

Return ONLY JSON:
{
  "reply": "Short helpful summary of what you understood",
  "requirements": {
    "rawQuery": "${message.replace(/"/g, "'")}",
    "category": null | "laptops" | ...,
    "intendedUsage": string | null,
    "minBudget": number | null,
    "maxBudget": number | null,
    "currency": "INR",
    "country": "${country}",
    "requiredSpecs": string[],
    "optionalSpecs": string[],
    "preferredBrands": string[],
    "excludedBrands": string[],
    "qualityExpectation": string | null,
    "urgency": "low" | "medium" | "high" | null,
    "allowBudgetFlexibility": false
  },
  "followUpQuestions": string[]
}`;

  const { data, error } = await generateStructuredJson<GeminiParseResponse>(
    prompt,
    "You are ShopWise AI's shopping requirement parser. Extract only what the user asked for. Never invent products or prices."
  );

  if (error || !data?.requirements) {
    return NextResponse.json({
      reply: "I parsed your request using our local fallback parser because the Gemini API returned an error.",
      requirements: heuristic.requirements,
      followUpQuestions: heuristic.followUpQuestions,
      aiPowered: false,
      notice: "Gemini API call failed; fell back to local requirement parser.",
    });
  }

  return NextResponse.json({
    reply: data.reply,
    requirements: {
      ...heuristic.requirements,
      ...data.requirements,
      rawQuery: message,
      currency: data.requirements.currency || currency,
    },
    followUpQuestions: Array.isArray(data.followUpQuestions)
      ? data.followUpQuestions.slice(0, 3)
      : [],
    aiPowered: true,
  });
}
