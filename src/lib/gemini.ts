import { GoogleGenAI } from "@google/genai";

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key.length > 10 && !key.includes("YOUR_"));
}

export function getGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
}

export function getGeminiClient(): GoogleGenAI | null {
  if (!isGeminiConfigured()) return null;
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY!.trim() });
}

export async function generateStructuredJson<T>(
  prompt: string,
  systemInstruction?: string
): Promise<{ data: T | null; error: string | null }> {
  const client = getGeminiClient();
  if (!client) {
    return {
      data: null,
      error: "GEMINI_API_KEY is not configured on the server.",
    };
  }

  try {
    const response = await client.models.generateContent({
      model: getGeminiModel(),
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        temperature: 0.25,
      },
    });

    const text = response.text?.trim();
    if (!text) {
      return { data: null, error: "Gemini returned an empty response." };
    }

    const cleaned = text
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();

    const parsed = JSON.parse(cleaned) as T;
    return { data: parsed, error: null };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to call Gemini API.";
    // Never leak API keys or raw sensitive payloads
    const safeMessage = message
      .replace(/AIza[0-9A-Za-z_-]+/g, "[REDACTED]")
      .replace(/AQ\.[0-9A-Za-z_-]+/g, "[REDACTED]");
    return { data: null, error: safeMessage };
  }
}
