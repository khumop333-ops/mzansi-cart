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
import {
  mergeWalletCardsIntoActiveLoyaltyPrograms,
  pricingNameToProgramSlug,
  programSlugToPricingName,
  sanitizeCardNumber,
  type LoyaltyProgramSlug,
  type SupportedBarcodeFormat,
  type WalletLoyaltyCard,
} from "@/lib/loyalty-scanner";

export interface TrolleyClientItem {
  productId: string;
  quantity: number;
  selectedRetailerSlug: string | null;
}

export interface AddWalletCardInput {
  programSlug: LoyaltyProgramSlug;
  cardLabel: string;
  retailerName?: string | null;
  cardNumber: string;
  barcodeFormat: SupportedBarcodeFormat;
  cardPhotoDataUrl?: string | null;
  isActiveForPricing?: boolean;
}

interface PersistedShopperState {
  availableStores: string[];
  activeLoyaltyCards: string[];
  walletCards: WalletLoyaltyCard[];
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
  isScannerModalOpen: boolean;
  scannerInitialProgramSlug: LoyaltyProgramSlug | null;
  openScannerModal: (initialSlug?: LoyaltyProgramSlug | null) => void;
  closeScannerModal: () => void;
  activeTillCard: WalletLoyaltyCard | null;
  openTillCard: (card: WalletLoyaltyCard) => void;
  closeTillCard: () => void;
  addWalletCard: (input: AddWalletCardInput) => Promise<WalletLoyaltyCard>;
  toggleWalletCardPricing: (cardId: string) => Promise<void>;
  deleteWalletCard: (cardId: string) => Promise<void>;
  findWalletCardForProgram: (
    pricingProgramNameOrSlug: string
  ) => WalletLoyaltyCard | null;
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
const DEVICE_ID_KEY = "mzansi_cart_device_id";

function getOrCreateDeviceId(): string {
  if (typeof window === "undefined") return "";
  try {
    const existing = window.localStorage.getItem(DEVICE_ID_KEY);
    if (existing && existing.length >= 8) return existing;
    const generated =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? `dev_${crypto.randomUUID()}`
        : `dev_${Math.random().toString(36).slice(2)}_${Date.now()}`;
    window.localStorage.setItem(DEVICE_ID_KEY, generated);
    return generated;
  } catch {
    return "";
  }
}

const ShopperContext = createContext<ShopperContextValue | null>(null);

export function ShopperProvider({ children }: { children: React.ReactNode }) {
  const [availableStores, setAvailableStoresState] = useState<string[]>(
    DEFAULT_AVAILABLE_STORES
  );
  const [activeLoyaltyCards, setActiveLoyaltyCards] = useState<string[]>(
    DEFAULT_LOYALTY_CARDS
  );
  const [walletCards, setWalletCards] = useState<WalletLoyaltyCard[]>([]);
  const [region, setRegionState] = useState<SaRegion>("Gauteng");
  const [isAgeVerified, setIsAgeVerified] = useState<boolean>(false);
  const [trolley, setTrolley] = useState<TrolleyClientItem[]>([]);
  const [checkedOffKeys, setCheckedOffKeys] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState<boolean>(false);

  const [isStoresModalOpen, setStoresModalOpen] = useState<boolean>(false);
  const [isLoyaltyDrawerOpen, setLoyaltyDrawerOpen] = useState<boolean>(false);
  const [isScannerModalOpen, setScannerModalOpen] = useState<boolean>(false);
  const [scannerInitialProgramSlug, setScannerInitialProgramSlug] =
    useState<LoyaltyProgramSlug | null>(null);
  const [activeTillCard, setActiveTillCard] =
    useState<WalletLoyaltyCard | null>(null);

  useEffect(() => {
    let localCards: WalletLoyaltyCard[] = [];
    let localManualPrograms: string[] = DEFAULT_LOYALTY_CARDS;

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
          localManualPrograms = parsed.activeLoyaltyCards;
          setActiveLoyaltyCards(parsed.activeLoyaltyCards);
        }
        if (Array.isArray(parsed.walletCards)) {
          localCards = parsed.walletCards;
          setWalletCards(parsed.walletCards);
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

      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.register("/sw.js").catch(() => undefined);
      }
    } catch {
      // Ignore malformed localStorage
    } finally {
      setHydrated(true);
    }

    // Sync saved cards from PostgreSQL backend (signed-in user or guest device)
    const deviceId = getOrCreateDeviceId();
    if (deviceId) {
      fetch("/api/loyalty-cards", {
        headers: { "x-device-id": deviceId },
      })
        .then((res) => (res.ok ? res.json() : Promise.reject(res.statusText)))
        .then((data: { cards?: WalletLoyaltyCard[] }) => {
          if (Array.isArray(data.cards) && data.cards.length > 0) {
            // Merge server cards with any local-only cards
            const serverIds = new Set(data.cards.map((c) => c.id));
            const unsyncedLocal = localCards.filter(
              (c) => c.id.startsWith("local_") && !serverIds.has(c.id)
            );
            const merged = [...data.cards, ...unsyncedLocal];
            setWalletCards(merged);
            setActiveLoyaltyCards(
              mergeWalletCardsIntoActiveLoyaltyPrograms(
                merged,
                localManualPrograms
              )
            );
          }
        })
        .catch(() => {
          // Offline / localStorage fallback remains seamlessly active
        });
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const payload: PersistedShopperState = {
        availableStores,
        activeLoyaltyCards,
        walletCards,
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
    walletCards,
    region,
    isAgeVerified,
    trolley,
    checkedOffKeys,
  ]);

  const openScannerModal = useCallback(
    (initialSlug: LoyaltyProgramSlug | null = null) => {
      setScannerInitialProgramSlug(initialSlug);
      setScannerModalOpen(true);
    },
    []
  );

  const closeScannerModal = useCallback(() => {
    setScannerModalOpen(false);
    setScannerInitialProgramSlug(null);
  }, []);

  const openTillCard = useCallback((card: WalletLoyaltyCard) => {
    setActiveTillCard(card);
  }, []);

  const closeTillCard = useCallback(() => {
    setActiveTillCard(null);
  }, []);

  const addWalletCard = useCallback(
    async (input: AddWalletCardInput): Promise<WalletLoyaltyCard> => {
      const cleanNumber = sanitizeCardNumber(input.cardNumber);
      const activeForPricing = input.isActiveForPricing ?? true;
      const tempId = `local_${Date.now()}_${Math.random()
        .toString(36)
        .slice(2, 7)}`;

      const optimisticCard: WalletLoyaltyCard = {
        id: tempId,
        programSlug: input.programSlug,
        cardLabel: input.cardLabel.trim(),
        retailerName: input.retailerName?.trim() || null,
        cardNumber: cleanNumber,
        barcodeFormat: input.barcodeFormat,
        cardPhotoDataUrl: input.cardPhotoDataUrl ?? null,
        isActiveForPricing: activeForPricing,
        createdAt: new Date().toISOString(),
      };

      setWalletCards((prev) => {
        const nextCards = [optimisticCard, ...prev];
        setActiveLoyaltyCards((currActive) =>
          mergeWalletCardsIntoActiveLoyaltyPrograms(nextCards, currActive)
        );
        return nextCards;
      });

      // Persist asynchronously to PostgreSQL via /api/loyalty-cards
      const deviceId = getOrCreateDeviceId();
      try {
        const res = await fetch("/api/loyalty-cards", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(deviceId ? { "x-device-id": deviceId } : {}),
          },
          body: JSON.stringify({
            programSlug: optimisticCard.programSlug,
            cardLabel: optimisticCard.cardLabel,
            retailerName: optimisticCard.retailerName,
            cardNumber: optimisticCard.cardNumber,
            barcodeFormat: optimisticCard.barcodeFormat,
            cardPhotoDataUrl: optimisticCard.cardPhotoDataUrl,
            isActiveForPricing: optimisticCard.isActiveForPricing,
          }),
        });

        if (res.ok) {
          const data = (await res.json()) as { card: WalletLoyaltyCard };
          setWalletCards((prev) =>
            prev.map((c) => (c.id === tempId ? data.card : c))
          );
          return data.card;
        }
      } catch {
        // Keep localStorage copy when offline
      }

      return optimisticCard;
    },
    []
  );

  const toggleWalletCardPricing = useCallback(async (cardId: string) => {
    let nextFlag = true;
    setWalletCards((prev) => {
      const updated = prev.map((card) => {
        if (card.id !== cardId) return card;
        nextFlag = !card.isActiveForPricing;
        return { ...card, isActiveForPricing: nextFlag };
      });
      setActiveLoyaltyCards((currActive) =>
        mergeWalletCardsIntoActiveLoyaltyPrograms(updated, currActive)
      );
      return updated;
    });

    if (!cardId.startsWith("local_")) {
      const deviceId = getOrCreateDeviceId();
      try {
        await fetch(`/api/loyalty-cards/${cardId}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            ...(deviceId ? { "x-device-id": deviceId } : {}),
          },
          body: JSON.stringify({ isActiveForPricing: nextFlag }),
        });
      } catch {
        // Keep optimistic localStorage update
      }
    }
  }, []);

  const deleteWalletCard = useCallback(async (cardId: string) => {
    setWalletCards((prev) => prev.filter((c) => c.id !== cardId));
    setActiveTillCard((curr) => (curr?.id === cardId ? null : curr));

    if (!cardId.startsWith("local_")) {
      const deviceId = getOrCreateDeviceId();
      try {
        await fetch(`/api/loyalty-cards/${cardId}`, {
          method: "DELETE",
          headers: deviceId ? { "x-device-id": deviceId } : {},
        });
      } catch {
        // Ignore transient network errors
      }
    }
  }, []);

  const findWalletCardForProgram = useCallback(
    (pricingProgramNameOrSlug: string): WalletLoyaltyCard | null => {
      const targetSlug =
        pricingNameToProgramSlug(pricingProgramNameOrSlug) ??
        pricingProgramNameOrSlug.trim().toLowerCase();
      return (
        walletCards.find(
          (c) =>
            c.programSlug === targetSlug ||
            programSlugToPricingName(c.programSlug)?.toLowerCase() ===
              pricingProgramNameOrSlug.trim().toLowerCase()
        ) ?? null
      );
    },
    [walletCards]
  );

  const setAvailableStores = useCallback((slugs: string[]) => {
    const clean = Array.from(new Set(slugs.filter(Boolean)));
    if (clean.length === 0) return;
    setAvailableStoresState(clean);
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
    setActiveLoyaltyCards((prev) => {
      const turningOn = !prev.includes(cardName);
      const nextActive = turningOn
        ? [...prev, cardName]
        : prev.filter((c) => c !== cardName);

      // Keep any matching saved wallet cards synchronized with this program toggle
      const matchingSlug = pricingNameToProgramSlug(cardName);
      if (matchingSlug) {
        setWalletCards((prevWallet) =>
          prevWallet.map((card) =>
            card.programSlug === matchingSlug
              ? { ...card, isActiveForPricing: turningOn }
              : card
          )
        );
      }

      return nextActive;
    });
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
      walletCards,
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
      isScannerModalOpen,
      scannerInitialProgramSlug,
      openScannerModal,
      closeScannerModal,
      activeTillCard,
      openTillCard,
      closeTillCard,
      addWalletCard,
      toggleWalletCardPricing,
      deleteWalletCard,
      findWalletCardForProgram,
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
      walletCards,
      region,
      isAgeVerified,
      trolley,
      checkedOffKeys,
      hydrated,
      totalTrolleyUnits,
      isStoresModalOpen,
      isLoyaltyDrawerOpen,
      isScannerModalOpen,
      scannerInitialProgramSlug,
      openScannerModal,
      closeScannerModal,
      activeTillCard,
      openTillCard,
      closeTillCard,
      addWalletCard,
      toggleWalletCardPricing,
      deleteWalletCard,
      findWalletCardForProgram,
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
