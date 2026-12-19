import type {
  Product,
  ProductDeltaChip,
  ProductRecommendation,
  RecommendationBadge,
  ScoreBreakdown,
  ScoringWeights,
  ShoppingRequirements,
} from "@/types/shopwise";
import { DEFAULT_SCORING_WEIGHTS } from "@/types/shopwise";
import { formatCurrency } from "@/lib/utils";

function normalizeWeights(weights: ScoringWeights): ScoringWeights {
  const sum =
    weights.requirementMatch +
    weights.specifications +
    weights.valueForMoney +
    weights.reviewEvidence +
    weights.warrantySupport;
  if (sum <= 0) return DEFAULT_SCORING_WEIGHTS;
  return {
    requirementMatch: (weights.requirementMatch / sum) * 100,
    specifications: (weights.specifications / sum) * 100,
    valueForMoney: (weights.valueForMoney / sum) * 100,
    reviewEvidence: (weights.reviewEvidence / sum) * 100,
    warrantySupport: (weights.warrantySupport / sum) * 100,
  };
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+.\s-]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 2);
}

export function scoreProductHeuristic(
  product: Product,
  requirements: ShoppingRequirements,
  rawWeights: ScoringWeights = DEFAULT_SCORING_WEIGHTS
): {
  score: ScoreBreakdown;
  satisfied: string[];
  unsatisfied: string[];
  missingInfo: string[];
  tradeOffs: string[];
} {
  const weights = normalizeWeights(rawWeights);
  const haystack = [
    product.name,
    product.brand,
    product.category,
    product.description,
    ...(product.tags ?? []),
    ...Object.entries(product.specs).map(([k, v]) => `${k} ${v}`),
  ]
    .join(" ")
    .toLowerCase();

  const satisfied: string[] = [];
  const unsatisfied: string[] = [];
  const missingInfo: string[] = [];
  const tradeOffs: string[] = [];

  // 1. Requirement Match (0-100 raw)
  let reqRaw = 60;
  if (requirements.category) {
    if (product.category === requirements.category) {
      reqRaw += 18;
      satisfied.push(`Matches category: ${requirements.category}`);
    } else {
      reqRaw -= 35;
      unsatisfied.push(`Different category (${product.category})`);
    }
  }

  // Preferred / Excluded brands
  const brandLower = product.brand.toLowerCase();
  if (
    requirements.excludedBrands.some((b) => brandLower.includes(b.toLowerCase()))
  ) {
    reqRaw -= 45;
    unsatisfied.push(`Excluded brand preference (${product.brand})`);
  }
  if (
    requirements.preferredBrands.some((b) => brandLower.includes(b.toLowerCase()))
  ) {
    reqRaw += 15;
    satisfied.push(`Preferred brand (${product.brand})`);
  }

  // Required specs matching
  if (requirements.requiredSpecs.length > 0) {
    let matchedCount = 0;
    for (const reqSpec of requirements.requiredSpecs) {
      const tokens = tokenize(reqSpec);
      const matched = tokens.every((tok) => haystack.includes(tok));
      if (matched) {
        matchedCount++;
        satisfied.push(`Meets requirement: ${reqSpec}`);
      } else {
        unsatisfied.push(`Not verified / missing: ${reqSpec}`);
      }
    }
    const ratio = matchedCount / requirements.requiredSpecs.length;
    reqRaw = Math.round(reqRaw * 0.45 + ratio * 55);
  } else if (requirements.rawQuery) {
    const queryTokens = tokenize(requirements.rawQuery).filter(
      (t) =>
        !["need", "want", "looking", "for", "with", "under", "budget", "best", "good", "and", "the", "my", "is", "please", "find"].includes(t)
    );
    if (queryTokens.length > 0) {
      const hits = queryTokens.filter((t) => haystack.includes(t)).length;
      reqRaw += Math.round((hits / queryTokens.length) * 22);
    }
  }

  // Budget check affects requirement match + value
  let valueRaw = 65;
  if (product.price === null || product.price === undefined) {
    missingInfo.push("Current price unavailable");
    valueRaw = 50;
  } else {
    if (requirements.maxBudget && requirements.maxBudget > 0) {
      if (product.price <= requirements.maxBudget) {
        const headroom = (requirements.maxBudget - product.price) / requirements.maxBudget;
        satisfied.push(`Within budget (${product.currency} ${product.price.toLocaleString()})`);
        valueRaw = Math.min(96, Math.round(72 + headroom * 32));
        if (headroom > 0.28) {
          tradeOffs.push("Significantly below max budget — verify whether flagship features are needed.");
        }
      } else {
        const overRatio = (product.price - requirements.maxBudget) / requirements.maxBudget;
        if (overRatio <= 0.15) {
          unsatisfied.push(`Slightly over budget (+${Math.round(overRatio * 100)}%)`);
          valueRaw = 58;
          reqRaw -= 10;
          tradeOffs.push("Exceeds target budget slightly in exchange for higher-tier specs.");
        } else {
          unsatisfied.push(`Over budget (+${Math.round(overRatio * 100)}%)`);
          valueRaw = 38;
          reqRaw -= 28;
        }
      }
    }
    if (requirements.minBudget && product.price < requirements.minBudget) {
      tradeOffs.push("Below minimum budget — double-check build quality and longevity.");
    }
  }

  // 2. Specifications richness & alignment
  const specCount = Object.keys(product.specs).length;
  let specRaw = Math.min(94, 48 + specCount * 6);
  if (specCount < 3) {
    missingInfo.push("Limited technical specification details provided");
    specRaw = Math.max(40, specRaw - 12);
  }
  if (requirements.optionalSpecs.length > 0) {
    const optHits = requirements.optionalSpecs.filter((s) =>
      tokenize(s).every((tok) => haystack.includes(tok))
    ).length;
    specRaw = Math.min(98, specRaw + Math.round((optHits / requirements.optionalSpecs.length) * 14));
  }

  // 3. Review evidence (never invent ratings!)
  let reviewRaw = 45;
  if (product.rating !== null && product.rating !== undefined) {
    reviewRaw = Math.round((product.rating / 5) * 90);
    if (product.reviewCount && product.reviewCount >= 100) {
      reviewRaw = Math.min(96, reviewRaw + 6);
    } else if (!product.reviewCount) {
      missingInfo.push("Total review count unavailable");
    }
  } else {
    missingInfo.push("Rating & customer review information unavailable");
  }
  if (!product.reviews || product.reviews.length === 0) {
    missingInfo.push("No direct review text attached for qualitative analysis");
  }

  // 4. Warranty & support
  let warrantyRaw = 50;
  if (product.warranty) {
    const wLower = product.warranty.toLowerCase();
    if (wLower.includes("3 year") || wLower.includes("5 year") || wLower.includes("lifetime")) {
      warrantyRaw = 92;
      satisfied.push(`Strong warranty coverage: ${product.warranty}`);
    } else if (wLower.includes("2 year")) {
      warrantyRaw = 82;
    } else if (wLower.includes("1 year")) {
      warrantyRaw = 72;
    } else {
      warrantyRaw = 66;
    }
  } else {
    missingInfo.push("Warranty details not specified");
  }
  if (!product.lastVerified) {
    missingInfo.push("Price and availability verification date missing");
  }
  if (!product.productUrl) {
    missingInfo.push("Direct official seller link not attached");
  }

  const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
  const rScore = clamp(reqRaw);
  const sScore = clamp(specRaw);
  const vScore = clamp(valueRaw);
  const rvScore = clamp(reviewRaw);
  const wScore = clamp(warrantyRaw);

  const total = clamp(
    (rScore * weights.requirementMatch +
      sScore * weights.specifications +
      vScore * weights.valueForMoney +
      rvScore * weights.reviewEvidence +
      wScore * weights.warrantySupport) /
      100
  );

  return {
    score: {
      total,
      requirementMatch: rScore,
      specifications: sScore,
      valueForMoney: vScore,
      reviewEvidence: rvScore,
      warrantySupport: wScore,
    },
    satisfied: Array.from(new Set(satisfied)),
    unsatisfied: Array.from(new Set(unsatisfied)),
    missingInfo: Array.from(new Set(missingInfo)),
    tradeOffs: Array.from(new Set(tradeOffs)),
  };
}

