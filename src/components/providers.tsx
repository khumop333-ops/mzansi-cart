"use client";

import React from "react";
import { ThemeProvider } from "next-themes";
import { ShopperProvider } from "@/context/shopper-context";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
      <ShopperProvider>{children}</ShopperProvider>
    </ThemeProvider>
  );
}
