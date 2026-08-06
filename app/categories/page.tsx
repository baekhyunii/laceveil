"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { collection, getDocs, query, where, orderBy } from "firebase/firestore";
import { getDb } from "@/lib/firebase/client";
import { Loader2, ArrowRight } from "lucide-react";
import { useTranslation } from "@/contexts/I18nContext";
import type { Category } from "@/types";

export default function CategoriesPage() {
  const { t } = useTranslation();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const db = getDb();
        const snap = await getDocs(
          query(
            collection(db, "categories"),
            where("isActive", "==", true),
            orderBy("order")
          )
        );
        if (!cancelled) {
          const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Category));
          // Filter to only parent categories (or show all if no parentId structure exists)
          const parents = list.filter((c) => !c.parentId);
          setCategories(parents.length > 0 ? parents : list);
        }
      } catch (err) {
        console.error("Failed to load categories:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
        <span className="overline text-dusty-rose-dark font-medium tracking-widest">{t("categories.tagline")}</span>
        <h1 className="mt-2 font-serif text-3xl font-bold tracking-tight sm:text-4xl">
          {t("categories.title")}
        </h1>
        <p className="mt-4 text-sm text-muted-foreground sm:text-base leading-relaxed">
          {t("categories.subtitle")}
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 size={36} className="animate-spin text-dusty-rose-dark" />
        </div>
      ) : categories.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-muted-foreground text-sm">{t("categories.noCategories")}</p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => (
            <Link
              key={category.id}
              href={`/products/${category.slug}`}
              className="group relative block overflow-hidden rounded-lg border border-border bg-card transition-all duration-300 hover:shadow-md"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-muted">
                <img
                  src={category.image || "https://images.unsplash.com/photo-1590736969955-71cc94901144?w=600&q=80"}
                  alt={category.name}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-5">
                <h2 className="font-serif text-xl font-bold group-hover:text-dusty-rose-dark transition-colors">
                  {category.name}
                </h2>
                {category.description && (
                  <p className="mt-2 text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                    {category.description}
                  </p>
                )}
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-dusty-rose-dark group-hover:text-dusty-rose transition-colors">
                  {t("categories.explore")}
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
