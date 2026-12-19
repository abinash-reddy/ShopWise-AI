"use client";

import { useState } from "react";
import { Loader2, Link2, PenLine, X } from "lucide-react";
import { toast } from "sonner";
import type { Product, ProductCategory } from "@/types/shopwise";
import { CATEGORIES } from "@/lib/categories";
import { generateId } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";

export function AddProductModal({
  open,
  onClose,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (product: Product) => void;
}) {
  const [urlInput, setUrlInput] = useState("");
  const [urlError, setUrlError] = useState<string | null>(null);
  const [fetching, setFetching] = useState(false);
  const [fetchMessage, setFetchMessage] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [category, setCategory] = useState<ProductCategory>("laptops");
  const [price, setPrice] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [seller, setSeller] = useState("");
  const [warranty, setWarranty] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [description, setDescription] = useState("");
  const [specsText, setSpecsText] = useState("RAM: 16GB\nStorage: 512GB SSD");
  const [sourceType, setSourceType] = useState<"user-url" | "user-manual">("user-manual");

  if (!open) return null;

  const handleFetchUrl = async () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    if (!/^https?:\/\//i.test(trimmed)) {
      setUrlError("Enter a full link starting with https://");
      return;
    }
    setUrlError(null);
    setFetching(true);
    setFetchMessage(null);
    try {
      const res = await fetch("/api/products/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: urlInput.trim() }),
      });
      const data = await res.json();
      setFetchMessage(data.message || data.error || "Check fields below.");
      if (data.fetched && data.suggested) {
        if (data.suggested.name) setName(data.suggested.name);
        if (data.suggested.description) setDescription(data.suggested.description);
        if (data.suggested.imageUrl) setImageUrl(data.suggested.imageUrl);
        if (data.suggested.price) setPrice(String(data.suggested.price));
        if (data.suggested.currency) setCurrency(data.suggested.currency);
        if (data.suggested.seller) setSeller(data.suggested.seller);
        setSourceType("user-url");
        toast.success("Read public metadata. Verify fields before saving.");
      } else {
        toast.info("Could not auto-read URL — enter details manually.");
      }
    } catch {
      setFetchMessage("Network error while checking URL. Please enter details manually.");
    } finally {
      setFetching(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Product name is required.");
      return;
    }

    const specs: Record<string, string> = {};
    specsText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .forEach((line) => {
        const idx = line.indexOf(":");
        if (idx > 0) {
          specs[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
        }
      });

    const parsedPrice = price.trim() ? Number(price.replace(/[^0-9.]/g, "")) : null;

    const product: Product = {
      id: generateId("custom"),
      name: name.trim(),
      brand: brand.trim() || "Unspecified Brand",
      category,
      imageUrl:
        imageUrl.trim() ||
        "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=900&auto=format&fit=crop&q=80",
      price: parsedPrice && Number.isFinite(parsedPrice) ? parsedPrice : null,
      currency,
      description:
        description.trim() || "User-provided product entry added for comparison and analysis.",
      specs,
      seller: seller.trim() || "User-specified seller",
      productUrl: urlInput.trim() || null,
      rating: null,
      reviewCount: null,
      availability: "unknown",
      warranty: warranty.trim() || null,
      source: sourceType === "user-url" ? `Imported URL (${seller || "External"})` : "Manual User Entry",
      sourceType,
      lastVerified: new Date().toISOString(),
      isDemo: false,
      reviews: [],
    };

    onSave(product);
    toast.success(`Added "${product.name}" to your workspace.`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs" onClick={onClose} />
      <div className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-surface p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
          <div>
            <h2 className="text-lg font-bold text-foreground">Add Real Product or URL</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Import basic OpenGraph metadata from an official product page or enter specs manually. User-provided entries are kept clearly separated from Demo Data.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 hover:bg-surface-muted"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 rounded-xl border border-border bg-surface-muted/60 p-4">
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <Link2 className="h-3.5 w-3.5 text-blue-600" />
            Optional: Official Product URL
          </label>
          <div className="flex gap-2">
            <Input
              value={urlInput}
              onChange={(e) => {
                setUrlInput(e.target.value);
                if (urlError) setUrlError(null);
              }}
              placeholder="https://example.com/product/..."
            />
            <Button type="button" variant="outline" onClick={handleFetchUrl} disabled={fetching}>
              {fetching ? <Loader2 className="h-4 w-4 animate-spin" /> : "Fetch info"}
            </Button>
          </div>
          {urlError && (
            <p className="mt-1.5 text-[12px] font-medium text-[#C53B29] dark:text-chilli">
              {urlError}
            </p>
          )}
          {fetchMessage && (
            <p className="mt-2 text-xs text-muted-foreground">{fetchMessage}</p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">Product Name *</label>
              <Input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. ThinkPad E14 Gen 5"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Brand</label>
              <Input
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="e.g. Lenovo"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
                className="flex h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="mb-1 block text-xs font-medium">Price</label>
                <Input
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="72990"
                  inputMode="decimal"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Currency</label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="flex h-10 w-full rounded-xl border border-border bg-surface px-2 text-sm"
                >
                  <option value="INR">INR</option>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Seller / Store</label>
              <Input
                value={seller}
                onChange={(e) => setSeller(e.target.value)}
                placeholder="e.g. Official Brand Store"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Warranty</label>
              <Input
                value={warranty}
                onChange={(e) => setWarranty(e.target.value)}
                placeholder="e.g. 1 Year Onsite"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Image URL (optional)</label>
            <Input
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://..."
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Short Description</label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What stands out about this product?"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">
              Specifications (one per line as Key: Value)
            </label>
            <Textarea
              value={specsText}
              onChange={(e) => setSpecsText(e.target.value)}
              className="font-mono text-xs"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">
              <PenLine className="h-4 w-4" />
              Save to Workspace
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
