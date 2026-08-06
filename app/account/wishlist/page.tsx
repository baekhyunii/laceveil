"use client";

import { useEffect, useState } from "react";
import { useWishlist } from "@/contexts/WishlistContext";
import { useTranslation } from "@/contexts/I18nContext";
import { collection, query, where, getDocs, documentId } from "firebase/firestore";
import { getDb } from "@/lib/firebase/client";
import ProductCard from "@/components/products/ProductCard";
import { Heart } from "lucide-react";
import Link from "next/link";
import type { Product } from "@/types";

export default function WishlistPage() {
  const { wishlistIds, toggle } = useWishlist();
  const { t } = useTranslation();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(() => wishlistIds.size > 0);

  useEffect(() => {
    if (wishlistIds.size === 0) return;

    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const db = getDb();
        const ids = Array.from(wishlistIds);

        // Firestore 'in' query supports max 30 items
        const batches: string[][] = [];
        for (let i = 0; i < ids.length; i += 30) {
          batches.push(ids.slice(i, i + 30));
        }

        const allProducts: Product[] = [];
        for (const batch of batches) {
          const snap = await getDocs(
            query(
              collection(db, "products"),
              where(documentId(), "in", batch)
            )
          );
          allProducts.push(
            ...snap.docs.map((d) => ({ id: d.id, ...d.data() } as Product))
          );
        }

        if (!cancelled) setProducts(allProducts);
      } catch {
        // silent
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [wishlistIds]);

  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="aspect-square animate-pulse rounded-lg bg-muted" />
        ))}
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 py-16 text-center">
        <Heart size={48} className="text-muted-foreground/30" />
        <p className="text-muted-foreground">{t("account.wishlist.empty")}</p>
        <Link href="/products" className="btn-pill btn-pill--dark text-sm">
          {t("account.wishlist.browse")}
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
      {products.map((p) => (
        <ProductCard
          key={p.id}
          product={p}
          isWishlisted={true}
          onToggleWishlist={() => toggle(p.id)}
        />
      ))}
    </div>
  );
}
