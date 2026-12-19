"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Clock, Scale, Trash2, ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import {
  deleteSavedComparison,
  deleteShoppingSession,
  getSavedComparisons,
  getShoppingHistory,
  setCompareQueue,
} from "@/lib/storage";
import type { SavedComparison, ShoppingSession } from "@/types/shopwise";

export default function HistoryPage() {
  const [sessions, setSessions] = useState<ShoppingSession[]>([]);
  const [comparisons, setComparisons] = useState<SavedComparison[]>([]);

  useEffect(() => {
    setSessions(getShoppingHistory());
    setComparisons(getSavedComparisons());
  }, []);

  return (
    <AppShell
      title="Shopping History"
      subtitle="Review past AI shopping searches, extracted requirements, recommendations, and saved side-by-side comparisons."
    >
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Sessions */}
        <section className="lg:col-span-7 space-y-3">
          <h2 className="text-base font-bold flex items-center gap-2">
            <Clock className="h-4 w-4 text-blue-600" />
            Past Shopping Sessions ({sessions.length})
          </h2>
          {sessions.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <p className="text-sm font-medium">No shopping sessions recorded yet.</p>
                <Link href="/shop" className="mt-3 inline-block">
                  <Button size="sm">Start AI Shopping</Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            sessions.map((s) => (
              <Card key={s.id}>
                <CardContent className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold">{s.title}</h3>
                        {s.usedDemoData && <Badge variant="warning">Demo Data</Badge>}
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">{s.query}</p>
                    </div>
                    <button
                      onClick={() => {
                        setSessions(deleteShoppingSession(s.id));
                        toast.info("Session deleted.");
                      }}
                      className="rounded-lg p-1.5 text-muted-foreground hover:bg-surface-muted hover:text-rose-600 cursor-pointer"
                      aria-label="Delete session"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-2 border-t border-border">
                    <span>
                      {s.recommendations.length} recommendation(s) · {formatDate(s.createdAt)}
                    </span>
                    <Link
                      href={`/shop?session=${s.id}`}
                      className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline"
                    >
                      Reopen <ArrowUpRight className="h-3 w-3" />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </section>

        {/* Saved Comparisons */}
        <section className="lg:col-span-5 space-y-3">
          <h2 className="text-base font-bold flex items-center gap-2">
            <Scale className="h-4 w-4 text-violet-600" />
            Saved Comparisons ({comparisons.length})
          </h2>
          {comparisons.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <p className="text-sm font-medium">No saved comparisons yet.</p>
                <Link href="/compare" className="mt-3 inline-block">
                  <Button variant="outline" size="sm">Open Compare Tool</Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            comparisons.map((c) => (
              <Card key={c.id}>
                <CardContent className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold">{c.title}</h3>
                      <p className="text-xs text-muted-foreground">
                        {c.products.length} products · {formatDate(c.createdAt)}
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setComparisons(deleteSavedComparison(c.id));
                        toast.info("Comparison removed.");
                      }}
                      className="rounded-lg p-1.5 text-muted-foreground hover:bg-surface-muted hover:text-rose-600 cursor-pointer"
                      aria-label="Delete comparison"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  {c.summary && (
                    <p className="text-xs text-muted-foreground line-clamp-2">{c.summary}</p>
                  )}
                  <Link
                    href="/compare"
                    onClick={() => setCompareQueue(c.productIds)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                  >
                    Reload Comparison <ArrowUpRight className="h-3 w-3" />
                  </Link>
                </CardContent>
              </Card>
            ))
          )}
        </section>
      </div>
    </AppShell>
  );
}
