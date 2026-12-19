"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Clock,
  Compass,
  Grid3X3,
  Heart,
  History,
  LayoutDashboard,
  MessageSquare,
  Scale,
  Search,
  Settings,
  X,
} from "lucide-react";
import { getShoppingHistory } from "@/lib/storage";
import type { ShoppingSession } from "@/types/shopwise";

const QUICK_PAGES = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/shop", label: "Shopping assistant", icon: MessageSquare },
  { href: "/discover", label: "Discover products", icon: Compass },
  { href: "/compare", label: "Compare products", icon: Scale },
  { href: "/wishlist", label: "Wishlist", icon: Heart },
  { href: "/history", label: "Shopping history", icon: History },
  { href: "/discover#categories", label: "Categories", icon: Grid3X3 },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState<ShoppingSession[]>([]);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setRecent(getShoppingHistory().slice(0, 4));
    const t = window.setTimeout(() => inputRef.current?.focus(), 40);
    return () => window.clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    onClose();
    router.push(`/shop?q=${encodeURIComponent(q)}`);
  };

  const filteredPages = query.trim()
    ? QUICK_PAGES.filter((p) =>
        p.label.toLowerCase().includes(query.trim().toLowerCase())
      )
    : QUICK_PAGES;

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[80] flex items-start justify-center px-4 pt-[12vh]"
          role="dialog"
          aria-modal="true"
          aria-label="Search or navigate ShopWise"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#08061a]/65 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-xl overflow-hidden rounded-[16px] border border-line bg-surface shadow-[0_24px_70px_rgba(10,8,30,0.45)]"
          >
            <form onSubmit={handleSubmit} className="flex items-center gap-3 border-b border-line px-4 py-3.5">
              <Search className="h-4.5 w-4.5 shrink-0 text-mist dark:text-mist-dark" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search products, ask a question, or jump to a page…"
                className="min-w-0 flex-1 bg-transparent text-[15px] text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                className="rounded-[6px] border border-line px-2 py-0.5 text-[11px] font-medium text-muted-foreground hover:text-foreground cursor-pointer"
              >
                Esc
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1 text-muted-foreground hover:text-foreground sm:hidden cursor-pointer"
                aria-label="Close search"
              >
                <X className="h-4 w-4" />
              </button>
            </form>

            <div className="max-h-[60vh] overflow-y-auto p-2">
              {query.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    router.push(`/shop?q=${encodeURIComponent(query.trim())}`);
                  }}
                  className="mb-2 flex w-full items-center gap-3 rounded-[10px] bg-lavender/15 px-3 py-2.5 text-left text-[14px] font-medium text-foreground hover:bg-lavender/25 transition-colors cursor-pointer"
                >
                  <MessageSquare className="h-4 w-4 shrink-0 text-ink dark:text-lavender" />
                  <span className="truncate">
                    Ask shopping assistant: <strong className="font-semibold">{query.trim()}</strong>
                  </span>
                </button>
              )}

              {recent.length > 0 && !query.trim() && (
                <div className="mb-3">
                  <p className="px-3 py-1.5 text-[12px] font-medium text-muted-foreground">
                    Recent searches
                  </p>
                  {recent.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        onClose();
                        router.push(`/shop?session=${s.id}`);
                      }}
                      className="flex w-full items-center gap-3 rounded-[10px] px-3 py-2 text-left text-[14px] text-foreground hover:bg-surface-muted transition-colors cursor-pointer"
                    >
                      <Clock className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <span className="truncate flex-1">{s.query}</span>
                    </button>
                  ))}
                </div>
              )}

              <div>
                <p className="px-3 py-1.5 text-[12px] font-medium text-muted-foreground">
                  Go to page
                </p>
                {filteredPages.map((p) => {
                  const Icon = p.icon;
                  return (
                    <button
                      key={p.href}
                      type="button"
                      onClick={() => {
                        onClose();
                        router.push(p.href);
                      }}
                      className="flex w-full items-center gap-3 rounded-[10px] px-3 py-2 text-left text-[14px] text-foreground hover:bg-surface-muted transition-colors cursor-pointer"
                    >
                      <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <span>{p.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
