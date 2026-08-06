"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { doc, getDoc, updateDoc, arrayUnion, arrayRemove } from "firebase/firestore";
import { getDb } from "@/lib/firebase/client";
import { useAuth } from "@/contexts/AuthContext";

/* ── Context shape ────────────────────────────────────────────────── */

interface WishlistContextValue {
  wishlistIds: Set<string>;
  loading: boolean;
  toggle: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
  clear: () => void;
}

const WishlistContext = createContext<WishlistContextValue | undefined>(undefined);

/* ── Helpers ──────────────────────────────────────────────────────── */

const LS_KEY = "lace-veil-wishlist";

function readGuestWishlist(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeGuestWishlist(ids: string[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(LS_KEY, JSON.stringify(ids));
}

/* ── Provider ─────────────────────────────────────────────────────── */

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { currentUser } = useAuth();
  const [ids, setIds] = useState<Set<string>>(() => new Set(readGuestWishlist()));
  const [loading, setLoading] = useState(true);
  const mountedRef = useRef(true);

  // Load on auth change
  useEffect(() => {
    mountedRef.current = true;
    let cancelled = false;

    const load = async () => {
      setLoading(true);

      if (currentUser) {
        try {
          const db = getDb();
          const snap = await getDoc(doc(db, "users", currentUser.uid));
          if (cancelled) return;

          const profile = snap.data();
          const firestoreIds: string[] = profile?.wishlist ?? [];

          // Merge with guest wishlist
          const guestIds = readGuestWishlist();
          const merged = [...new Set([...firestoreIds, ...guestIds])];

          setIds(new Set(merged));

          // Persist merged back if guest had items
          if (guestIds.length > 0) {
            writeGuestWishlist([]);
            await updateDoc(doc(db, "users", currentUser.uid), {
              wishlist: merged,
            });
          }
        } catch {
          setIds(new Set(readGuestWishlist()));
        }
      } else {
        setIds(new Set(readGuestWishlist()));
      }

      if (!cancelled) setLoading(false);
    };

    load();
    return () => {
      cancelled = true;
      mountedRef.current = false;
    };
  }, [currentUser]);

  // Persist guest wishlist
  useEffect(() => {
    if (!currentUser && mountedRef.current && !loading) {
      writeGuestWishlist(Array.from(ids));
    }
  }, [ids, currentUser, loading]);

  const toggle = useCallback(
    async (productId: string) => {
      setIds((prev) => {
        const next = new Set(prev);
        if (next.has(productId)) {
          next.delete(productId);
          // Firestore remove
          if (currentUser) {
            const db = getDb();
            updateDoc(doc(db, "users", currentUser.uid), {
              wishlist: arrayRemove(productId),
            }).catch(() => {});
          }
        } else {
          next.add(productId);
          // Firestore add
          if (currentUser) {
            const db = getDb();
            updateDoc(doc(db, "users", currentUser.uid), {
              wishlist: arrayUnion(productId),
            }).catch(() => {});
          }
        }
        return next;
      });
    },
    [currentUser]
  );

  const isWishlisted = useCallback(
    (productId: string) => ids.has(productId),
    [ids]
  );

  const clear = useCallback(() => {
    setIds(new Set());
    if (currentUser) {
      const db = getDb();
      updateDoc(doc(db, "users", currentUser.uid), {
        wishlist: [],
      }).catch(() => {});
    }
  }, [currentUser]);

  return (
    <WishlistContext.Provider
      value={{ wishlistIds: ids, loading, toggle, isWishlisted, clear }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

/* ── Hook ─────────────────────────────────────────────────────────── */

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error("useWishlist must be used within a WishlistProvider");
  return ctx;
}
