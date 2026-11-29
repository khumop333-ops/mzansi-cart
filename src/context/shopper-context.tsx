"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { SaRegion } from "@/db/schema";
import {
  DEFAULT_AVAILABLE_STORES,
  DEFAULT_LOYALTY_CARDS,
} from "@/lib/constants";

export interface TrolleyClientItem {
  productId: string;
  quantity: number;
  selectedRetailerSlug: string | null;
}

interface PersistedShopperState {
  availableStores: string[];
  activeLoyaltyCards: string[];
  region: SaRegion;
  isAgeVerified: boolean;
  trolley: TrolleyClientItem[];
  checkedOffKeys: string[];
}

interface ShopperContextValue extends PersistedShopperState {
  hydrated: boolean;
  totalTrolleyUnits: number;
  isStoresModalOpen: boolean;
  setStoresModalOpen: (open: boolean) => void;
  isLoyaltyDrawerOpen: boolean;
  setLoyaltyDrawerOpen: (open: boolean) => void;
  toggleStore: (slug: string) => void;
  setAvailableStores: (slugs: string[]) => void;
  toggleLoyaltyCard: (cardName: string) => void;
  setRegion: (region: SaRegion) => void;
  confirmAge18Plus: () => void;
  getItemQuantity: (productId: string) => number;
  addToTrolley: (
    productId: string,
    preferredRetailerSlug?: string | null
  ) => void;
  incrementItem: (productId: string) => void;
  decrementItem: (productId: string) => void;
  removeFromTrolley: (productId: string) => void;
  setItemStoreChoice: (
    productId: string,
    retailerSlug: string | null
  ) => void;
  autoPickCheapestForAll: () => void;
  replaceTrolley: (
    items: TrolleyClientItem[],
    availableStoresOverride?: string[]
  ) => void;
  clearTrolley: () => void;
  toggleCheckOff: (key: string) => void;
  clearCheckedOff: () => void;
}

const STORAGE_KEY = "mzansi_cart_shopper_v1";

const ShopperContext = createContext<ShopperContextValue | null>(null);

