"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { CategoryIcon } from "@/components/category-icon";
import { CATEGORIES } from "@/lib/categories";

const TINTS = [
  "bg-lavender/18 border-lavender/45 hover:bg-lavender/28 text-foreground",
  "bg-mint/18 border-mint/45 hover:bg-mint/28 text-foreground",
  "bg-chilli/14 border-chilli/40 hover:bg-chilli/22 text-foreground",
  "bg-marigold/18 border-marigold/45 hover:bg-marigold/28 text-foreground",
];

export default function CategoriesPage() {
  return (
    <AppShell
      title="Categories"
      subtitle="Pick a category to browse products with tailored specification filters."
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {CATEGORIES.map((cat, idx) => (
          <motion.div
            key={cat.id}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: idx * 0.03 }}
          >
            <Link
              href={`/discover?category=${cat.id}`}
              className={`group flex h-full flex-col justify-between rounded-[16px] border p-5 transition-all duration-200 hover:-translate-y-1 ${TINTS[idx % TINTS.length]}`}
            >
              <div>
                <div className="flex h-12 w-12 items-center justify-center rounded-[12px] bg-surface border border-line text-foreground">
                  <CategoryIcon name={cat.iconName} className="h-6 w-6" />
                </div>
                <h2 className="mt-4 font-display text-[1.2rem] font-bold text-foreground">
                  {cat.name}
                </h2>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">
                  {cat.description}
                </p>
              </div>
              <div className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-foreground">
                Browse category
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </AppShell>
  );
}
