import {
  Armchair,
  Briefcase,
  Cpu,
  Footprints,
  Gamepad2,
  Headphones,
  Home,
  Laptop,
  Shirt,
  Smartphone,
  Sparkles,
  Watch,
} from "lucide-react";

const ICON_MAP = {
  Laptop,
  Smartphone,
  Headphones,
  Watch,
  Cpu,
  Gamepad2,
  Home,
  Armchair,
  Shirt,
  Footprints,
  Sparkles,
  Briefcase,
};

export function CategoryIcon({
  name,
  className = "h-4 w-4",
}: {
  name: string;
  className?: string;
}) {
  const Icon = ICON_MAP[name as keyof typeof ICON_MAP] ?? Cpu;
  return <Icon className={className} />;
}
