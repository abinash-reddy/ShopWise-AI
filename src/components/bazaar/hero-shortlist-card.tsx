"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { BatteryCharging, Star, TrendingDown } from "lucide-react";

interface DemoProduct {
  rank: number;
  name: string;
  price: number;
  score: number;
  reason: string;
}

interface DemoScenario {
  query: string;
  countTarget: number;
  products: DemoProduct[];
  badges: [string, string, string];
}

const SCENARIOS: DemoScenario[] = [
  {
    query: "Headphones for flights, under ₹8,000",
    countTarget: 42,
    products: [
      {
        rank: 1,
        name: "Aurora ANC 300",
        price: 7499,
        score: 92,
        reason: "Deep cabin noise cancelling and 38h battery.",
      },
      {
        rank: 2,
        name: "Pulse Air",
        price: 5999,
        score: 86,
        reason: "Lowest price with multipoint & compact case.",
      },
      {
        rank: 3,
        name: "Nimbus Wireless",
        price: 6499,
        score: 81,
        reason: "Lightest fit for long trips, solid comfort.",
      },
    ],
    badges: ["₹1,200 cheaper", "4.6★ avg rating", "40h battery"],
  },
  {
    query: "Laptop for coding, under ₹60,000",
    countTarget: 37,
    products: [
      {
        rank: 1,
        name: "CraftBook 14 Pro",
        price: 57990,
        score: 94,
        reason: "16GB RAM, matte IPS display & Linux-ready.",
      },
      {
        rank: 2,
        name: "VoltEdge Air 15",
        price: 54490,
        score: 88,
        reason: "10h battery life with fast USB-C charging.",
      },
      {
        rank: 3,
        name: "Orbit Dev Lite",
        price: 51990,
        score: 83,
        reason: "Upgradeable SSD slot and quiet dual fans.",
      },
    ],
    badges: ["₹5,510 saved", "4.7★ avg rating", "10h battery"],
  },
  {
    query: "Air fryer for a family of 4",
    countTarget: 29,
    products: [
      {
        rank: 1,
        name: "CrispMate XL 6L",
        price: 6899,
        score: 91,
        reason: "Fits whole meals evenly, dishwasher-safe basket.",
      },
      {
        rank: 2,
        name: "SteamCrisp 5.5L",
        price: 5499,
        score: 85,
        reason: "Quiet fan and accurate digital presets.",
      },
      {
        rank: 3,
        name: "AeroChef Compact",
        price: 4799,
        score: 80,
        reason: "Smallest counter footprint at budget price.",
      },
    ],
    badges: ["₹1,400 cheaper", "4.5★ avg rating", "6L basket"],
  },
];

function CountUp({ value, prefix = "" }: { value: number; prefix?: string }) {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setDisplay(value);
      return;
    }
    const start = Math.round(value * 0.6);
    const duration = 550;
    const t0 = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(start + (value - start) * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return (
    <span className="tabular-nums">
      {prefix}
      {display.toLocaleString("en-IN")}
    </span>
  );
}

type Phase = "typing" | "comparing" | "skeleton" | "results";

