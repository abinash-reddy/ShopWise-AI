import type { ProductCategory, ShoppingRequirements } from "@/types/shopwise";

const CATEGORY_KEYWORDS: Record<ProductCategory, string[]> = {
  laptops: ["laptop", "notebook", "macbook", "ultrabook", "thinkpad", "coding", "python", "ml", "ai dev"],
  smartphones: ["phone", "smartphone", "mobile", "android", "iphone", "5g", "camera phone"],
  headphones: ["headphone", "headphones", "earbuds", "earphone", "anc", "noise cancel", "audio", "headset"],
  smartwatches: ["smartwatch", "watch", "fitness tracker", "wearable", "gps watch"],
  electronics: ["monitor", "display", "tablet", "ipad", "camera", "speaker", "dock", "ssd", "drive"],
  gaming: ["gaming", "keyboard", "mouse", "console", "ps5", "controller", "gpu"],
  "home-appliances": ["air purifier", "purifier", "coffee", "vacuum", "fridge", "microwave", "ac", "washer", "appliance"],
  furniture: ["chair", "desk", "ergonomic", "standing desk", "sofa", "table", "furniture", "lamp"],
  fashion: ["jacket", "shirt", "coat", "jeans", "hoodie", "apparel", "clothing", "outerwear"],
  footwear: ["shoe", "shoes", "sneaker", "running shoe", "footwear", "boot", "trainer"],
  beauty: ["sunscreen", "spf", "skincare", "serum", "moisturizer", "cleanser", "beauty"],
  accessories: ["charger", "gan", "power bank", "backpack", "bag", "cable", "sleeve", "adapter"],
};

export function parseBudget(text: string): {
  minBudget: number | null;
  maxBudget: number | null;
  currency: string;
} {
  const lower = text.toLowerCase();
  let currency = "INR";
  if (lower.includes("$") || lower.includes("usd")) currency = "USD";
  else if (lower.includes("€") || lower.includes("eur")) currency = "EUR";
  else if (lower.includes("£") || lower.includes("gbp")) currency = "GBP";

  const rangeMatch = lower.match(
    /(?:between|from)\s*[₹$€£]?\s*([\d,]+(?:\.\d+)?)\s*(k|lakh|lakhs)?\s*(?:and|to|-)\s*[₹$€£]?\s*([\d,]+(?:\.\d+)?)\s*(k|lakh|lakhs)?/i
  );

  const scale = (numStr: string, unit?: string): number => {
    const n = parseFloat(numStr.replace(/,/g, ""));
    if (!unit) return n;
    const u = unit.toLowerCase();
    if (u === "k") return n * 1000;
    if (u.startsWith("lakh")) return n * 100000;
    return n;
  };

  if (rangeMatch) {
    return {
      minBudget: Math.round(scale(rangeMatch[1], rangeMatch[2])),
      maxBudget: Math.round(scale(rangeMatch[3], rangeMatch[4])),
      currency,
    };
  }

  const maxMatch = lower.match(
    /(?:under|below|budget(?:\s+is)?|max|upto|up to|within|less than)\s*[₹$€£]?\s*([\d,]+(?:\.\d+)?)\s*(k|lakh|lakhs)?/i
  );
  if (maxMatch) {
    return {
      minBudget: null,
      maxBudget: Math.round(scale(maxMatch[1], maxMatch[2])),
      currency,
    };
  }

  const symbolMatch = text.match(/[₹$€£]\s*([\d,]+(?:\.\d+)?)\s*(k|lakh|lakhs)?/i);
  if (symbolMatch) {
    return {
      minBudget: null,
      maxBudget: Math.round(scale(symbolMatch[1], symbolMatch[2])),
      currency,
    };
  }

  return { minBudget: null, maxBudget: null, currency };
}

