export type ProductCategory =
  | "electronics"
  | "laptops"
  | "smartphones"
  | "headphones"
  | "smartwatches"
  | "home-appliances"
  | "fashion"
  | "footwear"
  | "beauty"
  | "furniture"
  | "gaming"
  | "accessories";

export type DataSourceType = "demo" | "user-url" | "user-manual" | "verified-feed";

export type AvailabilityStatus = "in-stock" | "limited" | "out-of-stock" | "unknown";

export interface ProductReviewItem {
  id: string;
  author: string;
  rating: number | null;
  date?: string;
  text: string;
  sourceLabel: string;
  sourceUrl?: string;
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: ProductCategory;
  imageUrl: string;
  gallery?: string[];
  price: number | null;
  currency: string;
  description: string;
  specs: Record<string, string>;
  seller: string;
  productUrl: string | null;
  rating: number | null;
  reviewCount: number | null;
  availability: AvailabilityStatus;
  warranty: string | null;
  source: string;
  sourceType: DataSourceType;
  lastVerified: string | null;
  pros?: string[];
  cons?: string[];
  reviews?: ProductReviewItem[];
  tags?: string[];
  isDemo?: boolean;
}

export interface ShoppingRequirements {
  rawQuery: string;
  category?: ProductCategory | null;
  intendedUsage?: string | null;
  minBudget?: number | null;
  maxBudget?: number | null;
  currency: string;
  country?: string;
  requiredSpecs: string[];
  optionalSpecs: string[];
  preferredBrands: string[];
  excludedBrands: string[];
  qualityExpectation?: string | null;
  urgency?: "low" | "medium" | "high" | null;
  allowBudgetFlexibility?: boolean;
}

export interface ScoringWeights {
  requirementMatch: number; // default 35
  specifications: number;   // default 25
  valueForMoney: number;    // default 20
  reviewEvidence: number;   // default 10
  warrantySupport: number;  // default 10
}

export const DEFAULT_SCORING_WEIGHTS: ScoringWeights = {
  requirementMatch: 35,
  specifications: 25,
  valueForMoney: 20,
  reviewEvidence: 10,
  warrantySupport: 10,
};

export interface ScoreBreakdown {
  total: number;
  requirementMatch: number;
  specifications: number;
  valueForMoney: number;
  reviewEvidence: number;
  warrantySupport: number;
}

export type RecommendationBadge =
  | "Best Overall Match"
  | "Best Budget Option"
  | "Best Premium Option"
  | "Best Value for Money"
  | "Alternative";

export interface ProductDeltaChip {
  label: string;
  tone: "mint" | "chilli" | "neutral";
}

export interface ProductRecommendation {
  product: Product;
  badge: RecommendationBadge;
  score: ScoreBreakdown;
  whySelected: string;
  satisfiedRequirements: string[];
  unsatisfiedRequirements: string[];
  advantages: string[];
  disadvantages: string[];
  tradeOffs: string[];
  missingInformation: string[];
  // Backward-compatible structured output fields (optional for old localStorage records)
  verdict_line?: string;
  why_it_fits?: string[];
  watch_out_for?: string[];
  not_verified?: string[];
  vs_top_pick?: ProductDeltaChip[];
}

export interface ReviewAnalysisResult {
  available: boolean;
  sourceSummary: string;
  positiveThemes: { theme: string; evidence: string; mentions: number }[];
  negativeThemes: { theme: string; evidence: string; mentions: number }[];
  mixedFeedback: { theme: string; evidence: string }[];
  categoryNotes: {
    buildQuality?: string;
    performance?: string;
    battery?: string;
    customerSupport?: string;
    reliability?: string;
  };
  evidenceVsInterpretationNote: string;
  sourceLinks: { label: string; url: string }[];
}

export interface ComparisonResult {
  summary: string;
  bestForQuery: string;
  productIdWinner: string | null;
  keyDifferences: string[];
  tradeOffs: string[];
  missingDataWarnings: string[];
  aiPowered: boolean;
  caveat: string;
}

export interface WishlistItem {
  productId: string;
  product: Product;
  notes: string;
  folder: string;
  addedAt: string;
}

export interface PriceObservation {
  id: string;
  price: number;
  currency: string;
  checkedAt: string;
  note?: string;
}

export interface PriceTrackEntry {
  productId: string;
  targetPrice: number;
  currency: string;
  lastChecked: string;
  observations: PriceObservation[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  requirements?: ShoppingRequirements;
  followUpQuestions?: string[];
  recommendations?: ProductRecommendation[];
  aiPowered?: boolean;
  notice?: string;
}

export interface ShoppingSession {
  id: string;
  title: string;
  query: string;
  requirements: ShoppingRequirements;
  recommendations: ProductRecommendation[];
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
  usedDemoData: boolean;
}

export interface SavedComparison {
  id: string;
  title: string;
  productIds: string[];
  products: Product[];
  summary?: string;
  createdAt: string;
}

export interface UserSettings {
  currency: string;
  country: string;
  scoringWeights: ScoringWeights;
  demoModeEnabled: boolean;
  theme: "light" | "dark" | "system";
}