export function HeroShortlistCard() {
  const cardRef = useRef<HTMLDivElement>(null);
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [phase, setPhase] = useState<Phase>("results");
  const [typedHeader, setTypedHeader] = useState(SCENARIOS[0].query);
  const [comparedCount, setComparedCount] = useState(SCENARIOS[0].countTarget);
  const [isVisible, setIsVisible] = useState(true);
  const [isTabActive, setIsTabActive] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isTouch, setIsTouch] = useState(false);

  // Cursor 3D tilt + floating chip parallax
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothX = useSpring(mouseX, { stiffness: 180, damping: 24 });
  const smoothY = useSpring(mouseY, { stiffness: 180, damping: 24 });

  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-6, 6]);
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [6, -6]);
  const chipX = useTransform(smoothX, [-0.5, 0.5], [-10, 10]);
  const chipY = useTransform(smoothY, [-0.5, 0.5], [-10, 10]);

  useEffect(() => {
    setReducedMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    setIsTouch(window.matchMedia("(pointer: coarse)").matches);

    const onVis = () => setIsTabActive(!document.hidden);
    document.addEventListener("visibilitychange", onVis);

    const obs = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { threshold: 0.1 }
    );
    if (cardRef.current) obs.observe(cardRef.current);

    return () => {
      document.removeEventListener("visibilitychange", onVis);
      obs.disconnect();
    };
  }, []);

  // Looping ~9s demo sequence
  useEffect(() => {
    if (reducedMotion || !isVisible || !isTabActive) return;

    const scenario = SCENARIOS[scenarioIdx];
    const timers: number[] = [];
    let cancelled = false;

    const runLoop = () => {
      // a) Type query header
      setPhase("typing");
      setTypedHeader("");
      setComparedCount(0);

      let i = 0;
      const typeInterval = window.setInterval(() => {
        if (cancelled) return;
        i += 1;
        setTypedHeader(scenario.query.slice(0, i));
        if (i >= scenario.query.length) {
          window.clearInterval(typeInterval);
        }
      }, 28);
      timers.push(typeInterval);

      // b) Comparing shimmer + counter
      timers.push(
        window.setTimeout(() => {
          if (cancelled) return;
          setPhase("comparing");
          let c = 0;
          const countInterval = window.setInterval(() => {
            if (cancelled) return;
            c += Math.ceil(scenario.countTarget / 14);
            if (c >= scenario.countTarget) {
              setComparedCount(scenario.countTarget);
              window.clearInterval(countInterval);
            } else {
              setComparedCount(c);
            }
          }, 55);
          timers.push(countInterval);
        }, 1250)
      );

      // c) Skeleton rows shimmer
      timers.push(
        window.setTimeout(() => {
          if (cancelled) return;
          setPhase("skeleton");
        }, 2350)
      );

      // d & e) Real rows drop in + Best pick stamp
      timers.push(
        window.setTimeout(() => {
          if (cancelled) return;
          setPhase("results");
        }, 3250)
      );

      // f) Hold ~3.5s, crossfade to next scenario
      timers.push(
        window.setTimeout(() => {
          if (cancelled) return;
          setScenarioIdx((prev) => (prev + 1) % SCENARIOS.length);
        }, 8800)
      );
    };

    runLoop();

    return () => {
      cancelled = true;
      timers.forEach((id) => {
        window.clearTimeout(id);
        window.clearInterval(id);
      });
    };
  }, [scenarioIdx, reducedMotion, isVisible, isTabActive]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isTouch || reducedMotion || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const scenario = SCENARIOS[scenarioIdx];
  const paused = !isVisible || !isTabActive;

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`relative mx-auto w-full max-w-[490px] ${paused ? "anim-paused" : ""}`}
      style={{ perspective: 1100 }}
    >
      {/* Floating Chips around the card */}
      <motion.div
        style={isTouch || reducedMotion ? undefined : { x: chipX, y: chipY }}
        className="pointer-events-none hidden sm:block"
      >
        <div className="chip-bob-1 absolute -left-8 -top-5 z-20 inline-flex items-center gap-1.5 rounded-full border border-chilli/40 bg-[#2a1738] px-3 py-1.5 text-[12px] font-semibold text-chilli shadow-lg">
          <TrendingDown className="h-3.5 w-3.5" />
          {scenario.badges[0]}
        </div>
        <div className="chip-bob-2 absolute -right-6 top-14 z-20 inline-flex items-center gap-1.5 rounded-full border border-marigold/40 bg-[#2a2330] px-3 py-1.5 text-[12px] font-semibold text-marigold shadow-lg">
          <Star className="h-3.5 w-3.5 fill-marigold" />
          {scenario.badges[1]}
        </div>
        <div className="chip-bob-3 absolute -bottom-5 left-10 z-20 inline-flex items-center gap-1.5 rounded-full border border-mint/40 bg-[#142d3b] px-3 py-1.5 text-[12px] font-semibold text-mint shadow-lg">
          <BatteryCharging className="h-3.5 w-3.5" />
          {scenario.badges[2]}
        </div>
      </motion.div>

      {/* Tilt wrapper + rotating conic border */}
      <motion.div
        style={
          isTouch || reducedMotion
            ? undefined
            : { rotateX, rotateY, transformStyle: "preserve-3d" }
        }
        className="shortlist-conic-border shadow-[0_24px_70px_rgba(8,6,28,0.6)]"
      >
        <div className="overflow-hidden rounded-[20px] bg-midnight-2 p-5 text-white sm:p-6">
          {/* Card Header */}
          <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
            <div className="min-w-0 flex-1">
              <p className="min-h-[26px] font-display text-[17px] font-bold leading-snug text-white">
                {typedHeader}
                {phase === "typing" && (
                  <span className="ml-0.5 inline-block h-4 w-[2px] animate-pulse bg-marigold align-middle" />
                )}
              </p>
              <div className="mt-1.5 flex items-center gap-2 text-[12px] text-mist-dark">
                {phase === "comparing" ? (
                  <span className="inline-flex items-center gap-1.5 text-marigold">
                    Comparing products…{" "}
                    <span className="font-semibold tabular-nums">{comparedCount}</span>
                  </span>
                ) : phase === "results" ? (
                  <span className="text-mint tabular-nums">
                    Ranked top 3 of {scenario.countTarget} options
                  </span>
                ) : (
                  <span>Shortlisting best matches</span>
                )}
              </div>
            </div>
            <span className="shrink-0 rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-mist-dark">
              Sample
            </span>
          </div>

          {/* Card Body */}
          <div className="mt-4 min-h-[272px]">
            <AnimatePresence mode="wait">
              {(phase === "typing" || phase === "comparing") && (
                <motion.div
                  key="comparing"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-4 py-8"
                >
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                    <motion.div
                      initial={{ scaleX: 0.15 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
                      className="shimmer-bar h-full origin-left rounded-full bg-gradient-to-r from-marigold via-chilli to-mint"
                    />
                  </div>
                  <div className="space-y-3 pt-2">
                    {[1, 2, 3].map((n) => (
                      <div key={n} className="h-14 rounded-2xl bg-white/5 shimmer-bar" />
                    ))}
                  </div>
                </motion.div>
              )}

              {phase === "skeleton" && (
                <motion.div
                  key="skeleton"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-3 py-1"
                >
                  {[1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className="rounded-2xl border border-white/10 bg-white/5 p-3.5 shimmer-bar"
                    >
                      <div className="h-4 w-1/2 rounded bg-white/10" />
                      <div className="mt-2 h-2 w-full rounded bg-white/10" />
                      <div className="mt-2 h-3 w-3/4 rounded bg-white/10" />
                    </div>
                  ))}
                </motion.div>
              )}

              {phase === "results" && (
                <motion.ul
                  key={`results-${scenarioIdx}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-3"
                >
                  {scenario.products.map((item, idx) => (
                    <motion.li
                      key={item.name}
                      initial={reducedMotion ? false : { opacity: 0, y: 18, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{
                        type: "spring",
                        stiffness: 260,
                        damping: 24,
                        delay: reducedMotion ? 0 : idx * 0.14,
                      }}
                      className={`relative rounded-2xl border p-3.5 ${
                        idx === 0
                          ? "border-marigold/50 bg-[#2a236b]"
                          : "border-white/10 bg-white/[0.04]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white/10 text-[12px] font-bold text-white tabular-nums">
                            {item.rank}
                          </span>
                          <span className="font-display text-[15px] font-bold text-white truncate">
                            {item.name}
                          </span>
                          {idx === 0 && (
                            <motion.span
                              initial={
                                reducedMotion
                                  ? false
                                  : { scale: 1.45, rotate: -10, opacity: 0 }
                              }
                              animate={
                                reducedMotion
                                  ? undefined
                                  : {
                                      scale: 1,
                                      rotate: [-10, 2, -4, -3],
                                      opacity: 1,
                                    }
                              }
                              transition={{
                                delay: reducedMotion ? 0 : 0.45,
                                duration: 0.45,
                                ease: [0.22, 1, 0.36, 1],
                              }}
                              className="inline-flex items-center rounded-[5px] bg-marigold px-2 py-0.5 text-[11px] font-bold text-ink shadow-sm"
                            >
                              Best pick
                            </motion.span>
                          )}
                        </div>
                        <span className="shrink-0 text-[14px] font-semibold text-white">
                          <CountUp value={item.price} prefix="₹" />
                        </span>
                      </div>

                      {/* Mint score bar */}
                      <div className="mt-2.5 flex items-center gap-2.5">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                          <motion.div
                            initial={reducedMotion ? false : { scaleX: 0 }}
                            animate={{ scaleX: item.score / 100 }}
                            transition={{
                              duration: 0.7,
                              delay: reducedMotion ? 0 : idx * 0.14 + 0.15,
                              ease: [0.22, 1, 0.36, 1],
                            }}
                            className="h-full origin-left rounded-full bg-mint"
                          />
                        </div>
                        <span className="shrink-0 text-[12px] font-bold text-mint tabular-nums">
                          {item.score}
                        </span>
                      </div>

                      <p className="mt-1.5 text-[12.5px] leading-snug text-mist-dark">
                        {item.reason}
                      </p>
                    </motion.li>
                  ))}
                </motion.ul>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
