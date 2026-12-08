"use client";

import { useEffect, useRef, useState } from "react";
import {
  collection,
  getDocs,
  query,
  where,
  orderBy,
  limit,
} from "firebase/firestore";
import { getDb } from "@/lib/firebase/client";
import type { Product } from "@/types";

export interface UseProductResult {
  product: Product | null;
  related: Product[];
  loading: boolean;
  error: string | null;
}

export function useProduct(slug: string | undefined): UseProductResult {
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(() => !!slug);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    if (!slug) return;

    mountedRef.current = true;
    let cancelled = false;

    const run = async () => {
      setLoading(true);
      setError(null);
      try {
        const db = getDb();

        const snap = await getDocs(
          query(collection(db, "products"), where("slug", "==", slug), limit(1))
        );

        if (cancelled) return;

        if (snap.empty) {
          setProduct(null);
          setLoading(false);
          return;
        }

        const docSnap = snap.docs[0];
        const data = { id: docSnap.id, ...docSnap.data() } as Product;
        setProduct(data);

        if (data.category) {
          try {
            const relatedSnap = await getDocs(
              query(
                collection(db, "products"),
                where("category", "==", data.category),
                orderBy("salesCount", "desc"),
                limit(5)
              )
            );
            if (!cancelled) {
              setRelated(
                relatedSnap.docs
                  .map((d) => ({ id: d.id, ...d.data() } as Product))
                  .filter((p) => p.id !== data.id)
                  .slice(0, 4)
              );
            }
          } catch (relatedError) {
            console.error("Failed to load related products:", relatedError);
          }
        }
      } catch (loadError) {
        console.error("Failed to load product:", loadError);
        if (!cancelled) setError("Failed to load product");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    run();
    return () => {
      cancelled = true;
      mountedRef.current = false;
    };
  }, [slug]);

  return { product, related, loading, error };
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  rating: number;
  text: string;
  createdAt: Date;
}

export function useReviews(productId: string | undefined) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(() => !!productId);
  const mountedRef = useRef(true);

  useEffect(() => {
    if (!productId) return;

    mountedRef.current = true;
    let cancelled = false;

    const run = async () => {
      setLoading(true);
      try {
        const db = getDb();
        const snap = await getDocs(
          query(
            collection(db, "reviews"),
            where("productId", "==", productId),
            orderBy("createdAt", "desc")
          )
        );
        if (!cancelled) {
          setReviews(
            snap.docs.map((d) => ({
              id: d.id,
              ...d.data(),
              createdAt: d.data().createdAt?.toDate?.() ?? new Date(),
            })) as Review[]
          );
        }
      } catch {
        // reviews collection may not exist yet
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    run();
    return () => {
      cancelled = true;
      mountedRef.current = false;
    };
  }, [productId]);

  return { reviews, loading };
}
