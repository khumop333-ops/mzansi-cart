import React from "react";
import {
  Candy,
  Croissant,
  Droplets,
  Drumstick,
  Flame,
  Layers,
  Milk,
  Percent,
  SprayCan,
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
  const stroke = 1.5;
  switch (iconKey) {
    case "percent":
      return <Percent className={className} strokeWidth={stroke} />;
    case "candy":
      return <Candy className={className} strokeWidth={stroke} />;
    case "sparkles":
      return <SprayCan className={className} strokeWidth={stroke} />;
    case "droplets":
      return <Droplets className={className} strokeWidth={stroke} />;
    case "drumstick":
      return <Drumstick className={className} strokeWidth={stroke} />;
    case "croissant":
      return <Croissant className={className} strokeWidth={stroke} />;
    case "wheat":
      return <Wheat className={className} strokeWidth={stroke} />;
    case "flame":
    case "flame-oil":
      return <Flame className={className} strokeWidth={stroke} />;
    case "utensils":
      return <Utensils className={className} strokeWidth={stroke} />;
    case "milk":
      return <Milk className={className} strokeWidth={stroke} />;
    case "wine":
      return <Wine className={className} strokeWidth={stroke} />;
    case "layers":
      return <Layers className={className} strokeWidth={stroke} />;
    default:
      return <Percent className={className} strokeWidth={stroke} />;
  }
}
