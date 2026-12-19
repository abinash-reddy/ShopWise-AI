import type {
  PriceTrackEntry,
  Product,
  SavedComparison,
  ShoppingSession,
  UserSettings,
  WishlistItem,
} from "@/types/shopwise";
import { DEFAULT_SCORING_WEIGHTS } from "@/types/shopwise";
import { DEMO_PRODUCTS } from "@/lib/demo-catalog";

const KEYS = {
  wishlist: "shopwise_wishlist_v1",
  history: "shopwise_history_v1",
  comparisons: "shopwise_comparisons_v1",
  customProducts: "shopwise_custom_products_v1",
  compareQueue: "shopwise_compare_queue_v1",
  recentlyViewed: "shopwise_recently_viewed_v1",
  priceTracks: "shopwise_price_tracks_v1",
  settings: "shopwise_settings_v1",
} as const;

export const DEFAULT_SETTINGS: UserSettings = {
  currency: "INR",
  country: "India",
  scoringWeights: DEFAULT_SCORING_WEIGHTS,
  demoModeEnabled: true,
  theme: "light",
};

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Handle storage quota gracefully
  }
}

// Settings
export function getSettings(): UserSettings {
  const saved = readJson<Partial<UserSettings>>(KEYS.settings, {});
  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    scoringWeights: {
      ...DEFAULT_SCORING_WEIGHTS,
      ...(saved.scoringWeights ?? {}),
    },
  };
}

export function saveSettings(settings: UserSettings): void {
  writeJson(KEYS.settings, settings);
}

// Custom / User-Provided Products (URL imports & manual entries)
export function getCustomProducts(): Product[] {
  return readJson<Product[]>(KEYS.customProducts, []);
}

export function addCustomProduct(product: Product): Product[] {
  const existing = getCustomProducts().filter((p) => p.id !== product.id);
  const next = [product, ...existing];
  writeJson(KEYS.customProducts, next);
  return next;
}

export function removeCustomProduct(productId: string): Product[] {
  const next = getCustomProducts().filter((p) => p.id !== productId);
  writeJson(KEYS.customProducts, next);
  return next;
}

export function getAllAvailableProducts(includeDemo: boolean): Product[] {
  const custom = getCustomProducts();
  if (!includeDemo) return custom;
  return [...custom, ...DEMO_PRODUCTS];
}

export function findProductById(id: string): Product | null {
  const custom = getCustomProducts().find((p) => p.id === id);
  if (custom) return custom;
  return DEMO_PRODUCTS.find((p) => p.id === id) ?? null;
}

// Wishlist
export function getWishlist(): WishlistItem[] {
  return readJson<WishlistItem[]>(KEYS.wishlist, []);
}

export function toggleWishlistItem(product: Product, folder = "Saved"): WishlistItem[] {
  const list = getWishlist();
  const exists = list.some((i) => i.productId === product.id);
  const next = exists
    ? list.filter((i) => i.productId !== product.id)
    : [
        {
          productId: product.id,
          product,
          notes: "",
          folder,
          addedAt: new Date().toISOString(),
        },
        ...list,
      ];
  writeJson(KEYS.wishlist, next);
  return next;
}

export function updateWishlistItem(
  productId: string,
  patch: Partial<Pick<WishlistItem, "notes" | "folder">>
): WishlistItem[] {
  const next = getWishlist().map((i) =>
    i.productId === productId ? { ...i, ...patch } : i
  );
  writeJson(KEYS.wishlist, next);
  return next;
}

export function removeWishlistItem(productId: string): WishlistItem[] {
  const next = getWishlist().filter((i) => i.productId !== productId);
  writeJson(KEYS.wishlist, next);
  return next;
}

// Compare Queue (up to 5 product IDs)
export function getCompareQueue(): string[] {
  return readJson<string[]>(KEYS.compareQueue, []);
}

export function toggleCompareQueue(productId: string): { queue: string[]; added: boolean; limitReached: boolean } {
  const current = getCompareQueue();
  if (current.includes(productId)) {
    const next = current.filter((id) => id !== productId);
    writeJson(KEYS.compareQueue, next);
    return { queue: next, added: false, limitReached: false };
  }
  if (current.length >= 5) {
    return { queue: current, added: false, limitReached: true };
  }
  const next = [...current, productId];
  writeJson(KEYS.compareQueue, next);
  return { queue: next, added: true, limitReached: false };
}

export function setCompareQueue(ids: string[]): void {
  writeJson(KEYS.compareQueue, ids.slice(0, 5));
}

// Recently Viewed
export function getRecentlyViewed(): Product[] {
  return readJson<Product[]>(KEYS.recentlyViewed, []);
}

export function recordRecentlyViewed(product: Product): void {
  const current = getRecentlyViewed().filter((p) => p.id !== product.id);
  writeJson(KEYS.recentlyViewed, [product, ...current].slice(0, 12));
}

// Shopping Sessions / History
export function getShoppingHistory(): ShoppingSession[] {
  return readJson<ShoppingSession[]>(KEYS.history, []);
}

export function saveShoppingSession(session: ShoppingSession): ShoppingSession[] {
  const current = getShoppingHistory().filter((s) => s.id !== session.id);
  const next = [session, ...current].slice(0, 40);
  writeJson(KEYS.history, next);
  return next;
}

export function deleteShoppingSession(id: string): ShoppingSession[] {
  const next = getShoppingHistory().filter((s) => s.id !== id);
  writeJson(KEYS.history, next);
  return next;
}

// Saved Comparisons
export function getSavedComparisons(): SavedComparison[] {
  return readJson<SavedComparison[]>(KEYS.comparisons, []);
}

export function saveComparison(entry: SavedComparison): SavedComparison[] {
  const current = getSavedComparisons().filter((c) => c.id !== entry.id);
  const next = [entry, ...current].slice(0, 25);
  writeJson(KEYS.comparisons, next);
  return next;
}

export function deleteSavedComparison(id: string): SavedComparison[] {
  const next = getSavedComparisons().filter((c) => c.id !== id);
  writeJson(KEYS.comparisons, next);
  return next;
}

// Price Tracking (Manual observations only — never fake background checks)
export function getPriceTracks(): PriceTrackEntry[] {
  return readJson<PriceTrackEntry[]>(KEYS.priceTracks, []);
}

export function upsertPriceTrack(entry: PriceTrackEntry): PriceTrackEntry[] {
  const current = getPriceTracks().filter((p) => p.productId !== entry.productId);
  const next = [entry, ...current];
  writeJson(KEYS.priceTracks, next);
  return next;
}

export function removePriceTrack(productId: string): PriceTrackEntry[] {
  const next = getPriceTracks().filter((p) => p.productId !== productId);
  writeJson(KEYS.priceTracks, next);
  return next;
}

// Export & Clear all local workspace data
export function exportWorkspaceData(): string {
  const payload = {
    exportedAt: new Date().toISOString(),
    settings: getSettings(),
    wishlist: getWishlist(),
    history: getShoppingHistory(),
    comparisons: getSavedComparisons(),
    customProducts: getCustomProducts(),
    priceTracks: getPriceTracks(),
  };
  return JSON.stringify(payload, null, 2);
}

export function clearAllWorkspaceData(): void {
  if (typeof window === "undefined") return;
  Object.values(KEYS).forEach((k) => window.localStorage.removeItem(k));
}
