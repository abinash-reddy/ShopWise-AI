"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Dumbbell, Gift, Home, Laptop, Search, Shirt, Droplet } from "lucide-react";
import { BazaarNavbar } from "@/components/bazaar/bazaar-navbar";
import { BazaarHero } from "@/components/bazaar/bazaar-hero";
import { BrandLogo } from "@/components/brand-logo";

const STEPS = [
  {
    number: "1",
    title: "Describe what you need",
    body: "Type your use case, preferences, and budget in plain words. No filter forms to fight with.",
  },
  {
    number: "2",
    title: "We compare specs, prices and reviews",
    body: "Options are checked against your must-haves, warranty terms, and real trade-offs.",
  },
  {
    number: "3",
    title: "Get a ranked shortlist with reasons",
    body: "See the three products worth your money and the clear reason each one earned its spot.",
  },
];

const CATEGORY_TILES = [
  { label: "Electronics", href: "/discover?category=electronics", icon: Laptop, tint: "bg-lavender/20 border-lavender/40 text-ink dark:text-white" },
  { label: "Home & kitchen", href: "/discover?category=home-appliances", icon: Home, tint: "bg-mint/20 border-mint/40 text-ink dark:text-white" },
  { label: "Fashion", href: "/discover?category=fashion", icon: Shirt, tint: "bg-chilli/15 border-chilli/35 text-ink dark:text-white" },
  { label: "Beauty", href: "/discover?category=beauty", icon: Droplet, tint: "bg-marigold/20 border-marigold/45 text-ink dark:text-white" },
  { label: "Sports", href: "/discover?category=footwear", icon: Dumbbell, tint: "bg-lavender/20 border-lavender/40 text-ink dark:text-white" },
  { label: "Gifts", href: "/discover?category=accessories", icon: Gift, tint: "bg-mint/20 border-mint/40 text-ink dark:text-white" },
];

const REASONS = [
  {
    title: "Real links only",
    body: "We never invent product links.",
  },
  {
    title: "Your priorities, your ranking",
    body: "Adjust how much price, ratings or specs count.",
  },
  {
    title: "Samples are always labelled",
    body: "You'll always know when you're looking at demo data.",
  },
  {
    title: "Reasons, not just scores",
    body: "Every pick comes with why it's there.",
  },
];

export default function LandingPage() {
  const router = useRouter();
  const [ctaQuery, setCtaQuery] = useState("");

  const navigateToShop = (raw: string) => {
    const q = raw.trim();
    if (!q) {
      router.push("/shop");
      return;
    }
    router.push(`/shop?q=${encodeURIComponent(q)}`);
  };

  return (
    <div className="min-h-screen bg-paper text-foreground">
      {/* Phase 1: Bazaar Night Navbar + Live Animated Hero */}
      <BazaarNavbar />
      <main>
        <BazaarHero />

        {/* Existing below-the-fold sections (Phase 2 upgrades these) */}
        <section id="how-it-works" className="border-y border-line bg-shelf py-16 md:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <h2 className="font-display text-[clamp(2rem,3.5vw,3rem)] font-bold text-foreground">
              How it works
            </h2>

            <ol className="mt-10 grid gap-10 md:grid-cols-3 md:gap-8">
              {STEPS.map((step) => (
                <li key={step.number} className="border-t border-line pt-5">
                  <span className="font-display text-[15px] font-bold text-mist dark:text-mist-dark tabular-nums">
                    0{step.number}
                  </span>
                  <h3 className="mt-2 font-display text-[20px] font-bold leading-snug text-foreground">
                    {step.title}
                  </h3>
                  <p className="mt-2 max-w-[36ch] text-[15px] leading-[1.6] text-slate">
                    {step.body}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="categories" className="bg-paper py-16 md:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <h2 className="font-display text-[clamp(2rem,3.5vw,3rem)] font-bold text-foreground">
              Categories
            </h2>

            <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {CATEGORY_TILES.map((cat) => {
                const Icon = cat.icon;
                return (
                  <Link
                    key={cat.label}
                    href={cat.href}
                    className={`flex items-center gap-2.5 rounded-[12px] border px-4 py-3.5 text-[14px] font-semibold transition-transform hover:-translate-y-0.5 ${cat.tint}`}
                  >
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={2} />
                    <span className="truncate">{cat.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        <section id="features" className="border-t border-line bg-shelf py-16 md:py-20">
          <div id="about" className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <h2 className="font-display text-[clamp(2rem,3.5vw,3rem)] font-bold text-foreground">
              Why ShopWise
            </h2>

            <dl className="mt-10 grid gap-x-12 gap-y-8 md:grid-cols-2">
              {REASONS.map((item) => (
                <div key={item.title} className="border-t border-line pt-5">
                  <dt className="font-display text-[20px] font-bold text-foreground">
                    {item.title}
                  </dt>
                  <dd className="mt-1.5 max-w-[52ch] text-[1.0625rem] leading-[1.6] text-slate">
                    {item.body}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="bg-midnight py-16 text-white md:py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <h2 className="font-display text-[clamp(2rem,3.5vw,3rem)] font-bold text-white">
              What are you shopping for?
            </h2>
            <p className="mt-2.5 text-[1.0625rem] leading-[1.6] text-mist-dark">
              Start with a sentence and your budget. We will handle the shortlist.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                navigateToShop(ctaQuery);
              }}
              className="mt-7 flex flex-col gap-2 rounded-[16px] bg-white p-2 sm:h-16 sm:flex-row sm:items-center"
            >
              <div className="flex min-w-0 flex-1 items-center gap-2.5 pl-2.5">
                <Search className="h-5 w-5 shrink-0 text-mist" strokeWidth={2} aria-hidden="true" />
                <input
                  id="bazaar-cta-search"
                  name="q"
                  type="text"
                  value={ctaQuery}
                  onChange={(e) => setCtaQuery(e.target.value)}
                  placeholder="e.g. Headphones for flights under ₹8,000"
                  className="min-w-0 flex-1 bg-transparent py-2.5 text-[15px] text-ink placeholder:text-mist focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="h-12 w-full shrink-0 rounded-[12px] bg-marigold px-5 text-[15px] font-bold text-ink cursor-pointer sm:w-auto"
              >
                Find products
              </button>
            </form>
          </div>
        </section>
      </main>

      <footer className="bg-midnight-2 py-12 text-mist-dark">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 sm:px-6 md:flex-row md:items-start md:justify-between lg:px-8">
          <div>
            <BrandLogo href="/" inverted />
            <p className="mt-3 max-w-[34ch] text-[14px] leading-relaxed text-mist-dark">
              An AI shopping assistant that helps you compare clearly and buy with confidence.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-x-12 gap-y-2.5 text-[14px]">
            <Link href="/shop" className="hover:text-marigold transition-colors">Start shopping</Link>
            <Link href="/dashboard" className="hover:text-marigold transition-colors">Dashboard</Link>
            <Link href="/discover" className="hover:text-marigold transition-colors">Categories</Link>
            <Link href="/compare" className="hover:text-marigold transition-colors">Compare products</Link>
            <Link href="/wishlist" className="hover:text-marigold transition-colors">Wishlist</Link>
            <Link href="/settings" className="hover:text-marigold transition-colors">Settings</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
