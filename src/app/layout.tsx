import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { Providers } from "@/components/providers";
import { TopUtilityBar } from "@/components/top-utility-bar";
import { AvailableStoresModal } from "@/components/available-stores-modal";
import { LoyaltyCardsDrawer } from "@/components/loyalty-cards-drawer";
import { LoyaltyCardScannerModal } from "@/components/loyalty-card-scanner-modal";
import { TillBarcodeDisplayModal } from "@/components/till-barcode-display-modal";
import { BottomNav } from "@/components/bottom-nav";

export const metadata: Metadata = {
  title: "MzansiCart — SA Grocery & Specials Comparison",
  description:
    "Compare weekly specials across South African supermarkets, choose stores per item, and generate store-by-store checklists.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#fafafa",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en-ZA"
      className={`${GeistSans.variable} ${GeistMono.variable}`}
      suppressHydrationWarning
    >
      <body className={`${GeistSans.className} min-h-screen flex flex-col`}>
        <Providers>
          <TopUtilityBar />
          <AvailableStoresModal />
          <LoyaltyCardsDrawer />
          <LoyaltyCardScannerModal />
          <TillBarcodeDisplayModal />
          <main className="flex-1">{children}</main>
          <BottomNav />
        </Providers>
      </body>
    </html>
  );
}