export function ShopperProvider({ children }: { children: React.ReactNode }) {
  const [availableStores, setAvailableStoresState] = useState<string[]>(
    DEFAULT_AVAILABLE_STORES
  );
  const [activeLoyaltyCards, setActiveLoyaltyCards] = useState<string[]>(
    DEFAULT_LOYALTY_CARDS
  );
  const [region, setRegionState] = useState<SaRegion>("Gauteng");
  const [isAgeVerified, setIsAgeVerified] = useState<boolean>(false);
  const [trolley, setTrolley] = useState<TrolleyClientItem[]>([]);
  const [checkedOffKeys, setCheckedOffKeys] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState<boolean>(false);

  const [isStoresModalOpen, setStoresModalOpen] = useState<boolean>(false);
  const [isLoyaltyDrawerOpen, setLoyaltyDrawerOpen] = useState<boolean>(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedShopperState>;
        if (
          Array.isArray(parsed.availableStores) &&
          parsed.availableStores.length > 0
        ) {
          setAvailableStoresState(parsed.availableStores);
        }
        if (Array.isArray(parsed.activeLoyaltyCards)) {
          setActiveLoyaltyCards(parsed.activeLoyaltyCards);
        }
        if (typeof parsed.region === "string") {
          setRegionState(parsed.region as SaRegion);
        }
        if (typeof parsed.isAgeVerified === "boolean") {
          setIsAgeVerified(parsed.isAgeVerified);
        }
        if (Array.isArray(parsed.trolley)) {
          setTrolley(parsed.trolley);
        }
        if (Array.isArray(parsed.checkedOffKeys)) {
          setCheckedOffKeys(parsed.checkedOffKeys);
        }
      }

      // Register lightweight PWA service worker
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.register("/sw.js").catch(() => undefined);
      }
    } catch {
      // Ignore malformed localStorage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const payload: PersistedShopperState = {
        availableStores,
        activeLoyaltyCards,
        region,
        isAgeVerified,
        trolley,
        checkedOffKeys,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    hydrated,
    availableStores,
    activeLoyaltyCards,
    region,
    isAgeVerified,
    trolley,
    checkedOffKeys,
  ]);

  const setAvailableStores = useCallback((slugs: string[]) => {
    const clean = Array.from(new Set(slugs.filter(Boolean)));
    if (clean.length === 0) return;
    setAvailableStoresState(clean);
    // Clear any manual item store choices that are no longer in availableStores
    const allowed = new Set(clean);
    setTrolley((prev) =>
      prev.map((item) =>
        item.selectedRetailerSlug && !allowed.has(item.selectedRetailerSlug)
          ? { ...item, selectedRetailerSlug: null }
          : item
      )
    );
  }, []);

  const toggleStore = useCallback((slug: string) => {
    setAvailableStoresState((prev) => {
      const exists = prev.includes(slug);
      if (exists && prev.length <= 1) {
        // Always keep at least one store enabled
        return prev;
      }
      const next = exists ? prev.filter((s) => s !== slug) : [...prev, slug];
      const allowed = new Set(next);
      setTrolley((tPrev) =>
        tPrev.map((item) =>
          item.selectedRetailerSlug && !allowed.has(item.selectedRetailerSlug)
            ? { ...item, selectedRetailerSlug: null }
            : item
        )
      );
      return next;
    });
  }, []);

  const toggleLoyaltyCard = useCallback((cardName: string) => {
    setActiveLoyaltyCards((prev) =>
      prev.includes(cardName)
        ? prev.filter((c) => c !== cardName)
        : [...prev, cardName]
    );
  }, []);

  const setRegion = useCallback((nextRegion: SaRegion) => {
    setRegionState(nextRegion);
  }, []);

  const confirmAge18Plus = useCallback(() => {
    setIsAgeVerified(true);
  }, []);

  const getItemQuantity = useCallback(
    (productId: string) =>
      trolley.find((i) => i.productId === productId)?.quantity ?? 0,
    [trolley]
  );

  const addToTrolley = useCallback(
    (productId: string, preferredRetailerSlug: string | null = null) => {
      setTrolley((prev) => {
        const idx = prev.findIndex((i) => i.productId === productId);
        if (idx >= 0) {
          const updated = [...prev];
          const existing = updated[idx]!;
          updated[idx] = {
            ...existing,
            quantity: Math.min(99, existing.quantity + 1),
            selectedRetailerSlug:
              preferredRetailerSlug !== null
                ? preferredRetailerSlug
                : existing.selectedRetailerSlug,
          };
          return updated;
        }
        return [
          ...prev,
          {
            productId,
            quantity: 1,
            selectedRetailerSlug: preferredRetailerSlug,
          },
        ];
      });
    },
    []
  );

  const incrementItem = useCallback((productId: string) => {
    setTrolley((prev) =>
      prev.map((item) =>
        item.productId === productId
          ? { ...item, quantity: Math.min(99, item.quantity + 1) }
          : item
      )
    );
  }, []);

  const decrementItem = useCallback((productId: string) => {
    setTrolley((prev) =>
      prev
        .map((item) =>
          item.productId === productId
            ? { ...item, quantity: item.quantity - 1 }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeFromTrolley = useCallback((productId: string) => {
    setTrolley((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const setItemStoreChoice = useCallback(
    (productId: string, retailerSlug: string | null) => {
      setTrolley((prev) =>
        prev.map((item) =>
          item.productId === productId
            ? { ...item, selectedRetailerSlug: retailerSlug }
            : item
        )
      );
    },
    []
  );

  const autoPickCheapestForAll = useCallback(() => {
    setTrolley((prev) =>
      prev.map((item) => ({ ...item, selectedRetailerSlug: null }))
    );
  }, []);

  const replaceTrolley = useCallback(
    (items: TrolleyClientItem[], availableStoresOverride?: string[]) => {
      setTrolley(items);
      if (availableStoresOverride && availableStoresOverride.length > 0) {
        setAvailableStoresState(availableStoresOverride);
      }
    },
    []
  );

  const clearTrolley = useCallback(() => {
    setTrolley([]);
    setCheckedOffKeys([]);
  }, []);

  const toggleCheckOff = useCallback((key: string) => {
    setCheckedOffKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  }, []);

  const clearCheckedOff = useCallback(() => {
    setCheckedOffKeys([]);
  }, []);

  const totalTrolleyUnits = useMemo(
    () => trolley.reduce((sum, item) => sum + item.quantity, 0),
    [trolley]
  );

  const value = useMemo<ShopperContextValue>(
    () => ({
      availableStores,
      activeLoyaltyCards,
      region,
      isAgeVerified,
      trolley,
      checkedOffKeys,
      hydrated,
      totalTrolleyUnits,
      isStoresModalOpen,
      setStoresModalOpen,
      isLoyaltyDrawerOpen,
      setLoyaltyDrawerOpen,
      toggleStore,
      setAvailableStores,
      toggleLoyaltyCard,
      setRegion,
      confirmAge18Plus,
      getItemQuantity,
      addToTrolley,
      incrementItem,
      decrementItem,
      removeFromTrolley,
      setItemStoreChoice,
      autoPickCheapestForAll,
      replaceTrolley,
      clearTrolley,
      toggleCheckOff,
      clearCheckedOff,
    }),
    [
      availableStores,
      activeLoyaltyCards,
      region,
      isAgeVerified,
      trolley,
      checkedOffKeys,
      hydrated,
      totalTrolleyUnits,
      isStoresModalOpen,
      isLoyaltyDrawerOpen,
      toggleStore,
      setAvailableStores,
      toggleLoyaltyCard,
      setRegion,
      confirmAge18Plus,
      getItemQuantity,
      addToTrolley,
      incrementItem,
      decrementItem,
      removeFromTrolley,
      setItemStoreChoice,
      autoPickCheapestForAll,
      replaceTrolley,
      clearTrolley,
      toggleCheckOff,
      clearCheckedOff,
    ]
  );

  return (
    <ShopperContext.Provider value={value}>{children}</ShopperContext.Provider>
  );
}

export function useShopper(): ShopperContextValue {
  const ctx = useContext(ShopperContext);
  if (!ctx) {
    throw new Error("useShopper must be used inside <ShopperProvider />");
  }
  return ctx;
}
