import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MzansiCart — SA Grocery & Liquor Specials",
    short_name: "MzansiCart",
    description:
      "Compare weekly grocery & liquor specials across Shoprite, Checkers, Pick n Pay, Boxer, Woolworths & SPAR and generate store-by-store shopping checklists.",
    start_url: "/",
    display: "standalone",
    background_color: "#0f172a",
    theme_color: "#059669",
    orientation: "portrait",
    icons: [
      {
        src: "/logo.jpg",
        sizes: "1024x1024",
        type: "image/jpeg",
        purpose: "any",
      },
    ],
  };
}
