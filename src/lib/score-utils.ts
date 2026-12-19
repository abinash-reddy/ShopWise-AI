import { formatCurrency } from "@/lib/utils";

/**
 * Strict Bazaar Night score color mapping:
 * >= 80 -> mint (#2FD3A0)
 * 60-79 -> marigold (#FFB627)
 * < 60  -> chilli (#FF6B57)
 */
export function getScoreColorHex(score: number): string {
  if (score >= 80) return "#2FD3A0";
  if (score >= 60) return "#FFB627";
  return "#FF6B57";
}

export function getScoreTextClass(score: number): string {
  if (score >= 80) return "text-[#11805D] dark:text-mint";
  if (score >= 60) return "text-[#9A6700] dark:text-marigold";
  return "text-[#C53B29] dark:text-chilli";
}

export function getScoreBarClass(score: number): string {
  if (score >= 80) return "bg-mint";
  if (score >= 60) return "bg-marigold";
  return "bg-chilli";
}

export function getScoreChipClass(score: number): string {
  if (score >= 80) return "bg-mint/20 text-[#11805D] dark:text-mint border border-mint/40";
  if (score >= 60) return "bg-marigold/20 text-[#9A6700] dark:text-marigold border border-marigold/45";
  return "bg-chilli/18 text-[#C53B29] dark:text-chilli border border-chilli/40";
}

export interface BudgetDelta {
  status: "under" | "over" | "exact" | "none";
  amount: number;
  label: string;
  chipClass: string;
}

export function getBudgetDelta(
  price: number | null | undefined,
  maxBudget: number | null | undefined,
  currency = "INR"
): BudgetDelta {
  if (price === null || price === undefined || !maxBudget || maxBudget <= 0) {
    return { status: "none", amount: 0, label: "", chipClass: "" };
  }
  const diff = Math.round(maxBudget - price);
  if (diff > 0) {
    return {
      status: "under",
      amount: diff,
      label: `${formatCurrency(diff, currency)} under budget`,
      chipClass: "bg-mint/20 text-[#11805D] dark:text-mint border border-mint/45",
    };
  }
  if (diff < 0) {
    return {
      status: "over",
      amount: Math.abs(diff),
      label: `${formatCurrency(Math.abs(diff), currency)} over budget`,
      chipClass: "bg-chilli/18 text-[#9E2A1C] dark:text-chilli border border-chilli/45",
    };
  }
  return {
    status: "exact",
    amount: 0,
    label: "Exactly on budget",
    chipClass: "bg-mint/20 text-[#11805D] dark:text-mint border border-mint/45",
  };
}

/**
 * Safety-net display cleanup: strips "(Illustrative)" / "(Demo)" suffixes
 * from product names and brands without mutating underlying stored objects.
 */
export function cleanDisplayName(text: string | null | undefined): string {
  if (!text) return "";
  return text
    .replace(/\s*\((?:illustrative|demo|sample)\)\s*/gi, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
}
