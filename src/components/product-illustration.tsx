import React from "react";
import { AisleIcon } from "@/components/aisle-icon";
import { cn } from "@/lib/format";

const AISLE_ICON_KEYS: Record<string, string> = {
  "sweets-snacks": "candy",
  cleaning: "sparkles",
  toiletries: "droplets",
  "poultry-meat": "drumstick",
  bakery: "croissant",
  "pantry-staples": "wheat",
  "cooking-oils": "flame",
  "spices-condiments": "utensils",
  "dairy-eggs": "milk",
  "liquor-beverages": "wine",
  "combo-deals": "layers",
};

export function ProductIllustration({
  imageUrl,
  aisleSlug,
  brand,
  className,
  size = "md",
}: {
  imageUrl: string;
  aisleSlug: string;
  brand: string;
  packSize?: string;
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const isDirectImage =
    imageUrl.startsWith("http://") ||
    imageUrl.startsWith("https://") ||
    imageUrl.startsWith("data:image/");

  const sizeClass =
    size === "sm"
      ? "w-10 h-10"
      : size === "lg"
      ? "w-20 h-20"
      : "w-11 h-11";

  if (isDirectImage) {
    return (
      <div
        className={cn(
          "relative overflow-hidden rounded-lg bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-800 flex items-center justify-center shrink-0",
          sizeClass,
          className
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt={brand}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  const iconKey = AISLE_ICON_KEYS[aisleSlug] ?? "percent";

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-lg bg-zinc-100/80 dark:bg-zinc-800/60 border border-zinc-200/70 dark:border-zinc-800 flex items-center justify-center shrink-0 select-none text-zinc-500 dark:text-zinc-400",
        sizeClass,
        className
      )}
    >
      <AisleIcon
        iconKey={iconKey}
        className={size === "lg" ? "w-7 h-7" : "w-4 h-4"}
      />
    </div>
  );
}
