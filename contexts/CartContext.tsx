"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
  collection,
  query,
  where,
  getDocs,
  limit,
} from "firebase/firestore";
import { getDb } from "@/lib/firebase/client";
import { useAuth } from "@/contexts/AuthContext";
import type { CartItem, Coupon, Product } from "@/types";

/* ── Extended cart item ───────────────────────────────────────────── */

export interface CartEntry extends CartItem {
  availabilityType: Product["availabilityType"];
  depositPercentage: number;
  savedForLater: boolean;
}

/* ── Derived totals ───────────────────────────────────────────────── */

export interface CartTotals {
  itemCount: number;
  activeItems: CartEntry[];
  savedItems: CartEntry[];
  byAvailability: {
    in_stock: CartEntry[];
    made_to_order: CartEntry[];
    pre_order: CartEntry[];
  };
  subtotal: number;
  discount: number;
  depositDueNow: number;
  balanceDueLater: number;
  total: number;
}

/* ── Context shape ────────────────────────────────────────────────── */

interface CartContextValue {
  items: CartEntry[];
  totals: CartTotals;
  loading: boolean;
  addItem: (product: Product, quantity: number, options?: Record<string, string>) => void;
  removeItem: (itemId: string) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  saveForLater: (itemId: string) => void;
  moveToCart: (itemId: string) => void;
  applyCoupon: (code: string) => Promise<string | null>;
  removeCoupon: () => void;
  coupon: Coupon | null;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

/* ── Helpers ──────────────────────────────────────────────────────── */

const LS_KEY = "lace-veil-cart";

function readGuestCart(): CartEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeGuestCart(items: CartEntry[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(LS_KEY, JSON.stringify(items));
}

function toFirestoreItems(items: CartEntry[]): CartItem[] {
  return items.map((i) => ({
    id: i.id,
    productId: i.productId,
    productName: i.productName,
    productSlug: i.productSlug,
    productImage: i.productImage,
    price: i.price,
    quantity: i.quantity,
    selectedOptions: i.selectedOptions,
    availabilityType: i.availabilityType,
    depositPercentage: i.depositPercentage,
    savedForLater: i.savedForLater,
    addedAt: i.addedAt,
  }));
}

function calcDepositUnit(price: number, depositPct: number): number {
  return Math.round((price * depositPct) / 100);
}

/* ── Provider ─────────────────────────────────────────────────────── */

export function CartProvider({ children }: { children: ReactNode }) {
  const { currentUser } = useAuth();
  const [items, setItems] = useState<CartEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [coupon, setCoupon] = useState<Coupon | null>(null);
  const mountedRef = useRef(true);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* ── Firestore sync (declared first so effects + actions can reference it) ── */

  const persistToFirestore = useCallback(
    (nextItems: CartEntry[]) => {
      if (!currentUser) return;
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
      syncTimerRef.current = setTimeout(async () => {
        try {
          const db = getDb();
          await setDoc(doc(db, "carts", currentUser.uid), {
            userId: currentUser.uid,
            items: toFirestoreItems(nextItems),
            updatedAt: serverTimestamp(),
          });
        } catch {
          // silent
        }
      }, 500);
    },
    [currentUser]
  );

  // Load cart on mount / auth change
  useEffect(() => {
    mountedRef.current = true;
    let cancelled = false;

    const load = async () => {
      setLoading(true);

      if (currentUser) {
        try {
          const db = getDb();
          const snap = await getDoc(doc(db, "carts", currentUser.uid));
          if (cancelled) return;

          if (snap.exists()) {
            const data = snap.data() as { items: CartItem[] };
            const firestoreItems = (data.items ?? []).map((i) => ({
              ...i,
              availabilityType: i.availabilityType ?? "in_stock",
              depositPercentage: i.depositPercentage ?? 50,
              savedForLater: i.savedForLater ?? false,
            })) as CartEntry[];

            const guestItems = readGuestCart();
            if (guestItems.length > 0) {
              const merged = mergeCartItems(firestoreItems, guestItems);
              setItems(merged);
              writeGuestCart([]);
              persistToFirestore(merged);
            } else {
              setItems(firestoreItems);
            }
          } else {
            const guestItems = readGuestCart();
            setItems(guestItems);
            if (guestItems.length > 0) {
              writeGuestCart([]);
              persistToFirestore(guestItems);
            }
          }
        } catch {
          setItems(readGuestCart());
        }
      } else {
        setItems(readGuestCart());
      }

      if (!cancelled) setLoading(false);
    };

    load();
    return () => {
      cancelled = true;
      mountedRef.current = false;
    };
  }, [currentUser, persistToFirestore]);

  // Persist guest cart
  useEffect(() => {
    if (!currentUser && mountedRef.current && !loading) {
      writeGuestCart(items);
    }
  }, [items, currentUser, loading]);

  /* ── Actions ────────────────────────────────────────────────────── */

  const addItem = useCallback(
    (
      product: Product,
      quantity: number,
      options: Record<string, string> = {}
    ) => {
      if (product.availabilityType === "made_to_order") return;
      setItems((prev) => {
        // Check if same product + same options already in cart
        const existing = prev.find(
          (i) =>
            i.productId === product.id &&
            JSON.stringify(i.selectedOptions) === JSON.stringify(options) &&
            !i.savedForLater
        );

        let next: CartEntry[];
        if (existing) {
          next = prev.map((i) =>
            i.id === existing.id
              ? { ...i, quantity: i.quantity + quantity }
              : i
          );
        } else {
          const entry: CartEntry = {
            id: `${product.id}-${Date.now()}`,
            productId: product.id,
            productName: product.name,
            productSlug: product.slug,
            productImage: product.images?.[0] ?? "",
            price: product.price,
            quantity,
            selectedOptions: options,
            availabilityType: product.availabilityType,
            depositPercentage: product.depositPercentage ?? 50,
            savedForLater: false,
            addedAt: { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 } as CartItem["addedAt"],
          };
          next = [...prev, entry];
        }

        if (currentUser) persistToFirestore(next);
        return next;
      });
    },
    [currentUser, persistToFirestore]
  );

  const removeItem = useCallback(
    (itemId: string) => {
      setItems((prev) => {
        const next = prev.filter((i) => i.id !== itemId);
        if (currentUser) persistToFirestore(next);
        return next;
      });
    },
    [currentUser, persistToFirestore]
  );

  const updateQuantity = useCallback(
    (itemId: string, quantity: number) => {
      if (quantity < 1) return;
      setItems((prev) => {
        const next = prev.map((i) =>
          i.id === itemId ? { ...i, quantity } : i
        );
        if (currentUser) persistToFirestore(next);
        return next;
      });
    },
    [currentUser, persistToFirestore]
  );

  const saveForLater = useCallback(
    (itemId: string) => {
      setItems((prev) => {
        const next = prev.map((i) =>
          i.id === itemId ? { ...i, savedForLater: true } : i
        );
        if (currentUser) persistToFirestore(next);
        return next;
      });
    },
    [currentUser, persistToFirestore]
  );

  const moveToCart = useCallback(
    (itemId: string) => {
      setItems((prev) => {
        const next = prev.map((i) =>
          i.id === itemId ? { ...i, savedForLater: false } : i
        );
        if (currentUser) persistToFirestore(next);
        return next;
      });
    },
    [currentUser, persistToFirestore]
  );

  const applyCoupon = useCallback(
    async (code: string): Promise<string | null> => {
      try {
        const db = getDb();
        const snap = await getDocs(
          query(
            collection(db, "coupons"),
            where("code", "==", code.toUpperCase()),
            where("isActive", "==", true),
            limit(1)
          )
        );

        if (snap.empty) return "Invalid coupon code";

        const couponData = { id: snap.docs[0].id, ...snap.docs[0].data() } as Coupon;

        if (couponData.expiresAt && couponData.expiresAt.toDate() < new Date()) {
          return "This coupon has expired";
        }
        if (couponData.usedCount >= couponData.maxUses) {
          return "This coupon has been fully redeemed";
        }

        const activeItems = items.filter((i) => !i.savedForLater);
        const subtotal = activeItems.reduce((s, i) => s + i.price * i.quantity, 0);
        if (subtotal < couponData.minOrderAmount) {
          return `Minimum order of ${couponData.minOrderAmount} DZD required`;
        }

        setCoupon(couponData);
        return null;
      } catch {
        return "Could not validate coupon";
      }
    },
    [items]
  );

  const removeCoupon = useCallback(() => setCoupon(null), []);

  const clearCart = useCallback(() => {
    setItems([]);
    setCoupon(null);
    if (currentUser) persistToFirestore([]);
  }, [currentUser, persistToFirestore]);

  /* ── Derived totals ─────────────────────────────────────────────── */

  const totals: CartTotals = useMemo(() => {
    const activeItems = items.filter((i) => !i.savedForLater);
    const savedItems = items.filter((i) => i.savedForLater);

    const byAvailability = {
      in_stock: activeItems.filter((i) => i.availabilityType === "in_stock"),
      made_to_order: activeItems.filter((i) => i.availabilityType === "made_to_order"),
      pre_order: activeItems.filter((i) => i.availabilityType === "pre_order"),
    };

    const subtotal = activeItems.reduce(
      (sum, i) => sum + i.price * i.quantity,
      0
    );

    let discount = 0;
    if (coupon) {
      if (coupon.discountType === "percentage") {
        discount = Math.round((subtotal * coupon.discountValue) / 100);
      } else {
        discount = Math.min(coupon.discountValue, subtotal);
      }
    }

    const afterDiscount = subtotal - discount;

    // depositDueNow: made_to_order + pre_order items use deposit;
    // in_stock items are paid in full on delivery (no deposit due now).
    let depositDueNow = 0;
    let balanceDueLater = 0;

    for (const group of Object.values(byAvailability)) {
      for (const item of group) {
        const lineTotal = item.price * item.quantity;
        if (item.availabilityType === "in_stock") {
          balanceDueLater += lineTotal;
        } else {
          const unitDeposit = calcDepositUnit(
            item.price,
            item.depositPercentage
          );
          depositDueNow += unitDeposit * item.quantity;
          balanceDueLater += (item.price - unitDeposit) * item.quantity;
        }
      }
    }

    // Apply discount proportionally
    if (discount > 0 && afterDiscount >= 0) {
      const ratio = afterDiscount / subtotal;
      depositDueNow = Math.round(depositDueNow * ratio);
      balanceDueLater = Math.round(balanceDueLater * ratio);
    }

    return {
      itemCount: activeItems.reduce((s, i) => s + i.quantity, 0),
      activeItems,
      savedItems,
      byAvailability,
      subtotal,
      discount,
      depositDueNow,
      balanceDueLater,
      total: afterDiscount,
    };
  }, [items, coupon]);

  const value: CartContextValue = {
    items,
    totals,
    loading,
    addItem,
    removeItem,
    updateQuantity,
    saveForLater,
    moveToCart,
    applyCoupon,
    removeCoupon,
    coupon,
    clearCart,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

/* ── Hook ─────────────────────────────────────────────────────────── */

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within a CartProvider");
  return ctx;
}

/* ── Merge helper ─────────────────────────────────────────────────── */

function mergeCartItems(
  existing: CartEntry[],
  incoming: CartEntry[]
): CartEntry[] {
  const map = new Map<string, CartEntry>();
  for (const item of existing) {
    const key = `${item.productId}-${JSON.stringify(item.selectedOptions)}`;
    map.set(key, item);
  }
  for (const item of incoming) {
    const key = `${item.productId}-${JSON.stringify(item.selectedOptions)}`;
    const found = map.get(key);
    if (found) {
      map.set(key, { ...found, quantity: found.quantity + item.quantity });
    } else {
      map.set(key, item);
    }
  }
  return Array.from(map.values());
}
