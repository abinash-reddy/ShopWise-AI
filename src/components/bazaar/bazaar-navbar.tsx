"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, Moon, Sun, Tag, X } from "lucide-react";
import { useTheme } from "@/components/theme-provider";

const NAV_LINKS = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#categories", label: "Categories" },
  { href: "#features", label: "Features" },
  { href: "#about", label: "About" },
];

export function BazaarNavbar() {
  const { theme, toggleTheme } = useTheme();
  const [scrolled, setScrolled] = useState(false);
  const [hoveredLink, setHoveredLink] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          scrolled
            ? "bg-midnight/92 backdrop-blur-md shadow-[0_8px_32px_rgba(10,8,30,0.45)] border-b border-white/10"
            : "bg-transparent border-b border-transparent"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Logo */}
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marigold"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-marigold text-ink">
              <Tag className="h-4 w-4" strokeWidth={2.4} />
            </span>
            <span className="font-display text-[18px] font-bold tracking-[-0.03em] text-white">
              ShopWise
            </span>
          </Link>

          {/* Desktop nav with sliding marigold underline */}
          <nav
            aria-label="Primary"
            className="hidden items-center gap-7 md:flex"
            onMouseLeave={() => setHoveredLink(null)}
          >
            {NAV_LINKS.map((link) => {
              const isActive = hoveredLink === link.href;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  onMouseEnter={() => setHoveredLink(link.href)}
                  onFocus={() => setHoveredLink(link.href)}
                  className="relative py-1.5 text-[14px] font-medium text-mist-dark transition-colors hover:text-white"
                >
                  {link.label}
                  {isActive && (
                    <motion.span
                      layoutId="bazaar-nav-underline"
                      transition={{ type: "spring", stiffness: 320, damping: 28 }}
                      className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-marigold"
                    />
                  )}
                </a>
              );
            })}
          </nav>

          {/* Right controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={(e) => toggleTheme(e)}
              className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-white/15 bg-white/5 text-white transition-colors hover:border-marigold/60 hover:bg-white/10 cursor-pointer"
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            >
              <motion.span
                key={theme}
                initial={{ rotate: -180, scale: 0.7, opacity: 0 }}
                animate={{ rotate: 0, scale: 1, opacity: 1 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="flex items-center justify-center"
              >
                {theme === "dark" ? (
                  <Sun className="h-4 w-4 text-marigold" strokeWidth={2} />
                ) : (
                  <Moon className="h-4 w-4 text-lavender" strokeWidth={2} />
                )}
              </motion.span>
            </button>

            <Link
              href="/dashboard"
              className="hidden rounded-[10px] px-2.5 py-1.5 text-[14px] font-medium text-mist-dark transition-colors hover:text-white sm:inline-flex"
            >
              Sign in
            </Link>

            <Link
              href="/shop"
              className="btn-shine inline-flex h-9 items-center justify-center rounded-[10px] bg-marigold px-3.5 text-[13px] font-semibold text-ink transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.97] whitespace-nowrap sm:px-4 sm:text-[14px]"
            >
              Start shopping
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-white/15 bg-white/5 text-white md:hidden cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Full-Height Right Slide Sheet */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-[70] md:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-[#08061a]/75 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 280, damping: 30 }}
              className="fixed inset-y-0 right-0 flex w-[82vw] max-w-xs flex-col border-l border-white/10 bg-midnight p-6 text-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <span className="inline-flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-marigold text-ink">
                    <Tag className="h-4 w-4" strokeWidth={2.4} />
                  </span>
                  <span className="font-display text-lg font-bold">ShopWise</span>
                </span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-white/15 text-white cursor-pointer"
                  aria-label="Close menu"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <nav className="mt-6 flex flex-col gap-2">
                {NAV_LINKS.map((link, idx) => (
                  <motion.a
                    key={link.href}
                    href={link.href}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.06 * idx + 0.08, ease: [0.22, 1, 0.36, 1] }}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl px-3 py-3 font-display text-xl font-bold text-white hover:bg-midnight-2"
                  >
                    {link.label}
                  </motion.a>
                ))}
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.34 }}
                  className="mt-4 border-t border-white/10 pt-5 flex flex-col gap-3"
                >
                  <Link
                    href="/dashboard"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-[12px] border border-white/20 py-3 text-center text-sm font-medium text-white"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/shop"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-[12px] bg-marigold py-3 text-center text-sm font-semibold text-ink"
                  >
                    Start shopping
                  </Link>
                </motion.div>
              </nav>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
