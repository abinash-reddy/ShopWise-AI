import { NextResponse } from "next/server";
import { getGeminiModel, isGeminiConfigured } from "@/lib/gemini";

export async function GET() {
  return NextResponse.json({
    ok: true,
    geminiConfigured: isGeminiConfigured(),
    model: isGeminiConfigured() ? getGeminiModel() : null,
    demoModeAvailable: true,
    priceTrackingMode: "manual-observations-only",
    notice: isGeminiConfigured()
      ? "Gemini API key detected server-side."
      : "GEMINI_API_KEY is not set on the server. ShopWise AI runs in transparent local-heuristic mode until a key is configured.",
  });
}
