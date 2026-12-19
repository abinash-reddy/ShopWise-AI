"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Compass,
  Heart,
  History,
  LayoutDashboard,
  Menu,
  Moon,
  Scale,
  Search,
  Settings,
  Sparkles,
  Sun,
  X,
  Grid3X3,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { useTheme } from "@/components/theme-provider";
import { cn } from "@/lib/utils";
import { getCompareQueue, getWishlist } from "@/lib/storage";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/shop", label: "AI Shopping Assistant", icon: Sparkles },
  { href: "/discover", label: "Discover Products", icon: Compass },
  { href: "/compare", label: "Compare Products", icon: Scale },
  { href: "/wishlist", label: "Wishlist", icon: Heart },
  { href: "/history", label: "Shopping History", icon: History },
  { href: "/discover#categories", label: "Categories", icon: Grid3X3 },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({
  children,
  title,
  subtitle,
  actions,
}: {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [compareCount, setCompareCount] = useState(0);
  const [wishlistCount, setWishlistCount] = useState(0);

  useEffect(() => {
    const sync = () => {
      setCompareCount(getCompareQueue().length);
      setWishlistCount(getWishlist().length);
    };
    sync();
    window.addEventListener("storage", sync);
    const interval = setInterval(sync, 1200);
    return () => {
      window.removeEventListener("storage", sync);
      clearInterval(interval);
    };
  }, [pathname]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    router.push(`/shop?q=${encodeURIComponent(q)}`);
    setSearchQuery("");
  };

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-surface lg:flex sticky top-0 h-screen">
        <div className="flex h-16 items-center border-b border-border px-5">
          <BrandLogo href="/" showTagline />
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : item.href !== "/discover#categories" && pathname.startsWith(item.href);
            return (
              <Link
                key={item.label}
                href={item.href}
                className={cn(
                  "flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-accent-soft text-blue-700 dark:text-blue-300"
                    : "text-muted-foreground hover:bg-surface-muted hover:text-foreground"
                )}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </span>
                {item.href === "/compare" && compareCount > 0 && (
                  <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white tabular-nums">
                    {compareCount}
                  </span>
                )}
                {item.href === "/wishlist" && wishlistCount > 0 && (
                  <span className="rounded-full bg-surface-muted px-2 py-0.5 text-[10px] font-semibold text-foreground tabular-nums">
                    {wishlistCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-border p-4">
          <div className="rounded-xl border border-blue-200/70 bg-gradient-to-br from-blue-50 to-violet-50 p-3.5 dark:border-blue-900/60 dark:from-blue-950/40 dark:to-violet-950/40">
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 dark:text-blue-300">
              <Sparkles className="h-3.5 w-3.5" />
              Local Workspace
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
              Saved history, wishlist, and weights stay private in your browser. No credit card or account required.
            </p>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col bg-surface shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-border px-5">
              <BrandLogo href="/" />
              <button
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 hover:bg-surface-muted"
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-3">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href !== "/discover#categories" && pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium",
                      active
                        ? "bg-accent-soft text-blue-700 dark:text-blue-300"
                        : "text-muted-foreground hover:bg-surface-muted hover:text-foreground"
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </span>
                  </Link>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-surface/90 px-4 backdrop-blur md:px-6">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 hover:bg-surface-muted lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <form onSubmit={handleSearch} className="relative hidden max-w-md flex-1 sm:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ask ShopWise AI... e.g. laptop for Python under ₹75,000"
                className="h-9 w-full rounded-xl border border-border bg-surface-muted/70 pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/25 transition-all"
              />
            </form>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/compare"
              className="hidden items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-1.5 text-xs font-medium hover:bg-surface-muted sm:inline-flex"
            >
              <Scale className="h-3.5 w-3.5 text-blue-600" />
              Compare
              {compareCount > 0 && (
                <span className="rounded-full bg-blue-600 px-1.5 text-[10px] font-bold text-white tabular-nums">
                  {compareCount}
                </span>
              )}
            </Link>
            <button
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface hover:bg-surface-muted transition-colors cursor-pointer"
              aria-label="Toggle theme"
              title="Toggle light/dark theme"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-slate-600" />
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 pb-24 md:px-8 md:py-8 lg:pb-8">
          {(title || subtitle || actions) && (
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                {title && (
                  <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground md:text-3xl">
                    {title}
                  </h1>
                )}
                {subtitle && (
                  <p className="mt-1 text-sm text-muted-foreground max-w-2xl">
                    {subtitle}
                  </p>
                )}
              </div>
              {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
            </div>
          )}
          {children}
        </main>

        {/* Mobile Bottom Navigation Bar */}
        <nav className="fixed bottom-0 inset-x-0 z-30 flex h-16 items-center justify-around border-t border-border glass-surface px-1 lg:hidden">
          {[
            { href: "/dashboard", label: "Home", icon: LayoutDashboard },
            { href: "/shop", label: "AI Shop", icon: Sparkles },
            { href: "/discover", label: "Discover", icon: Compass },
            { href: "/compare", label: "Compare", icon: Scale, badge: compareCount },
            { href: "/wishlist", label: "Saved", icon: Heart, badge: wishlistCount },
          ].map((tab) => {
            const Icon = tab.icon;
            const active =
              tab.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(tab.href);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={cn(
                  "relative flex flex-col items-center justify-center gap-0.5 rounded-xl px-3 py-1.5 text-[10px] font-semibold transition-colors",
                  active
                    ? "text-blue-600 dark:text-blue-400"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className="h-4.5 w-4.5" />
                <span>{tab.label}</span>
                {typeof tab.badge === "number" && tab.badge > 0 && (
                  <span className="absolute right-1.5 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-blue-600 px-1 text-[9px] font-bold text-white tabular-nums">
                    {tab.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
