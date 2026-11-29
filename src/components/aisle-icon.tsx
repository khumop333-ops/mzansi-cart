import React from "react";
import {
  BadgePercent,
  Candy,
  Croissant,
  Droplets,
  Drumstick,
  Flame,
  Layers,
  Milk,
  Sparkles,
  Utensils,
  Wheat,
  Wine,
} from "lucide-react";

export function AisleIcon({
  iconKey,
  className = "w-4 h-4",
}: {
  iconKey: string;
  className?: string;
}) {
  switch (iconKey) {
    case "percent":
      return <BadgePercent className={className} />;
    case "candy":
      return <Candy className={className} />;
    case "sparkles":
      return <Sparkles className={className} />;
    case "droplets":
      return <Droplets className={className} />;
    case "drumstick":
      return <Drumstick className={className} />;
    case "croissant":
      return <Croissant className={className} />;
    case "wheat":
      return <Wheat className={className} />;
    case "flame":
    case "flame-oil":
      return <Flame className={className} />;
    case "utensils":
      return <Utensils className={className} />;
    case "milk":
      return <Milk className={className} />;
    case "wine":
      return <Wine className={className} />;
    case "layers":
      return <Layers className={className} />;
    default:
      return <BadgePercent className={className} />;
  }
}
