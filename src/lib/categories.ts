import type { ProductCategory } from "@/types/shopwise";

export interface CategoryFilterDef {
  key: string;
  label: string;
  specKeys: string[];
  type: "select" | "chips";
}

export interface CategoryMeta {
  id: ProductCategory;
  name: string;
  shortName: string;
  description: string;
  iconName: string;
  accent: string;
  filters: CategoryFilterDef[];
  examplePrompt: string;
}

export const CATEGORIES: CategoryMeta[] = [
  {
    id: "laptops",
    name: "Laptops",
    shortName: "Laptops",
    description: "Work, AI development, coding, creative suites, and ultrabooks.",
    iconName: "Laptop",
    accent: "from-blue-600/15 to-violet-600/15",
    examplePrompt:
      "I need a laptop for AI development and Python programming. My budget is ₹75,000. I want at least 16GB RAM, 512GB SSD and good battery life.",
    filters: [
      { key: "processor", label: "Processor", specKeys: ["Processor", "CPU"], type: "select" },
      { key: "ram", label: "RAM", specKeys: ["RAM", "Memory"], type: "chips" },
      { key: "storage", label: "Storage", specKeys: ["Storage", "SSD"], type: "chips" },
      { key: "gpu", label: "GPU", specKeys: ["GPU", "Graphics"], type: "select" },
      { key: "display", label: "Display", specKeys: ["Display", "Screen"], type: "select" },
      { key: "battery", label: "Battery", specKeys: ["Battery"], type: "select" },
    ],
  },
  {
    id: "smartphones",
    name: "Smartphones",
    shortName: "Phones",
    description: "Flagship cameras, battery endurance, and balanced everyday phones.",
    iconName: "Smartphone",
    accent: "from-violet-600/15 to-indigo-600/15",
    examplePrompt:
      "I want a smartphone under ₹25,000 with a strong camera, 5G, and clean software experience.",
    filters: [
      { key: "processor", label: "Processor", specKeys: ["Processor", "Chipset"], type: "select" },
      { key: "ram", label: "RAM", specKeys: ["RAM"], type: "chips" },
      { key: "storage", label: "Storage", specKeys: ["Storage"], type: "chips" },
      { key: "camera", label: "Camera", specKeys: ["Camera"], type: "select" },
      { key: "battery", label: "Battery", specKeys: ["Battery"], type: "select" },
      { key: "display", label: "Display", specKeys: ["Display"], type: "select" },
    ],
  },
  {
    id: "headphones",
    name: "Headphones",
    shortName: "Audio",
    description: "ANC over-ear, studio monitors, and everyday wireless earbuds.",
    iconName: "Headphones",
    accent: "from-sky-600/15 to-blue-600/15",
    examplePrompt:
      "Looking for comfortable over-ear headphones with active noise cancellation and 30+ hours battery under ₹15,000.",
    filters: [
      { key: "type", label: "Form Factor", specKeys: ["Type"], type: "chips" },
      { key: "anc", label: "Noise Cancellation", specKeys: ["Noise Cancellation", "ANC"], type: "chips" },
      { key: "battery", label: "Battery", specKeys: ["Battery"], type: "select" },
      { key: "connectivity", label: "Connectivity", specKeys: ["Connectivity"], type: "select" },
      { key: "microphone", label: "Microphone", specKeys: ["Microphone"], type: "select" },
    ],
  },
  {
    id: "smartwatches",
    name: "Smartwatches",
    shortName: "Watches",
    description: "Fitness tracking, AMOLED displays, GPS, and health sensors.",
    iconName: "Watch",
    accent: "from-indigo-600/15 to-violet-600/15",
    examplePrompt:
      "I need a fitness smartwatch with accurate GPS, heart rate tracking, and multi-day battery under ₹12,000.",
    filters: [
      { key: "display", label: "Display", specKeys: ["Display"], type: "select" },
      { key: "battery", label: "Battery", specKeys: ["Battery"], type: "select" },
      { key: "gps", label: "GPS", specKeys: ["GPS"], type: "chips" },
      { key: "compatibility", label: "Compatibility", specKeys: ["Compatibility"], type: "chips" },
    ],
  },
  {
    id: "electronics",
    name: "Electronics",
    shortName: "Electronics",
    description: "Monitors, tablets, cameras, docks, and everyday desk tech.",
    iconName: "Cpu",
    accent: "from-blue-600/15 to-cyan-600/15",
    examplePrompt:
      "Recommend a 27-inch 4K monitor with USB-C power delivery for coding and design under ₹35,000.",
    filters: [
      { key: "type", label: "Type", specKeys: ["Type"], type: "select" },
      { key: "connectivity", label: "Connectivity", specKeys: ["Connectivity", "Ports"], type: "select" },
      { key: "resolution", label: "Resolution", specKeys: ["Resolution", "Display"], type: "select" },
    ],
  },
  {
    id: "gaming",
    name: "Gaming",
    shortName: "Gaming",
    description: "Consoles, mechanical keyboards, mice, and high-refresh gear.",
    iconName: "Gamepad2",
    accent: "from-violet-600/15 to-fuchsia-600/15",
    examplePrompt:
      "Find a wireless mechanical keyboard with hot-swappable switches and low latency under ₹8,000.",
    filters: [
      { key: "platform", label: "Platform", specKeys: ["Platform", "Compatibility"], type: "chips" },
      { key: "connectivity", label: "Connectivity", specKeys: ["Connectivity"], type: "chips" },
      { key: "switch", label: "Switches / Sensor", specKeys: ["Switches", "Sensor", "Refresh Rate"], type: "select" },
    ],
  },
  {
    id: "home-appliances",
    name: "Home Appliances",
    shortName: "Home",
    description: "Air purifiers, coffee makers, vacuums, and smart kitchen gear.",
    iconName: "Home",
    accent: "from-emerald-600/12 to-teal-600/12",
    examplePrompt:
      "I need a quiet HEPA air purifier for a medium bedroom around 300 sq ft under ₹12,000.",
    filters: [
      { key: "coverage", label: "Coverage / Capacity", specKeys: ["Coverage", "Capacity"], type: "select" },
      { key: "noise", label: "Noise Level", specKeys: ["Noise Level"], type: "select" },
      { key: "power", label: "Power", specKeys: ["Power"], type: "select" },
    ],
  },
  {
    id: "furniture",
    name: "Furniture",
    shortName: "Furniture",
    description: "Ergonomic chairs, standing desks, lamps, and workspace comfort.",
    iconName: "Armchair",
    accent: "from-amber-600/12 to-orange-600/12",
    examplePrompt:
      "Looking for an ergonomic mesh office chair with adjustable lumbar support under ₹18,000.",
    filters: [
      { key: "material", label: "Material", specKeys: ["Material"], type: "chips" },
      { key: "ergonomics", label: "Adjustability", specKeys: ["Adjustability", "Lumbar"], type: "select" },
      { key: "capacity", label: "Max Load", specKeys: ["Max Load"], type: "select" },
    ],
  },
  {
    id: "fashion",
    name: "Fashion",
    shortName: "Fashion",
    description: "Everyday essentials, minimalist outerwear, and travel-ready apparel.",
    iconName: "Shirt",
    accent: "from-rose-600/12 to-pink-600/12",
    examplePrompt:
      "Find a breathable merino or cotton travel jacket that works in mild rain under ₹6,000.",
    filters: [
      { key: "material", label: "Material", specKeys: ["Material"], type: "chips" },
      { key: "fit", label: "Fit", specKeys: ["Fit"], type: "chips" },
      { key: "season", label: "Season", specKeys: ["Season"], type: "select" },
    ],
  },
  {
    id: "footwear",
    name: "Footwear",
    shortName: "Footwear",
    description: "Running shoes, everyday trainers, walking comfort, and durability.",
    iconName: "Footprints",
    accent: "from-blue-600/12 to-indigo-600/12",
    examplePrompt:
      "Need cushioned daily running shoes for 5km road runs with breathable mesh under ₹8,000.",
    filters: [
      { key: "type", label: "Activity", specKeys: ["Type", "Activity"], type: "chips" },
      { key: "cushioning", label: "Cushioning", specKeys: ["Cushioning"], type: "chips" },
      { key: "upper", label: "Upper", specKeys: ["Upper", "Material"], type: "select" },
    ],
  },
  {
    id: "beauty",
    name: "Beauty",
    shortName: "Beauty",
    description: "Gentle skincare, SPF essentials, and ingredient-transparent picks.",
    iconName: "Sparkles",
    accent: "from-fuchsia-600/12 to-violet-600/12",
    examplePrompt:
      "Suggest a fragrance-free broad-spectrum SPF 50 sunscreen suitable for oily skin under ₹1,000.",
    filters: [
      { key: "skinType", label: "Skin Type", specKeys: ["Skin Type"], type: "chips" },
      { key: "finish", label: "Finish", specKeys: ["Finish"], type: "chips" },
      { key: "spf", label: "Active / SPF", specKeys: ["SPF", "Key Ingredients"], type: "select" },
    ],
  },
  {
    id: "accessories",
    name: "Accessories",
    shortName: "Accessories",
    description: "Backpacks, GaN chargers, power banks, sleeves, and cables.",
    iconName: "Briefcase",
    accent: "from-slate-600/15 to-blue-600/15",
    examplePrompt:
      "Need a compact 65W or 100W GaN charger with multiple USB-C ports for laptop and phone under ₹4,000.",
    filters: [
      { key: "type", label: "Type", specKeys: ["Type"], type: "chips" },
      { key: "capacity", label: "Capacity / Power", specKeys: ["Power", "Capacity"], type: "select" },
      { key: "material", label: "Material / Ports", specKeys: ["Material", "Ports"], type: "select" },
    ],
  },
];

export function getCategoryMeta(id: string | null | undefined): CategoryMeta | undefined {
  return CATEGORIES.find((c) => c.id === id);
}

export function getCategoryLabel(id: string | null | undefined): string {
  return getCategoryMeta(id)?.name ?? "All Categories";
}