export function detectCategory(text: string): ProductCategory | null {
  const lower = text.toLowerCase();
  let best: ProductCategory | null = null;
  let bestHits = 0;

  for (const [cat, keywords] of Object.entries(CATEGORY_KEYWORDS) as [ProductCategory, string[]][]) {
    const hits = keywords.filter((kw) => lower.includes(kw)).length;
    if (hits > bestHits) {
      bestHits = hits;
      best = cat;
    }
  }
  return best;
}

export function parseRequirementsHeuristic(
  rawQuery: string,
  defaultCurrency = "INR",
  defaultCountry = "India"
): { requirements: ShoppingRequirements; followUpQuestions: string[] } {
  const lower = rawQuery.toLowerCase();
  const category = detectCategory(rawQuery);
  const { minBudget, maxBudget, currency } = parseBudget(rawQuery);

  const requiredSpecs: string[] = [];
  const specPatterns: { re: RegExp; label: (m: RegExpMatchArray) => string }[] = [
    { re: /(\d+\s*gb\s*ram)/i, label: (m) => m[1].toUpperCase() },
    { re: /(\d+\s*(?:gb|tb)\s*ssd)/i, label: (m) => m[1].toUpperCase() },
    { re: /(oled|amoled|ips|4k|120hz|144hz)/i, label: (m) => m[1].toUpperCase() },
    { re: /(active noise cancell?ation|\banc\b)/i, label: () => "Active Noise Cancellation" },
    { re: /(battery(?:\s+life)?)/i, label: () => "Good battery life" },
    { re: /(camera|photography)/i, label: () => "Strong camera" },
    { re: /(gps)/i, label: () => "GPS" },
    { re: /(wireless|bluetooth)/i, label: () => "Wireless" },
    { re: /(usb-c|type-c|gan)/i, label: (m) => m[1].toUpperCase() },
    { re: /(hepa)/i, label: () => "HEPA filtration" },
    { re: /(lumbar|ergonomic)/i, label: () => "Ergonomic lumbar support" },
    { re: /(spf\s*\d+)/i, label: (m) => m[1].toUpperCase() },
    { re: /(fragrance[-\s]?free)/i, label: () => "Fragrance-free" },
    { re: /(rtx\s*\d+|cuda|discrete gpu)/i, label: (m) => m[1].toUpperCase() },
    { re: /(5g)/i, label: () => "5G" },
  ];

  for (const p of specPatterns) {
    const match = rawQuery.match(p.re);
    if (match) {
      const lbl = p.label(match);
      if (!requiredSpecs.includes(lbl)) requiredSpecs.push(lbl);
    }
  }

  let intendedUsage: string | null = null;
  if (lower.includes("ai") || lower.includes("machine learning") || lower.includes("python")) {
    intendedUsage = "AI development & Python programming";
  } else if (lower.includes("gaming")) {
    intendedUsage = "Gaming";
  } else if (lower.includes("coding") || lower.includes("programming") || lower.includes("dev")) {
    intendedUsage = "Software development";
  } else if (lower.includes("travel") || lower.includes("commute")) {
    intendedUsage = "Travel & commuting";
  } else if (lower.includes("running") || lower.includes("fitness")) {
    intendedUsage = "Running & fitness";
  } else if (lower.includes("office") || lower.includes("work")) {
    intendedUsage = "Everyday work & productivity";
  }

  const followUpQuestions: string[] = [];
  if (!category) {
    followUpQuestions.push("Which product category are you shopping for (e.g., laptop, smartphone, headphones)?");
  }
  if (!maxBudget) {
    followUpQuestions.push(`What is your maximum budget in ${currency || defaultCurrency}?`);
  }
  if (!intendedUsage && rawQuery.trim().split(/\s+/).length < 6) {
    followUpQuestions.push("How do you plan to use this product day to day?");
  }

  return {
    requirements: {
      rawQuery,
      category,
      intendedUsage,
      minBudget,
      maxBudget,
      currency: currency || defaultCurrency,
      country: defaultCountry,
      requiredSpecs,
      optionalSpecs: [],
      preferredBrands: [],
      excludedBrands: [],
      allowBudgetFlexibility: false,
    },
    followUpQuestions,
  };
}
