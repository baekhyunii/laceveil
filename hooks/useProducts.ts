"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  collection,
  getDocs,
  orderBy,
  query,
  Timestamp,
} from "firebase/firestore";
import { getDb } from "@/lib/firebase/client";
import type { Product } from "@/types";

/* ── Types ────────────────────────────────────────────────────────── */

export type SortOption =
  | "newest"
  | "popular"
  | "best_selling"
  | "price_asc"
  | "price_desc"
  | "rating";

export interface ProductFilters {
  category?: string;
  subcategory?: string;
  availabilityType?: string[];
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  isNew?: boolean;
  isFeatured?: boolean;
  isBestSeller?: boolean;
}

export interface UseProductsResult {
  products: Product[];
  loading: boolean;
  hasMore: boolean;
  loadMore: () => Promise<void>;
  total: number;
}

const PAGE_SIZE = 12;

/* ── Helpers ──────────────────────────────────────────────────────── */

function applyFilters(items: Product[], f: ProductFilters): Product[] {
  let result = items;

  if (f.category) {
    result = result.filter((p) => p.category === f.category);
  }
  if (f.subcategory) {
    result = result.filter((p) => p.subcategory === f.subcategory);
  }
  if (f.isNew) {
    result = result.filter((p) => p.isNew === true);
  }
  if (f.isFeatured) {
    result = result.filter((p) => p.isFeatured === true);
  }
  if (f.isBestSeller) {
    result = result.filter((p) => p.isBestSeller === true);
  }
  if (f.availabilityType && f.availabilityType.length > 0) {
    const types = new Set(f.availabilityType);
    result = result.filter((p) => types.has(p.availabilityType));
  }
  if (f.minRating && f.minRating > 0) {
    result = result.filter((p) => (p.rating ?? 0) >= f.minRating!);
  }
  if (f.minPrice !== undefined && f.minPrice > 0) {
    result = result.filter((p) => p.price >= f.minPrice!);
  }
  if (f.maxPrice !== undefined && f.maxPrice < Infinity) {
    result = result.filter((p) => p.price <= f.maxPrice!);
  }

  return result;
}

function applySort(items: Product[], sort: SortOption): Product[] {
  const sorted = [...items];
  switch (sort) {
    case "newest":
      sorted.sort((a, b) => {
        const aDate = a.createdAt instanceof Timestamp ? a.createdAt.toMillis() : 0;
        const bDate = b.createdAt instanceof Timestamp ? b.createdAt.toMillis() : 0;
        return bDate - aDate;
      });
      break;
    case "popular":
    case "best_selling":
      sorted.sort((a, b) => (b.salesCount ?? 0) - (a.salesCount ?? 0));
      break;
    case "price_asc":
      sorted.sort((a, b) => a.price - b.price);
      break;
    case "price_desc":
      sorted.sort((a, b) => b.price - a.price);
      break;
    case "rating":
      sorted.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
      break;
  }
  return sorted;
}

/* ── Hook ─────────────────────────────────────────────────────────── */

export function useProducts(
  filters: ProductFilters = {},
  sort: SortOption = "newest",
  pageSize: number = PAGE_SIZE
): UseProductsResult {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(true);
  const [total, setTotal] = useState(0);
  const allProductsRef = useRef<Product[]>([]);
  const pageIndexRef = useRef(0);
  const mountedRef = useRef(true);

  // Fetch ALL products once, then filter + sort client-side
  useEffect(() => {
    mountedRef.current = true;
    let cancelled = false;

    const run = async () => {
      setLoading(true);
      try {
        const db = getDb();
        const q = query(collection(db, "products"), orderBy("createdAt", "desc"));
        const snap = await getDocs(q);
        if (cancelled) return;

        const all = snap.docs.map(
          (d) => ({ id: d.id, ...d.data() } as Product)
        );

        const filtered = applyFilters(all, filters);
        const sorted = applySort(filtered, sort);

        allProductsRef.current = sorted;
        pageIndexRef.current = 0;

        setProducts(sorted.slice(0, pageSize));
        setHasMore(sorted.length > pageSize);
        setTotal(sorted.length);
      } catch {
        if (!cancelled) {
          setProducts([]);
          setTotal(0);
          setHasMore(false);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    run();
    return () => { cancelled = true; mountedRef.current = false; };
  }, [filters, sort, pageSize]);

  const loadMore = useCallback(async () => {
    if (loading || !hasMore) return;
    const nextIndex = (pageIndexRef.current + 1) * pageSize;
    const next = allProductsRef.current.slice(nextIndex, nextIndex + pageSize);
    if (next.length > 0) {
      pageIndexRef.current += 1;
      setProducts((prev) => [...prev, ...next]);
      setHasMore(nextIndex + next.length < allProductsRef.current.length);
    }
  }, [loading, hasMore, pageSize]);

  return { products, loading, hasMore, loadMore, total };
}
