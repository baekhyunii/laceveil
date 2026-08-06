"use client";

import { useCallback, useState } from "react";
import {
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  where,
} from "firebase/firestore";
import { getDb } from "@/lib/firebase/client";
import type { Product } from "@/types";

export interface UseSearchResult {
  results: Product[];
  loading: boolean;
  search: (term: string) => void;
}

export function useSearch(pageSize = 20): UseSearchResult {
  const [results, setResults] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);

  const search = useCallback(
    async (term: string) => {
      const trimmed = term.trim();
      if (!trimmed) {
        setResults([]);
        return;
      }

      setLoading(true);
      try {
        const db = getDb();
        const lower = trimmed.toLowerCase();

        // Firestore doesn't support full-text search, so we do two queries:
        // 1. Products whose tags array contains a match
        // 2. Products whose name starts with the search term (prefix match)

        const tagSnap = await getDocs(
          query(
            collection(db, "products"),
            where("tags", "array-contains", lower),
            limit(pageSize)
          )
        );

        const nameSnap = await getDocs(
          query(
            collection(db, "products"),
            orderBy("name"),
            where("name", ">=", trimmed),
            where("name", "<=", trimmed + "\uf8ff"),
            limit(pageSize)
          )
        );

        // Merge and deduplicate
        const map = new Map<string, Product>();
        for (const d of tagSnap.docs) {
          map.set(d.id, { id: d.id, ...d.data() } as Product);
        }
        for (const d of nameSnap.docs) {
          if (!map.has(d.id)) {
            map.set(d.id, { id: d.id, ...d.data() } as Product);
          }
        }

        setResults(Array.from(map.values()));
      } catch {
        // Firestore not configured
      } finally {
        setLoading(false);
      }
    },
    [pageSize]
  );

  return { results, loading, search };
}
