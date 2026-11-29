import React from "react";
import { AisleIcon } from "@/components/aisle-icon";
import { cn } from "@/lib/format";

const AISLE_VISUAL_STYLES: Record<
  string,
  { bg: string; iconColor: string; iconKey: string }
> = {
  "sweets-snacks": {
    bg: "from-fuchsia-500/15 via-pink-500/10 to-amber-500/15 dark:from-fuchsia-500/25 dark:to-amber-500/20",
    iconColor: "text-pink-600 dark:text-pink-400",
    iconKey: "candy",
  },
  cleaning: {
    bg: "from-sky-500/15 via-cyan-500/10 to-blue-500/15 dark:from-sky-500/25 dark:to-blue-500/20",
    iconColor: "text-sky-600 dark:text-sky-400",
    iconKey: "sparkles",
  },
  toiletries: {
    bg: "from-teal-500/15 via-emerald-500/10 to-cyan-500/15 dark:from-teal-500/25 dark:to-cyan-500/20",
    iconColor: "text-teal-600 dark:text-teal-400",
    iconKey: "droplets",
  },
  "poultry-meat": {
    bg: "from-rose-500/15 via-red-500/10 to-orange-500/15 dark:from-rose-500/25 dark:to-orange-500/20",
    iconColor: "text-red-600 dark:text-red-400",
    iconKey: "drumstick",
  },
  bakery: {
    bg: "from-amber-500/20 via-orange-500/10 to-yellow-500/15 dark:from-amber-500/25 dark:to-yellow-500/20",
    iconColor: "text-amber-700 dark:text-amber-400",
    iconKey: "croissant",
  },
  "pantry-staples": {
    bg: "from-yellow-500/15 via-amber-500/10 to-emerald-500/15 dark:from-yellow-500/25 dark:to-emerald-500/20",
    iconColor: "text-amber-600 dark:text-amber-400",
    iconKey: "wheat",
  },
  "cooking-oils": {
    bg: "from-yellow-400/25 via-amber-400/15 to-orange-400/15 dark:from-yellow-500/25 dark:to-orange-500/20",
    iconColor: "text-yellow-600 dark:text-yellow-400",
    iconKey: "flame",
  },
  "spices-condiments": {
    bg: "from-orange-500/20 via-red-500/10 to-amber-500/15 dark:from-orange-500/25 dark:to-red-500/20",
    iconColor: "text-orange-600 dark:text-orange-400",
    iconKey: "utensils",
  },
  "dairy-eggs": {
    bg: "from-blue-500/15 via-indigo-500/10 to-sky-500/15 dark:from-blue-500/25 dark:to-sky-500/20",
    iconColor: "text-blue-600 dark:text-blue-400",
    iconKey: "milk",
  },
  "liquor-beverages": {
    bg: "from-purple-500/15 via-indigo-500/10 to-emerald-500/15 dark:from-purple-500/25 dark:to-emerald-500/20",
    iconColor: "text-purple-600 dark:text-purple-400",
    iconKey: "wine",
  },
  "combo-deals": {
    bg: "from-emerald-500/20 via-teal-500/15 to-amber-500/15 dark:from-emerald-500/25 dark:to-amber-500/20",
    iconColor: "text-emerald-600 dark:text-emerald-400",
    iconKey: "layers",
  },
};

export function ProductIllustration({
  imageUrl,
  aisleSlug,
  brand,
  packSize,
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

  if (isDirectImage) {
    return (
      <div
        className={cn(
          "relative overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center",
          size === "sm" && "w-14 h-14",
          size === "md" && "w-16 h-16",
          size === "lg" && "w-28 h-28",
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

  const style = AISLE_VISUAL_STYLES[aisleSlug] ?? {
    bg: "from-emerald-500/15 to-slate-500/15",
    iconColor: "text-emerald-600 dark:text-emerald-400",
    iconKey: "percent",
  };

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl bg-gradient-to-br border border-slate-200/70 dark:border-slate-700/60 flex flex-col items-center justify-center shrink-0 select-none",
        style.bg,
        size === "sm" && "w-12 h-12",
        size === "md" && "w-16 h-16",
        size === "lg" && "w-28 h-28",
        className
      )}
    >
      <AisleIcon
        iconKey={style.iconKey}
        className={cn(
          style.iconColor,
          size === "sm" && "w-5 h-5",
          size === "md" && "w-7 h-7",
          size === "lg" && "w-11 h-11"
        )}
      />
      {size !== "sm" && packSize && (
        <span className="mt-1 px-1.5 py-0.5 rounded bg-white/85 dark:bg-slate-900/80 text-[10px] font-bold text-slate-700 dark:text-slate-200 leading-none truncate max-w-[90%]">
          {packSize}
        </span>
      )}
    </div>
  );
}
