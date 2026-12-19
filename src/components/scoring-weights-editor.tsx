"use client";

import type { ScoringWeights } from "@/types/shopwise";
import { DEFAULT_SCORING_WEIGHTS } from "@/types/shopwise";
import { Button } from "@/components/ui/button";

const WEIGHT_FIELDS: { key: keyof ScoringWeights; label: string; hint: string }[] = [
  { key: "requirementMatch", label: "Requirement match", hint: "How closely specs meet what you asked for" },
  { key: "specifications", label: "Specifications", hint: "Overall hardware/feature richness" },
  { key: "valueForMoney", label: "Value for money", hint: "Price efficiency inside your budget" },
  { key: "reviewEvidence", label: "Review evidence", hint: "Ratings and review volume when available" },
  { key: "warrantySupport", label: "Warranty and support", hint: "Coverage duration and support terms" },
];

export function ScoringWeightsEditor({
  weights,
  onChange,
  compact = false,
  showReset = true,
}: {
  weights: ScoringWeights;
  onChange: (next: ScoringWeights) => void;
  compact?: boolean;
  showReset?: boolean;
}) {
  const total = Object.values(weights).reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 text-[13px] text-muted-foreground">
        <span>Weights automatically normalize to 100% (raw: {total}%).</span>
        {showReset && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onChange({ ...DEFAULT_SCORING_WEIGHTS })}
          >
            Reset defaults
          </Button>
        )}
      </div>

      <div className={compact ? "space-y-3" : "grid gap-4 sm:grid-cols-2 lg:grid-cols-5"}>
        {WEIGHT_FIELDS.map(({ key, label, hint }) => (
          <div
            key={key}
            className="rounded-[12px] border border-line bg-background p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <label htmlFor={`weight-${key}`} className="text-[13px] font-medium text-foreground">
                {label}
              </label>
              <span className="font-display text-[14px] font-bold text-foreground tabular-nums">
                {weights[key]}%
              </span>
            </div>
            <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">{hint}</p>
            <input
              id={`weight-${key}`}
              type="range"
              min={0}
              max={80}
              value={weights[key]}
              onChange={(e) =>
                onChange({
                  ...weights,
                  [key]: Number(e.target.value),
                })
              }
              className="mt-2.5 w-full accent-[#FFB627] cursor-pointer"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
