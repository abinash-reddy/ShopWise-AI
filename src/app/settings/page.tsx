"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Download,
  FlaskConical,
  Info,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  clearAllWorkspaceData,
  DEFAULT_SETTINGS,
  exportWorkspaceData,
  getSettings,
  saveSettings,
} from "@/lib/storage";
import type { ScoringWeights, UserSettings } from "@/types/shopwise";

export default function SettingsPage() {
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [health, setHealth] = useState<{
    geminiConfigured: boolean;
    model: string | null;
    notice: string;
  } | null>(null);

  useEffect(() => {
    setSettings(getSettings());
    fetch("/api/health")
      .then((r) => r.json())
      .then((d) => setHealth(d))
      .catch(() => {});
  }, []);

  const handleSave = () => {
    saveSettings(settings);
    toast.success("Workspace preferences saved locally.");
  };

  const handleExport = () => {
    const json = exportWorkspaceData();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `shopwise-workspace-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported local workspace backup.");
  };

  const handleClear = () => {
    if (!confirm("Clear all saved wishlist items, shopping history, comparisons, and custom products?")) {
      return;
    }
    clearAllWorkspaceData();
    setSettings(DEFAULT_SETTINGS);
    toast.info("Local workspace cleared.");
  };

  const weightTotal = Object.values(settings.scoringWeights).reduce((a, b) => a + b, 0);

  return (
    <AppShell
      title="Settings"
      subtitle="Configure your currency, transparent heuristic weights, demo catalog visibility, and local data privacy."
      actions={
        <Button size="sm" onClick={handleSave}>
          Save Preferences
        </Button>
      }
    >
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Gemini API Status */}
        <Card>
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">Gemini API Status (Server-Side)</h2>
              {health?.geminiConfigured ? (
                <Badge variant="success">
                  <CheckCircle2 className="h-3 w-3" />
                  Connected
                </Badge>
              ) : (
                <Badge variant="warning">
                  <Info className="h-3 w-3" />
                  Fallback Mode
                </Badge>
              )}
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {health?.notice ?? "Checking server configuration..."}
            </p>
            {health?.model && (
              <p className="text-xs font-mono bg-surface-muted rounded-lg px-3 py-1.5">
                Active Model: {health.model}
              </p>
            )}
            <div className="rounded-xl bg-surface-muted p-3 text-[11px] font-mono text-muted-foreground">
              <div># .env.local (server-only, never exposed to browser)</div>
              <div>GEMINI_API_KEY=your_api_key_here</div>
              <div>GEMINI_MODEL=gemini-2.5-flash</div>
            </div>
          </CardContent>
        </Card>

        {/* Locale & Demo Mode */}
        <Card>
          <CardContent className="p-5 space-y-4">
            <h2 className="text-base font-bold">Region & Data Sources</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium block mb-1">Default Currency</label>
                <select
                  value={settings.currency}
                  onChange={(e) => setSettings((s) => ({ ...s, currency: e.target.value }))}
                  className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm"
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium block mb-1">Country / Region</label>
                <input
                  value={settings.country}
                  onChange={(e) => setSettings((s) => ({ ...s, country: e.target.value }))}
                  className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm"
                />
              </div>
            </div>

            <label className="flex items-start gap-3 rounded-xl border border-border p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.demoModeEnabled}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, demoModeEnabled: e.target.checked }))
                }
                className="mt-1 accent-blue-600"
              />
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold">
                  <FlaskConical className="h-3.5 w-3.5 text-amber-600" />
                  Include Illustrative Demo Catalog
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Demo entries are always labeled with a Demo Data badge and never mixed silently with verified or user-added URLs.
                </p>
              </div>
            </label>
          </CardContent>
        </Card>

        {/* Configurable Heuristic Weights */}
        <Card className="lg:col-span-2">
          <CardContent className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold">Default Scoring Weights</h2>
                <p className="text-xs text-muted-foreground">
                  ShopWise AI normalizes weights automatically to 100%. Raw total: {weightTotal}%
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setSettings((s) => ({
                    ...s,
                    scoringWeights: DEFAULT_SETTINGS.scoringWeights,
                  }))
                }
              >
                Reset Defaults
              </Button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {(
                [
                  ["requirementMatch", "Requirement Match"],
                  ["specifications", "Specifications"],
                  ["valueForMoney", "Value for Money"],
                  ["reviewEvidence", "Review Evidence"],
                  ["warrantySupport", "Warranty & Support"],
                ] as [keyof ScoringWeights, string][]
              ).map(([key, label]) => (
                <div key={key} className="rounded-xl bg-surface-muted p-3">
                  <div className="flex justify-between text-xs font-medium mb-2">
                    <span>{label}</span>
                    <span className="tabular-nums font-bold text-blue-600">
                      {settings.scoringWeights[key]}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={80}
                    value={settings.scoringWeights[key]}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        scoringWeights: {
                          ...s.scoringWeights,
                          [key]: Number(e.target.value),
                        },
                      }))
                    }
                    className="w-full accent-blue-600"
                  />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Privacy & Local Data */}
        <Card className="lg:col-span-2">
          <CardContent className="p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-sm font-bold">Privacy & Local Storage</h2>
                <p className="text-xs text-muted-foreground max-w-xl mt-0.5">
                  ShopWise AI stores zero payment details and sends no background telemetry. Your wishlist, sessions, and custom products stay inside your browser unless you clear or export them.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={handleExport}>
                <Download className="h-3.5 w-3.5" />
                Export JSON
              </Button>
              <Button variant="danger" size="sm" onClick={handleClear}>
                <Trash2 className="h-3.5 w-3.5" />
                Clear Data
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