function isGenericCategoryOrBudgetLine(line: string): boolean {
  const lower = line.toLowerCase();
  return (
    lower.startsWith("matches category") ||
    lower.startsWith("within budget") ||
    lower.startsWith("over budget") ||
    lower.startsWith("slightly over budget") ||
    lower.startsWith("exceeds ")
  );
}

/**
 * Computes numeric price & spec differences strictly in code — never from the LLM.
 */
export function computeVsTopPick(
  candidate: Product,
  topPick: Product
): ProductDeltaChip[] {
  if (candidate.id === topPick.id) return [];
  const chips: ProductDeltaChip[] = [];

  if (candidate.price !== null && topPick.price !== null) {
    const diff = Math.round(topPick.price - candidate.price);
    if (diff > 0) {
      chips.push({
        label: `${formatCurrency(diff, candidate.currency)} cheaper`,
        tone: "mint",
      });
    } else if (diff < 0) {
      chips.push({
        label: `${formatCurrency(Math.abs(diff), candidate.currency)} pricier`,
        tone: "chilli",
      });
    }
  }

  // Extract simple numeric RAM comparison if both list GB RAM
  const parseRamGb = (p: Product): number | null => {
    const ram = p.specs.RAM || p.specs.Memory;
    if (!ram) return null;
    const m = ram.match(/(\d+)\s*gb/i);
    return m ? Number(m[1]) : null;
  };
  const candRam = parseRamGb(candidate);
  const topRam = parseRamGb(topPick);
  if (candRam !== null && topRam !== null && candRam !== topRam) {
    chips.push({
      label: `${candRam} GB vs ${topRam} GB RAM`,
      tone: candRam > topRam ? "mint" : "chilli",
    });
  }

  // Extract simple battery hours comparison if both list hrs
  const parseBatteryHrs = (p: Product): number | null => {
    const bat = p.specs.Battery;
    if (!bat) return null;
    const m = bat.match(/(\d+(?:\.\d+)?)\s*(?:hrs?|hours?)/i);
    return m ? Number(m[1]) : null;
  };
  const candHrs = parseBatteryHrs(candidate);
  const topHrs = parseBatteryHrs(topPick);
  if (candHrs !== null && topHrs !== null && candHrs !== topHrs) {
    const d = Math.round((candHrs - topHrs) * 10) / 10;
    chips.push({
      label: `${d > 0 ? "+" : ""}${d} hrs battery`,
      tone: d > 0 ? "mint" : "chilli",
    });
  }

  // Fallback rating delta if fewer than 2 chips
  if (
    chips.length < 2 &&
    candidate.rating !== null &&
    topPick.rating !== null &&
    candidate.rating !== topPick.rating
  ) {
    const d = Math.round((candidate.rating - topPick.rating) * 10) / 10;
    chips.push({
      label: `${d > 0 ? "+" : ""}${d.toFixed(1)} rating`,
      tone: d > 0 ? "mint" : "chilli",
    });
  }

  return chips.slice(0, 3);
}

