import { NextResponse } from "next/server";
import { z } from "zod";
import { generateStructuredJson, isGeminiConfigured } from "@/lib/gemini";
import { checkRateLimit, getClientKey } from "@/lib/rate-limit";
import type { ReviewAnalysisResult } from "@/types/shopwise";

const ReviewSchema = z.object({
  productName: z.string().min(1),
  reviews: z
    .array(
      z.object({
        author: z.string().optional(),
        rating: z.number().nullable().optional(),
        text: z.string().min(3),
        sourceLabel: z.string().optional(),
        sourceUrl: z.string().optional(),
      })
    )
    .max(50),
});

export async function POST(request: Request) {
  const rl = checkRateLimit(getClientKey(request, "reviews"), 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = ReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid review payload." }, { status: 400 });
  }

  const { productName, reviews } = parsed.data;

  if (!reviews || reviews.length === 0) {
    const empty: ReviewAnalysisResult = {
      available: false,
      sourceSummary: "Review information unavailable",
      positiveThemes: [],
      negativeThemes: [],
      mixedFeedback: [],
      categoryNotes: {},
      evidenceVsInterpretationNote:
        "No legitimate review text was supplied for this product. ShopWise AI never fabricates customer reviews.",
      sourceLinks: [],
    };
    return NextResponse.json(empty);
  }

  const sourceLinks = reviews
    .filter((r) => r.sourceUrl)
    .map((r) => ({ label: r.sourceLabel || "Review Source", url: r.sourceUrl! }));

  if (!isGeminiConfigured()) {
    // Simple transparent keyword grouping fallback
    const pos: { theme: string; evidence: string; mentions: number }[] = [];
    const neg: { theme: string; evidence: string; mentions: number }[] = [];
    for (const r of reviews) {
      if ((r.rating ?? 0) >= 4) {
        pos.push({
          theme: "Positive sentiment sample",
          evidence: r.text,
          mentions: 1,
        });
      } else {
        neg.push({
          theme: "Critical / cautious feedback sample",
          evidence: r.text,
          mentions: 1,
        });
      }
    }
    return NextResponse.json({
      available: true,
      sourceSummary: `Analyzed ${reviews.length} supplied review snippet(s) locally (Gemini API key not configured).`,
      positiveThemes: pos,
      negativeThemes: neg,
      mixedFeedback: [],
      categoryNotes: {},
      evidenceVsInterpretationNote:
        "Direct quotes shown verbatim from supplied review entries. Add GEMINI_API_KEY for full multi-theme AI synthesis.",
      sourceLinks,
    } satisfies ReviewAnalysisResult);
  }

  const prompt = `
Analyze ONLY the following legitimate/supplied review entries for "${productName}".
NEVER invent quotes or themes not present in the input text. Clearly separate direct review quotes ("evidence") from your theme labels.

Reviews:
${JSON.stringify(reviews, null, 2)}

Return JSON:
{
  "available": true,
  "sourceSummary": "Short note on sample size and nature of reviews",
  "positiveThemes": [{ "theme": "string", "evidence": "direct quote snippet", "mentions": 1 }],
  "negativeThemes": [{ "theme": "string", "evidence": "direct quote snippet", "mentions": 1 }],
  "mixedFeedback": [{ "theme": "string", "evidence": "direct quote snippet" }],
  "categoryNotes": {
    "buildQuality": "string or omit if not mentioned",
    "performance": "string or omit if not mentioned",
    "battery": "string or omit if not mentioned",
    "customerSupport": "string or omit if not mentioned",
    "reliability": "string or omit if not mentioned"
  },
  "evidenceVsInterpretationNote": "Explicit sentence distinguishing quoted review evidence from AI-generated interpretation."
}`;

  const { data } = await generateStructuredJson<Omit<ReviewAnalysisResult, "sourceLinks">>(
    prompt,
    "You are ShopWise AI's review evidence analyst. Never fabricate reviews or sentiments."
  );

  if (!data) {
    return NextResponse.json({
      available: true,
      sourceSummary: `Received ${reviews.length} review(s); AI synthesis unavailable right now.`,
      positiveThemes: [],
      negativeThemes: [],
      mixedFeedback: reviews.map((r) => ({
        theme: "Direct review excerpt",
        evidence: r.text,
      })),
      categoryNotes: {},
      evidenceVsInterpretationNote:
        "Showing verbatim supplied text because Gemini synthesis could not complete.",
      sourceLinks,
    } satisfies ReviewAnalysisResult);
  }

  return NextResponse.json({
    ...data,
    sourceLinks,
  } satisfies ReviewAnalysisResult);
}
