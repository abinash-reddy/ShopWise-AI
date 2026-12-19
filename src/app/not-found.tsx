"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Search, Tag } from "lucide-react";

export default function NotFound() {
  const router = useRouter();
  const [query, setQuery] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    router.push(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-midnight px-4 text-center text-white">
      <motion.div
        animate={{ y: [-6, 6, -6], rotate: [-4, 4, -4] }}
        transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
        className="mb-6 flex h-16 w-16 items-center justify-center rounded-[16px] bg-marigold text-ink shadow-xl"
      >
        <Tag className="h-8 w-8" strokeWidth={2.2} />
      </motion.div>

      <h1 className="font-display text-[clamp(2rem,4vw,3.2rem)] font-bold">
        This shelf is empty.
      </h1>
      <p className="mt-3 max-w-md text-[15px] text-mist-dark">
        We couldn&rsquo;t find that page. Tell ShopWise what you&rsquo;re looking for instead.
      </p>

      <form
        onSubmit={handleSubmit}
        className="mt-7 flex w-full max-w-md flex-col gap-2 rounded-[14px] bg-white p-1.5 sm:flex-row sm:items-center"
      >
        <div className="flex min-w-0 flex-1 items-center gap-2 pl-2.5">
          <Search className="h-4 w-4 shrink-0 text-mist" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. Headphones under ₹8,000"
            className="min-w-0 flex-1 bg-transparent py-2 text-[14px] text-ink placeholder:text-mist focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="rounded-[10px] bg-marigold px-4 py-2 text-[14px] font-bold text-ink cursor-pointer"
        >
          Find products
        </button>
      </form>

      <Link
        href="/"
        className="mt-6 text-[14px] font-medium text-mist-dark underline underline-offset-4 hover:text-marigold"
      >
        Back to home
      </Link>
    </div>
  );
}
