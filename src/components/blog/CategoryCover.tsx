import { BookOpen, Package, Ruler, UtensilsCrossed, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

/** Posts have no photos, so each category gets a coloured cover tile. It reads as a label and keeps the grid lively. */
const COVERS: Record<string, { Icon: LucideIcon; tile: string }> = {
  "custom-boxes": { Icon: Ruler, tile: "bg-ink text-lime" },
  "ecommerce-packaging": { Icon: Package, tile: "bg-flute text-kraft-deep" },
  "food-packaging": { Icon: UtensilsCrossed, tile: "bg-lime text-ink" },
  "buying-guides": { Icon: BookOpen, tile: "bg-kraft text-ink" },
};

export function CategoryCover({ category, className }: { category: string; className?: string }) {
  const { Icon, tile } = COVERS[category] ?? COVERS["buying-guides"];
  return (
    <div aria-hidden className={cn("flex items-center justify-center overflow-hidden", tile, className)}>
      <Icon className="h-1/3 w-1/3 max-h-24 max-w-24 transition-transform duration-500 ease-out-strong group-hover/card:scale-110" strokeWidth={1.5} />
    </div>
  );
}
