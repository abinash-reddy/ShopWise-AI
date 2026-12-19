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
import { ScoringWeightsEditor } from "@/components/scoring-weights-editor";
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
    toast.success("Preferences saved.");
  };

  const handleWeightsChange = (next: ScoringWeights) => {
    const updated = { ...settings, scoringWeights: next };
    setSettings(updated);
    saveSettings(updated);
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
    if (
      !confirm(
        "Clear all saved wishlist items, shopping history, comparisons, and custom products?"
      )
    ) {
      return;
    }
    clearAllWorkspaceData();
    setSettings(DEFAULT_SETTINGS);
    toast.info("Local workspace cleared.");
  };

  return (
    <AppShell
      title="Settings"
      subtitle="Configure scoring weights, currency, sample data visibility, and local browser privacy."
      actions={
        <Button size="sm" onClick={handleSave}>
          Save preferences
        </Button>
      }
    >
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Gemini API Status */}
        <Card>
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-[1.1rem] font-bold">
                Gemini API status (server-side)
              </h2>
              {health?.geminiConfigured ? (
                <Badge variant="deal">
                  <CheckCircle2 className="h-3 w-3" />
                  Connected
                </Badge>
              ) : (
                <Badge variant="warning">
                  <Info className="h-3 w-3" />
                  Fallback mode
                </Badge>
              )}
            </div>
            <p className="text-[13.5px] leading-relaxed text-muted-foreground">
              {health?.notice ?? "Checking server configuration…"}
            </p>
            {health?.model && (
              <p className="rounded-[10px] bg-surface-muted px-3 py-1.5 font-mono text-[12px]">
                Active model: {health.model}
              </p>
            )}
          </CardContent>
        </Card>

        {/* Region & Sample Data */}
        <Card>
          <CardContent className="p-5 space-y-4">
            <h2 className="font-display text-[1.1rem] font-bold">
              Region and data sources
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[13px] font-medium">
                  Default currency
                </label>
                <select
                  value={settings.currency}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, currency: e.target.value }))
                  }
                  className="h-10 w-full rounded-[10px] border border-line bg-surface px-3 text-[14px]"
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[13px] font-medium">
                  Country or region
                </label>
                <input
                  value={settings.country}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, country: e.target.value }))
                  }
                  className="h-10 w-full rounded-[10px] border border-line bg-surface px-3 text-[14px]"
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-start gap-3 rounded-[12px] border border-line p-3">
              <input
                type="checkbox"
                checked={settings.demoModeEnabled}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    demoModeEnabled: e.target.checked,
                  }))
                }
                className="mt-1 accent-[#FFB627]"
              />
              <div>
                <div className="flex items-center gap-1.5 text-[13px] font-semibold">
                  <FlaskConical className="h-3.5 w-3.5 text-marigold" />
                  Show sample catalog
                </div>
                <p className="mt-0.5 text-[12px] text-muted-foreground">
                  Sample products use fictional brands and are always tagged Sample.
                </p>
              </div>
            </label>
          </CardContent>
        </Card>

        {/* Shared Scoring Weights Editor */}
        <Card className="lg:col-span-2">
          <CardContent className="p-5 space-y-4">
            <div>
              <h2 className="font-display text-[1.1rem] font-bold">
                Scoring weights
              </h2>
              <p className="text-[13px] text-muted-foreground">
                Synced directly with the Scoring weights drawer inside the Shopping assistant.
              </p>
            </div>
            <ScoringWeightsEditor
              weights={settings.scoringWeights}
              onChange={handleWeightsChange}
            />
          </CardContent>
        </Card>

        {/* Privacy & Local Data */}
        <Card className="lg:col-span-2">
          <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-mint/20 text-[#11805D] dark:text-mint">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-[1rem] font-bold">
                  Privacy and local storage
                </h2>
                <p className="mt-0.5 max-w-xl text-[13px] text-muted-foreground">
                  ShopWise stores no payment details. Your wishlist, searches, and custom products stay inside this browser.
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
                Clear all
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
