"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  Compass,
  Grid3X3,
  Heart,
  History,
  LayoutDashboard,
  Lock,
  Menu,
  MessageSquare,
  Moon,
  Scale,
  Search,
  Settings,
  Sun,
  Tag,
  X,
} from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import { CommandPalette } from "@/components/command-palette";
import { cn } from "@/lib/utils";
import { getCompareQueue, getWishlist } from "@/lib/storage";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/shop", label: "Shopping assistant", icon: MessageSquare },
  { href: "/discover", label: "Discover products", icon: Compass },
  { href: "/compare", label: "Compare products", icon: Scale },
  { href: "/wishlist", label: "Wishlist", icon: Heart },
  { href: "/history", label: "Shopping history", icon: History },
  { href: "/discover#categories", label: "Categories", icon: Grid3X3 },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({
  children,
  title,
  subtitle,
  actions,
  fullBleed = false,
}: {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  fullBleed?: boolean;
}) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [compareCount, setCompareCount] = useState(0);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [compareBump, setCompareBump] = useState(0);
  const prevCompareRef = useRef(0);
  const [workspaceNoteOpen, setWorkspaceNoteOpen] = useState(false);

  // Auto-collapse sidebar to 72px icon rail on /shop; expand on hover
  const autoCollapse = pathname.startsWith("/shop");
  const [sidebarHovered, setSidebarHovered] = useState(false);
  const expanded = !autoCollapse || sidebarHovered;

  useEffect(() => {
    const sync = () => {
      const cLen = getCompareQueue().length;
      if (cLen > prevCompareRef.current) {
        setCompareBump((b) => b + 1);
      }
      prevCompareRef.current = cLen;
      setCompareCount(cLen);
      setWishlistCount(getWishlist().length);
    };
    sync();
    window.addEventListener("storage", sync);
    const interval = setInterval(sync, 900);
    return () => {
      window.removeEventListener("storage", sync);
      clearInterval(interval);
    };
  }, [pathname]);

  // Global Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const isNavActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard";
    if (href === "/discover#categories") return false;
    return pathname.startsWith(href);
  };

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Desktop Midnight Sidebar (both themes) */}
      <aside
        onMouseEnter={() => autoCollapse && setSidebarHovered(true)}
        onMouseLeave={() => autoCollapse && setSidebarHovered(false)}
        className={cn(
          "hidden shrink-0 flex-col bg-midnight text-white lg:flex sticky top-0 h-screen border-r border-white/10 transition-[width] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] z-40",
          expanded ? "w-[260px]" : "w-[72px]"
        )}
      >
        {/* Brand Header */}
        <div className="flex h-16 items-center border-b border-white/10 px-5 overflow-hidden">
          <Link href="/" className="flex items-center gap-3 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-marigold text-ink">
              <Tag className="h-4 w-4" strokeWidth={2.4} />
            </span>
            <span
              className={cn(
                "flex flex-col leading-none transition-opacity duration-200 whitespace-nowrap",
                expanded ? "opacity-100" : "opacity-0 pointer-events-none"
              )}
            >
              <span className="font-display text-[17px] font-bold tracking-tight text-white">
                ShopWise
              </span>
              <span className="mt-0.5 text-[11px] font-normal text-mist-dark">
                Shopping assistant
              </span>
            </span>
          </Link>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Sidebar" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(item.href);
            return (
              <Link
                key={item.label}
                href={item.href}
                title={!expanded ? item.label : undefined}
                className={cn(
                  "relative flex items-center justify-between rounded-[10px] px-3 py-2.5 text-[14px] font-medium transition-colors duration-150",
                  active
                    ? "bg-midnight-2 text-white"
                    : "text-white/80 hover:bg-midnight-2 hover:text-white"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="sidebar-active-marigold-bar"
                    transition={{ type: "spring", stiffness: 320, damping: 28 }}
                    className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-marigold"
                  />
                )}

                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="h-4.5 w-4.5 shrink-0" strokeWidth={1.9} />
                  <span
                    className={cn(
                      "truncate transition-opacity duration-200",
                      expanded ? "opacity-100" : "opacity-0 w-0 overflow-hidden"
                    )}
                  >
                    {item.label}
                  </span>
                </span>

                {expanded && item.href === "/compare" && compareCount > 0 && (
                  <span className="rounded-full bg-marigold px-2 py-0.5 text-[11px] font-bold text-ink tabular-nums">
                    {compareCount}
                  </span>
                )}
                {expanded && item.href === "/wishlist" && wishlistCount > 0 && (
                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-medium text-white tabular-nums">
                    {wishlistCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Collapsible Local Workspace Note */}
        <div className="border-t border-white/10 p-3">
          {expanded ? (
            <div className="rounded-[12px] border border-white/10 bg-midnight-2/70">
              <button
                type="button"
                onClick={() => setWorkspaceNoteOpen((v) => !v)}
                className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-[12px] font-medium text-mist-dark hover:text-white cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Lock className="h-3.5 w-3.5 shrink-0 text-lavender" />
                  Local workspace
                </span>
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 transition-transform duration-200",
                    workspaceNoteOpen && "rotate-180"
                  )}
                />
              </button>
              <AnimatePresence initial={false}>
                {workspaceNoteOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <p className="px-3 pb-3 text-[11.5px] leading-relaxed text-mist-dark">
                      Your history, wishlist, and scoring weights stay private in this browser.
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <div
              className="flex justify-center py-2 text-lavender"
              title="Local workspace — stays private in this browser"
            >
              <Lock className="h-4 w-4" />
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Slide-In Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-[70] flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-[#08061a]/70 backdrop-blur-[2px]"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 290, damping: 30 }}
              className="relative z-10 flex w-[272px] flex-col bg-midnight text-white shadow-2xl"
            >
              <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
                <Link href="/" onClick={() => setMobileOpen(false)} className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-marigold text-ink">
                    <Tag className="h-4 w-4" strokeWidth={2.4} />
                  </span>
                  <span className="font-display text-[17px] font-bold text-white">ShopWise</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-[10px] p-1.5 text-white/80 hover:bg-midnight-2 cursor-pointer"
                  aria-label="Close navigation"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="flex-1 space-y-1 p-3">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = isNavActive(item.href);
                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "relative flex items-center justify-between rounded-[10px] px-3 py-2.5 text-[14px] font-medium",
                        active ? "bg-midnight-2 text-white" : "text-white/80 hover:bg-midnight-2"
                      )}
                    >
                      {active && (
                        <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-marigold" />
                      )}
                      <span className="flex items-center gap-3">
                        <Icon className="h-4.5 w-4.5" strokeWidth={1.9} />
                        {item.label}
                      </span>
                    </Link>
                  );
                })}
              </nav>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar (64px) */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-surface px-4 md:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-[10px] p-2 text-foreground hover:bg-surface-muted lg:hidden cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="flex h-10 w-full max-w-md items-center justify-between gap-3 rounded-[10px] border border-line bg-background px-3.5 text-left text-[13.5px] text-muted-foreground transition-colors hover:border-ink/40 cursor-pointer"
              aria-label="Search or ask ShopWise"
            >
              <span className="flex items-center gap-2.5 truncate">
                <Search className="h-4 w-4 shrink-0" />
                <span className="truncate">Search or ask ShopWise…</span>
              </span>
              <kbd className="hidden shrink-0 rounded-[5px] border border-line bg-surface px-1.5 py-0.5 font-mono text-[11px] font-medium text-muted-foreground sm:inline-block">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/compare"
              data-compare-target="true"
              className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-line bg-surface px-3 text-[13px] font-medium text-foreground transition-colors hover:border-ink/40"
            >
              <Scale className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Compare</span>
              {compareCount > 0 && (
                <motion.span
                  key={compareBump}
                  initial={{ scale: 1.35 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 360, damping: 18 }}
                  className="rounded-full bg-marigold px-1.5 py-0.5 text-[10px] font-bold text-ink tabular-nums leading-none"
                >
                  {compareCount}
                </motion.span>
              )}
            </Link>

            <button
              type="button"
              onClick={(e) => toggleTheme(e)}
              className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-line bg-surface text-foreground transition-colors hover:border-ink/40 cursor-pointer"
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            >
              <motion.span
                key={theme}
                initial={{ rotate: -180, scale: 0.75, opacity: 0 }}
                animate={{ rotate: 0, scale: 1, opacity: 1 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="flex items-center justify-center"
              >
                {theme === "dark" ? (
                  <Sun className="h-4 w-4 text-marigold" />
                ) : (
                  <Moon className="h-4 w-4 text-ink" />
                )}
              </motion.span>
            </button>
          </div>
        </header>

        {/* Smooth 250ms page content transition (sidebar never re-animates) */}
        <motion.main
          key={pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className={cn(
            "flex-1 pb-24 lg:pb-8",
            fullBleed ? "p-0" : "px-4 py-6 md:px-8 md:py-7"
          )}
        >
          {!fullBleed && (title || subtitle || actions) && (
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                {title && (
                  <h1 className="font-display text-[2rem] font-bold tracking-[-0.02em] leading-tight text-foreground">
                    {title}
                  </h1>
                )}
                {subtitle && (
                  <p className="mt-1 max-w-2xl text-[0.9375rem] leading-[1.6] text-muted-foreground">
                    {subtitle}
                  </p>
                )}
              </div>
              {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
            </div>
          )}
          {children}
        </motion.main>

        {/* Mobile Bottom Tab Bar (5 key items) */}
        <nav
          aria-label="Mobile navigation"
          className="fixed inset-x-0 bottom-0 z-30 flex h-16 items-center justify-around border-t border-line bg-surface px-1 lg:hidden"
        >
          {[
            { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
            { href: "/shop", label: "Assistant", icon: MessageSquare },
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
                  "relative flex flex-col items-center justify-center gap-0.5 rounded-[10px] px-2.5 py-1.5 text-[10px] font-medium transition-colors",
                  active ? "text-foreground" : "text-muted-foreground"
                )}
              >
                {active && (
                  <span className="absolute top-0 h-[2px] w-6 rounded-full bg-marigold" />
                )}
                <Icon className="h-4.5 w-4.5" strokeWidth={active ? 2.2 : 1.8} />
                <span>{tab.label}</span>
                {typeof tab.badge === "number" && tab.badge > 0 && (
                  <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-marigold px-1 text-[9px] font-bold text-ink tabular-nums">
                    {tab.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
}
