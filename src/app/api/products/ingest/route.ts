import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, getClientKey } from "@/lib/rate-limit";

const IngestSchema = z.object({
  url: z.string().url().max(1500),
});

function isPrivateHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  return (
    lower === "localhost" ||
    lower === "127.0.0.1" ||
    lower === "0.0.0.0" ||
    lower.endsWith(".local") ||
    lower.startsWith("10.") ||
    lower.startsWith("192.168.") ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(lower)
  );
}

function extractMeta(html: string, name: string): string | null {
  const re = new RegExp(
    `<meta[^>]+(?:property|name)=["']${name}["'][^>]+content=["']([^"']+)["']`,
    "i"
  );
  const match = html.match(re);
  if (match?.[1]) return match[1].trim();
  const reRev = new RegExp(
    `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${name}["']`,
    "i"
  );
  const matchRev = html.match(reRev);
  return matchRev?.[1]?.trim() ?? null;
}

export async function POST(request: Request) {
  const rl = checkRateLimit(getClientKey(request, "ingest"), 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = IngestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please provide a valid HTTP/HTTPS product URL." },
      { status: 400 }
    );
  }

  let target: URL;
  try {
    target = new URL(parsed.data.url);
    if (target.protocol !== "https:" && target.protocol !== "http:") {
      throw new Error("Unsupported protocol");
    }
    if (isPrivateHost(target.hostname)) {
      return NextResponse.json(
        { error: "Private or local addresses are not allowed." },
        { status: 400 }
      );
    }
  } catch {
    return NextResponse.json({ error: "Invalid URL format." }, { status: 400 });
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    const res = await fetch(target.toString(), {
      method: "GET",
      signal: controller.signal,
      headers: {
        "User-Agent": "ShopWiseAI-MetadataReader/1.0 (user-initiated)",
        Accept: "text/html,application/xhtml+xml",
      },
      redirect: "follow",
    });
    clearTimeout(timeout);

    if (!res.ok) {
      return NextResponse.json({
        fetched: false,
        hostname: target.hostname,
        productUrl: target.toString(),
        message:
          `This website returned HTTP ${res.status} and did not allow automated metadata reading. Please enter the product details manually below — we never bypass site restrictions.`,
      });
    }

    const html = (await res.text()).slice(0, 180_000);
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    const ogTitle = extractMeta(html, "og:title") ?? titleMatch?.[1]?.trim() ?? null;
    const ogDesc =
      extractMeta(html, "og:description") ?? extractMeta(html, "description") ?? null;
    const ogImage = extractMeta(html, "og:image");
    const priceRaw =
      extractMeta(html, "product:price:amount") ?? extractMeta(html, "og:price:amount");
    const currencyRaw =
      extractMeta(html, "product:price:currency") ?? extractMeta(html, "og:price:currency");

    const parsedPrice = priceRaw ? Number(priceRaw.replace(/[^0-9.]/g, "")) : null;

    return NextResponse.json({
      fetched: true,
      hostname: target.hostname,
      productUrl: target.toString(),
      suggested: {
        name: ogTitle,
        description: ogDesc,
        imageUrl: ogImage,
        price: parsedPrice && Number.isFinite(parsedPrice) ? parsedPrice : null,
        currency: currencyRaw || "INR",
        seller: target.hostname.replace(/^www\./, ""),
      },
      lastVerified: new Date().toISOString(),
      message:
        "Read basic public OpenGraph metadata. Please verify price, specs, and availability before saving.",
    });
  } catch {
    return NextResponse.json({
      fetched: false,
      hostname: target.hostname,
      productUrl: target.toString(),
      message:
        "Could not retrieve metadata from this URL (blocked, timed out, or unavailable). Please enter the product details manually.",
    });
  }
}