export function buildRecommendations(
  products: Product[],
  requirements: ShoppingRequirements,
  weights: ScoringWeights = DEFAULT_SCORING_WEIGHTS
): ProductRecommendation[] {
  if (products.length === 0) return [];

  // Filter by category if clearly specified and matches exist
  let candidates = products;
  if (requirements.category) {
    const catMatches = products.filter((p) => p.category === requirements.category);
    if (catMatches.length > 0) candidates = catMatches;
  }

  // Respect budget strictly unless flexibility is allowed
  if (!requirements.allowBudgetFlexibility && requirements.maxBudget && requirements.maxBudget > 0) {
    const within = candidates.filter(
      (p) => p.price !== null && p.price <= requirements.maxBudget!
    );
    if (within.length > 0) {
      candidates = within;
    }
  }

  const scored = candidates.map((product) => {
    const analysis = scoreProductHeuristic(product, requirements, weights);
    return {
      product,
      ...analysis,
    };
  });

  scored.sort((a, b) => b.score.total - a.score.total);
  const topProduct = scored[0]?.product;

  // Assign distinct transparent badges
  const usedBadges = new Set<RecommendationBadge>();
  const priced = scored.filter((s) => s.product.price !== null);
  const cheapestId =
    priced.length > 0
      ? [...priced].sort((a, b) => (a.product.price ?? 0) - (b.product.price ?? 0))[0].product.id
      : null;
  const priciestId =
    priced.length > 1
      ? [...priced].sort((a, b) => (b.product.price ?? 0) - (a.product.price ?? 0))[0].product.id
      : null;
  const bestValueId =
    scored.length > 0
      ? [...scored].sort((a, b) => b.score.valueForMoney - a.score.valueForMoney)[0].product.id
      : null;

  return scored.slice(0, 6).map((item, idx) => {
    let badge: RecommendationBadge = "Alternative";
    if (idx === 0 && !usedBadges.has("Best Overall Match")) {
      badge = "Best Overall Match";
    } else if (item.product.id === cheapestId && !usedBadges.has("Best Budget Option")) {
      badge = "Best Budget Option";
    } else if (item.product.id === bestValueId && !usedBadges.has("Best Value for Money")) {
      badge = "Best Value for Money";
    } else if (item.product.id === priciestId && !usedBadges.has("Best Premium Option")) {
      badge = "Best Premium Option";
    }
    usedBadges.add(badge);

    // Deduplicate generic category & budget lines at the source
    const cleanSatisfied = item.satisfied.filter((l) => !isGenericCategoryOrBudgetLine(l));
    const cleanUnsatisfied = item.unsatisfied.filter((l) => !isGenericCategoryOrBudgetLine(l));

    const advantages = item.product.pros?.length
      ? item.product.pros
      : cleanSatisfied.slice(0, 3);
    const disadvantages = item.product.cons?.length
      ? item.product.cons
      : cleanUnsatisfied.length > 0
      ? cleanUnsatisfied
      : ["Check real-time seller pricing and return policy before ordering."];

    const specHighlights = Object.entries(item.product.specs)
      .slice(0, 2)
      .map(([k, v]) => `${k}: ${v}`);

    const why_it_fits = (
      item.product.pros?.length
        ? item.product.pros.slice(0, 3)
        : cleanSatisfied.length > 0
        ? cleanSatisfied.slice(0, 3)
        : specHighlights
    ).slice(0, 3);

    const watch_out_for = (
      item.product.cons?.length
        ? item.product.cons.filter((l) => !isGenericCategoryOrBudgetLine(l))
        : cleanUnsatisfied
    ).slice(0, 2);

    const verdict_line =
      idx === 0
        ? `Strongest overall fit (${item.score.total}/100) for your priorities based on listed specs and warranty.`
        : badge === "Best Budget Option"
        ? `Most affordable shortlisted option while keeping the core specs intact.`
        : badge === "Best Value for Money"
        ? `Strong spec-to-price balance (${item.score.valueForMoney}/100 value score).`
        : `Alternative worth considering depending on what you prioritize most.`;

    return {
      product: item.product,
      badge,
      score: item.score,
      whySelected: verdict_line,
      satisfiedRequirements: cleanSatisfied,
      unsatisfiedRequirements: cleanUnsatisfied,
      advantages,
      disadvantages,
      tradeOffs:
        item.tradeOffs.length > 0
          ? item.tradeOffs
          : ["Compare warranty terms and seller reputation directly before buying."],
      missingInformation: item.missingInfo,
      verdict_line,
      why_it_fits,
      watch_out_for,
      not_verified: item.missingInfo,
      vs_top_pick: topProduct ? computeVsTopPick(item.product, topProduct) : [],
    };
  });
}
