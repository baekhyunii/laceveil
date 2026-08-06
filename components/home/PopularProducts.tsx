"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Heart, ShoppingBag, Share2, ChevronLeft, ChevronRight } from "lucide-react";
import {
  collection,
  getDocs,
  query,
  where,
  orderBy,
  limit,
} from "firebase/firestore";
import { getDb } from "@/lib/firebase/client";
import { useTranslation } from "@/contexts/I18nContext";
import type { Product } from "@/types";

/* ── Skeleton ────────────────────────────────────────────────────── */

function SkeletonCard() {
  return (
    <div className="min-w-[220px] shrink-0 animate-pulse sm:min-w-0">
      <div className="aspect-square rounded-xl bg-muted" />
      <div className="mt-3 space-y-2">
        <div className="h-4 w-3/4 rounded bg-muted" />
        <div className="h-3 w-1/2 rounded bg-muted" />
        <div className="flex gap-4 pt-1">
          <div className="h-3 w-10 rounded bg-muted" />
          <div className="h-3 w-10 rounded bg-muted" />
          <div className="h-3 w-12 rounded bg-muted" />
        </div>
      </div>
    </div>
  );
}

/* ── Component ───────────────────────────────────────────────────── */

export default function PopularProducts() {
  const { t } = useTranslation();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const db = getDb();
        const snap = await getDocs(
          query(
            collection(db, "products"),
            where("isFeatured", "==", true),
            orderBy("salesCount", "desc"),
            limit(8)
          )
        );
        if (!cancelled) {
          setProducts(
            snap.docs.map((d) => ({ id: d.id, ...d.data() } as Product))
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
  }, []);

  const scroll = (dir: number) => {
    scrollRef.current?.scrollBy({ left: dir * 280, behavior: "smooth" });
  };

  return (
    <section className="bg-section-warm py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="flex items-end justify-between">
          <div>
            <span className="overline">{t("popularProducts.subtitle")}</span>
            <h2 className="mt-2 font-serif text-2xl font-bold tracking-tight sm:text-3xl">
              {t("popularProducts.title")}
            </h2>
          </div>

          {/* Scroll arrows (mobile) */}
          <div className="flex gap-2 sm:hidden">
            <button
              onClick={() => scroll(-1)}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background transition-colors hover:bg-muted"
              aria-label="Scroll left"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => scroll(1)}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background transition-colors hover:bg-muted"
              aria-label="Scroll right"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* ── Products ───────────────────────────────────────────── */}
        <div
          ref={scrollRef}
          className="mt-8 flex gap-5 overflow-x-auto scroll-snap-x scroll-snap-mandatory pb-4 scrollbar-hidden sm:grid sm:grid-cols-4 sm:gap-6 sm:overflow-visible sm:pb-0"
        >
          {loading
            ? Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
            : products.length === 0
              ? (
                  <p className="col-span-4 py-8 text-sm text-muted-foreground italic">
                    {t("popularProducts.subtitle")}
                  </p>
                )
              : products.map((p) => (
                  <Link
                    key={p.id}
                    href={`/product/${p.slug}`}
                    className="min-w-[220px] shrink-0 scroll-snap-center sm:min-w-0"
                  >
                    <div className="group">
                      <div className="relative aspect-square overflow-hidden rounded-xl bg-muted">
                        {p.images[0] && (
                          <img
                            src={p.images[0]}
                            alt={p.name}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        )}
                        {p.isNew && (
                          <span className="absolute left-2.5 top-2.5 rounded-full bg-sage px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase">
                            {t("common.new")}
                          </span>
                        )}
                      </div>
                      <div className="mt-3">
                        <h3 className="font-serif text-sm font-semibold line-clamp-1">
                          {p.name}
                        </h3>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {p.price.toLocaleString()} {t("common.dzd")}
                        </p>
                        <div className="mt-2 flex items-center gap-3 text-muted-foreground">
                          <span className="flex items-center gap-1 text-xs">
                            <Heart className="h-3.5 w-3.5" />
                            {p.salesCount ?? 0}
                          </span>
                          <span className="flex items-center gap-1 text-xs">
                            <ShoppingBag className="h-3.5 w-3.5" />
                            {p.salesCount ?? 0}
                          </span>
                          <button
                            className="ml-auto flex items-center gap-1 text-xs transition-colors hover:text-dusty-rose-dark"
                            onClick={(e) => {
                              e.preventDefault();
                              navigator.clipboard?.writeText(
                                `${window.location.origin}/product/${p.slug}`
                              );
                            }}
                          >
                            <Share2 className="h-3.5 w-3.5" />
                            {t("common.share")}
                          </button>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
        </div>
      </div>
    </section>
  );
}
