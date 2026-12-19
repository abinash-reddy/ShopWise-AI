"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, useMotionValue, useSpring } from "framer-motion";
import { ExternalLink, Search, SlidersHorizontal } from "lucide-react";
import { HeroShortlistCard } from "@/components/bazaar/hero-shortlist-card";

const HEADLINE_WORDS = ["Tell", "us", "what", "you", "need.", "Get", "the", "three", "worth", "buying."];

const PLACEHOLDERS = [
  "Headphones for flights under ₹8,000",
  "Laptop for coding under ₹60,000",
  "Air fryer for a family of 4",
];

const EXAMPLE_CHIPS = [
  {
    text: "Laptop for coding under ₹60,000",
    cls: "bg-lavender/15 text-lavender border-lavender/35 hover:bg-lavender/25",
  },
  {
    text: "Air fryer for 4 people",
    cls: "bg-mint/15 text-mint border-mint/35 hover:bg-mint/25",
  },
  {
    text: "Gift for dad under ₹2,000",
    cls: "bg-chilli/15 text-chilli border-chilli/35 hover:bg-chilli/25",
  },
];

export function BazaarHero({
  initialQuery = "",
  onQueryChange,
}: {
  initialQuery?: string;
  onQueryChange?: (q: string) => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [focused, setFocused] = useState(false);
  const [placeholder, setPlaceholder] = useState("");
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isTouch, setIsTouch] = useState(false);
  const [activeChip, setActiveChip] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Magnetic button offset
  const magX = useMotionValue(0);
  const magY = useMotionValue(0);
  const smoothMagX = useSpring(magX, { stiffness: 300, damping: 20 });
  const smoothMagY = useSpring(magY, { stiffness: 300, damping: 20 });

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    setReducedMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    setIsTouch(window.matchMedia("(pointer: coarse)").matches);
  }, []);

  // Typewriter cycling placeholder (stops on focus or reduced motion)
  useEffect(() => {
    if (reducedMotion || focused || query.length > 0) {
      if (reducedMotion) setPlaceholder(PLACEHOLDERS[0]);
      return;
    }

    let phraseIdx = 0;
    let charIdx = 0;
    let deleting = false;
    let timer = 0;

    const tick = () => {
      const target = PLACEHOLDERS[phraseIdx];
      if (!deleting) {
        charIdx += 1;
        setPlaceholder(target.slice(0, charIdx));
        if (charIdx >= target.length) {
          deleting = true;
          timer = window.setTimeout(tick, 1800);
          return;
        }
        timer = window.setTimeout(tick, 45);
      } else {
        charIdx -= 1;
        setPlaceholder(target.slice(0, charIdx));
        if (charIdx <= 0) {
          deleting = false;
          phraseIdx = (phraseIdx + 1) % PLACEHOLDERS.length;
          timer = window.setTimeout(tick, 300);
          return;
        }
        timer = window.setTimeout(tick, 25);
      }
    };

    timer = window.setTimeout(tick, 250);
    return () => window.clearTimeout(timer);
  }, [reducedMotion, focused, query]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      router.push("/shop");
      return;
    }
    router.push(`/shop?q=${encodeURIComponent(trimmed)}`);
  };

  const handleChipClick = (text: string) => {
    setActiveChip(text);
    setTimeout(() => setActiveChip(null), 400);
    setFocused(true);
    inputRef.current?.focus();

    if (reducedMotion) {
      setQuery(text);
      onQueryChange?.(text);
      return;
    }

    let idx = 0;
    setQuery("");
    const interval = window.setInterval(() => {
      idx += 1;
      const next = text.slice(0, idx);
      setQuery(next);
      onQueryChange?.(next);
      if (idx >= text.length) window.clearInterval(interval);
    }, 18);
  };

  const handleBtnMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (isTouch || reducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = ((e.clientX - rect.left) / rect.width - 0.5) * 12;
    const dy = ((e.clientY - rect.top) / rect.height - 0.5) * 12;
    magX.set(Math.max(-6, Math.min(6, dx)));
    magY.set(Math.max(-6, Math.min(6, dy)));
  };

  const handleBtnLeave = () => {
    magX.set(0);
    magY.set(0);
  };

  return (
    <section
      id="hero"
      className="relative overflow-hidden bg-midnight pt-28 pb-20 text-white sm:pt-32 sm:pb-24 lg:pt-36 lg:pb-28"
    >
      {/* 3 Drifting Soft Radial Glows */}
      <div
        aria-hidden="true"
        className="glow-drift-a pointer-events-none absolute -right-32 -top-28 h-[520px] w-[520px] rounded-full blur-3xl"
        style={{ background: "radial-gradient(circle, rgba(255,182,39,0.20) 0%, transparent 70%)" }}
      />
      <div
        aria-hidden="true"
        className="glow-drift-b pointer-events-none absolute -left-36 top-20 h-[560px] w-[560px] rounded-full blur-3xl"
        style={{ background: "radial-gradient(circle, rgba(185,167,255,0.22) 0%, transparent 70%)" }}
      />
      <div
        aria-hidden="true"
        className="glow-drift-c pointer-events-none absolute bottom-0 left-1/3 h-[440px] w-[540px] rounded-full blur-3xl"
        style={{ background: "radial-gradient(circle, rgba(255,107,87,0.14) 0%, transparent 70%)" }}
      />

      {/* 3% Noise Texture Overlay */}
      <div aria-hidden="true" className="bazaar-noise absolute inset-0" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-14 lg:grid-cols-12 lg:gap-12">
          {/* Left Column */}
          <div className="lg:col-span-7">
            <h1
              className="font-display font-bold text-white"
              style={{
                fontSize: "clamp(2.35rem, 4.3vw, 4rem)",
                lineHeight: 1.04,
                letterSpacing: "-0.03em",
              }}
            >
              {HEADLINE_WORDS.map((word, idx) => (
                <span key={`${word}-${idx}`} className="inline-block overflow-hidden mr-[0.22em] pb-[0.06em]">
                  <motion.span
                    className={`inline-block ${
                      word === "three" || word === "worth" || word === "buying."
                        ? "text-marigold"
                        : "text-white"
                    }`}
                    initial={reducedMotion ? false : { y: "110%", opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{
                      duration: 0.55,
                      delay: reducedMotion ? 0 : 0.18 + idx * 0.055,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    {word}
                  </motion.span>
                </span>
              ))}
            </h1>

            <motion.p
              initial={reducedMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: reducedMotion ? 0 : 0.72, ease: [0.22, 1, 0.36, 1] }}
              className="mt-6 max-w-[58ch] text-[1.0625rem] leading-[1.6] text-mist-dark"
            >
              Describe it in your own words and set a budget. ShopWise compares the options and shows why each one made the list.
            </motion.p>

            {/* Big Search Input */}
            <motion.form
              onSubmit={handleSubmit}
              initial={reducedMotion ? false : { opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.5, delay: reducedMotion ? 0 : 0.8, ease: [0.22, 1, 0.36, 1] }}
              className="search-focus-pulse mt-8 flex max-w-[620px] flex-col gap-2 rounded-[16px] bg-white p-2 shadow-[0_18px_50px_rgba(8,6,28,0.4)] sm:h-16 sm:flex-row sm:items-center"
            >
              <div className="flex min-w-0 flex-1 items-center gap-2.5 pl-2.5">
                <Search className="h-5 w-5 shrink-0 text-mist" strokeWidth={2} aria-hidden="true" />
                <label htmlFor="bazaar-hero-search" className="sr-only">
                  What are you shopping for?
                </label>
                <input
                  ref={inputRef}
                  id="bazaar-hero-search"
                  type="text"
                  value={query}
                  onFocus={() => setFocused(true)}
                  onBlur={() => setFocused(false)}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    onQueryChange?.(e.target.value);
                  }}
                  placeholder={placeholder || PLACEHOLDERS[0]}
                  className="min-w-0 flex-1 bg-transparent py-2.5 pr-2 text-[15px] text-ink placeholder:text-mist focus:outline-none sm:text-[16px]"
                />
              </div>

              <motion.button
                type="submit"
                onMouseMove={handleBtnMove}
                onMouseLeave={handleBtnLeave}
                style={isTouch || reducedMotion ? undefined : { x: smoothMagX, y: smoothMagY }}
                whileTap={{ scale: 0.97 }}
                className="btn-shine h-12 w-full shrink-0 rounded-[12px] bg-marigold px-5 text-[15px] font-bold text-ink shadow-[0_6px_20px_rgba(255,182,39,0.3)] cursor-pointer sm:w-auto"
              >
                Find products
              </motion.button>
            </motion.form>

            {/* Tinted Example Chips */}
            <div className="mt-4 flex max-w-[620px] flex-wrap gap-2.5">
              {EXAMPLE_CHIPS.map((chip) => (
                <motion.button
                  key={chip.text}
                  type="button"
                  onClick={() => handleChipClick(chip.text)}
                  animate={activeChip === chip.text ? { scale: [1, 1.07, 1] } : { scale: 1 }}
                  transition={{ duration: 0.28 }}
                  className={`rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors cursor-pointer ${chip.cls}`}
                >
                  {chip.text}
                </motion.button>
              ))}
            </div>

            {/* Trust lines */}
            <div className="mt-7 flex flex-col gap-2.5 text-[14px] text-mist-dark sm:flex-row sm:flex-wrap sm:gap-x-7">
              <span className="inline-flex items-center gap-2">
                <ExternalLink className="h-4 w-4 shrink-0 text-mint" strokeWidth={1.9} />
                Every link opens a real store page
              </span>
              <span className="inline-flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 shrink-0 text-marigold" strokeWidth={1.9} />
                You decide what matters: price, battery, brand
              </span>
            </div>
          </div>

          {/* Right Column: Live Demo Shortlist Card */}
          <div className="lg:col-span-5">
            <HeroShortlistCard />
          </div>
        </div>
      </div>
    </section>
  );
}
