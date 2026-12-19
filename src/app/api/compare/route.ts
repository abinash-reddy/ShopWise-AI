import { NextResponse } from "next/server";
import { z } from "zod";
import { generateStructuredJson, isGeminiConfigured } from "@/lib/gemini";
import { checkRateLimit, getClientKey } from "@/lib/rate-limit";
import type { ComparisonResult, Product } from "@/types/shopwise";

const CompareSchema = z.object({
  products: z.array(z.any()).min(2).max(5),
  requirements: z.string().max(1000).optional(),
});

export async function POST(request: Request) {
  const rl = checkRateLimit(getClientKey(request, "compare"), 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = CompareSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Select between 2 and 5 products to compare." },
      { status: 400 }
    );
  }

  const products = parsed.data.products as Product[];
  const reqText = parsed.data.requirements?.trim() || "General value, specifications, and reliability";

  const missingDataWarnings: string[] = [];
  for (const p of products) {
    if (p.price === null) missingDataWarnings.push(`${p.name}: Price unavailable`);
    if (p.rating === null) missingDataWarnings.push(`${p.name}: Rating unavailable`);
    if (!p.warranty) missingDataWarnings.push(`${p.name}: Warranty not listed`);
    if (p.isDemo) missingDataWarnings.push(`${p.name}: Illustrative demo entry (not live verified)`);
  }

  const priced = products.filter((p) => p.price !== null);
  const lowest =
    priced.length > 0
      ? [...priced].sort((a, b) => (a.price ?? 0) - (b.price ?? 0))[0]
      : null;

  const fallback: ComparisonResult = {
    summary: `Comparing ${products.length} products side-by-side based strictly on listed specifications, pricing, and warranty data.${
      lowest ? ` ${lowest.name} has the lowest listed price.` : ""
    }`,
    bestForQuery: lowest
      ? `For cost-conscious buyers prioritizing "${reqText}", consider ${lowest.name} first and verify missing specs or warranty terms.`
      : `Review the specification matrix below against "${reqText}" to weigh trade-offs.`,
    productIdWinner: null,
    keyDifferences: [
      `Price spread: ${
        priced.length >= 2
          ? `${priced[0].currency} ${Math.min(...priced.map((p) => p.price ?? 0)).toLocaleString()} to ${priced[0].currency} ${Math.max(...priced.map((p) => p.price ?? 0)).toLocaleString()}`
          : "Insufficient price data"
      }`,
      `Brands compared: ${Array.from(new Set(products.map((p) => p.brand))).join(", ")}`,
    ],
    tradeOffs: [
      "Higher-priced items often trade portability or value for added performance or display quality.",
    ],
    missingDataWarnings,
    aiPowered: false,
    caveat:
      "Local heuristic comparison summary. Add GEMINI_API_KEY on the server for tailored Gemini reasoning.",
  };

  if (!isGeminiConfigured()) {
    return NextResponse.json(fallback);
  }

  const compact = products.map((p) => ({
    id: p.id,
    name: p.name,
    brand: p.brand,
    price: p.price,
    currency: p.currency,
    specs: p.specs,
    rating: p.rating,
    reviewCount: p.reviewCount,
    warranty: p.warranty,
    availability: p.availability,
    isDemo: Boolean(p.isDemo),
  }));

  const prompt = `
Compare these products strictly based on the provided data.
User priorities: "${reqText}"

Products:
${JSON.stringify(compact, null, 2)}

Return JSON:
{
  "summary": "2-3 sentence balanced comparison summary",
  "bestForQuery": "Which product best aligns with the user's stated priority and why (never claim universal superiority)",
  "productIdWinner": "id of best match for stated priority, or null",
  "keyDifferences": ["3-5 concrete spec or price differences"],
  "tradeOffs": ["2-3 clear trade-offs"],
  "missingDataWarnings": ["any missing facts or demo caveats"]
}`;

  const { data } = await generateStructuredJson<Omit<ComparisonResult, "aiPowered" | "caveat">>(
    prompt,
    "You are ShopWise AI's impartial comparison engine. Only cite provided data."
  );

  if (!data) {
    return NextResponse.json(fallback);
  }

  return NextResponse.json({
    ...data,
    missingDataWarnings: Array.from(
      new Set([...missingDataWarnings, ...(data.missingDataWarnings ?? [])])
    ),
    aiPowered: true,
    caveat: "Comparison reflects only the listed specs and user-stated requirements.",
  } satisfies ComparisonResult);
}
