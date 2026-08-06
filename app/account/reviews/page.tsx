"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  collection,
  query,
  where,
  orderBy,
  getDocs,
} from "firebase/firestore";
import { getDb } from "@/lib/firebase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useTranslation } from "@/contexts/I18nContext";
import { Card, CardContent } from "@/components/ui";
import { Star, MessageSquare, ExternalLink } from "lucide-react";
import type { Review } from "@/hooks/useProduct";

export default function ReviewsPage() {
  const { currentUser } = useAuth();
  const { t, locale } = useTranslation();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentUser) return;

    let cancelled = false;
    const load = async () => {
      try {
        const db = getDb();
        const snap = await getDocs(
          query(
            collection(db, "reviews"),
            where("userId", "==", currentUser.uid),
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
        // silent
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [currentUser]);

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-lg bg-muted" />
        ))}
      </div>
    );
  }

  if (reviews.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 py-16 text-center">
        <MessageSquare size={48} className="text-muted-foreground/30" />
        <p className="text-muted-foreground">{t("account.reviews.noReviews")}</p>
        <Link href="/products" className="btn-pill btn-pill--dark text-sm">
          {t("account.wishlist.browse")}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {reviews.map((review) => (
        <Card key={review.id}>
          <CardContent className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      size={14}
                      className={
                        s <= review.rating
                          ? "fill-gold-accent text-gold-accent"
                          : "fill-muted text-muted"
                      }
                    />
                  ))}
                  <span className="ml-1 text-xs text-muted-foreground">
                    {review.rating}/5
                  </span>
                </div>
                <p className="mt-2 text-sm">{review.text}</p>
                <p className="mt-2 text-xs text-muted-foreground">
                  {review.createdAt.toLocaleDateString(locale, {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </p>
              </div>
              {review.productId && (
                <Link
                  href={`/product/${review.productId}`}
                  className="flex h-7 shrink-0 items-center gap-1 rounded-md px-2 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <ExternalLink size={12} />
                  {t("account.reviews.product")}
                </Link>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
