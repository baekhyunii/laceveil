"use client";

import { useEffect, useMemo, useState, Suspense } from "react";
import { useSearchParams, useParams } from "next/navigation";
import { collection, getDocs, query, where, orderBy } from "firebase/firestore";
import { getDb } from "@/lib/firebase/client";
import Link from "next/link";
import { useProducts, type ProductFilters, type SortOption } from "@/hooks/useProducts";
import { ProductCard, SortSelect, Pagination } from "@/components/products";
import { useTranslation } from "@/contexts/I18nContext";
import type { Category } from "@/types";

const PAGE_SIZE = 12;

function SubcategoryPageContent() {
  const { t } = useTranslation();
  const params = useParams();
  const searchParams = useSearchParams();

  const categorySlug = params.category as string;
  const subcategorySlug = params.subcategory as string;

  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<Category[]>([]);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<SortOption>(
    (searchParams.get("sort") as SortOption) || "newest"
  );

  const filters = useMemo<ProductFilters>(
    () => ({
      category: categorySlug,
      subcategory: subcategorySlug,
    }),
    [categorySlug, subcategorySlug]
  );

  const { products, loading, total } = useProducts(filters, sort, PAGE_SIZE);

  const totalPages = Math.ceil(products.length / PAGE_SIZE);
  const pageProducts = products.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Fetch categories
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
        if (cancelled) return;

        const all = snap.docs.map(
          (d) => ({ id: d.id, ...d.data() } as Category)
        );
        setCategories(all);

        const current = all.find((c) => c.slug === categorySlug);
        if (current) {
          setSubcategories(
            all.filter((c) => c.parentId === current.id && c.isActive)
          );
        }
      } catch { /* silent */ }
    };
    load();
    return () => { cancelled = true; };
  }, [categorySlug]);

  const currentCat = categories.find((c) => c.slug === categorySlug);
  const currentSub = subcategories.find((c) => c.slug === subcategorySlug);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border bg-section-warm">
        <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Link href="/products" className="hover:text-foreground">
              {t("products.title")}
            </Link>
            <span>/</span>
            <Link
              href={`/products/${categorySlug}`}
              className="hover:text-foreground"
            >
              {currentCat?.name || categorySlug}
            </Link>
            <span>/</span>
            <span className="text-foreground font-medium">
              {currentSub?.name || subcategorySlug}
            </span>
          </div>
          <h1 className="mt-2 font-serif text-2xl font-bold tracking-tight sm:text-3xl">
            {currentSub?.name || subcategorySlug}
          </h1>
          {currentSub?.description && (
            <p className="mt-1 text-sm text-muted-foreground max-w-lg">
              {currentSub.description}
            </p>
          )}
          <p className="mt-1 text-xs text-muted-foreground">
            {loading ? t("common.loading") : `${total} ${t("products.title").toLowerCase()}`}
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        <div className="flex flex-col gap-8 lg:flex-row">
          {/* ── Sidebar ──────────────────────────────────────────── */}
          <aside className="w-full shrink-0 lg:w-64">
            <div className="sticky top-24 hidden lg:block">
              {/* Subcategory nav */}
              <div className="border-b border-border pb-4">
                <p className="mb-3 text-xs font-semibold tracking-wider text-foreground uppercase">
                  {t("categories.title")}
                </p>
                <div className="space-y-1">
                  <Link
                    href={`/products/${categorySlug}`}
                    className="block rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted transition-colors"
                  >
                    {t("products.sortDefault")}
                  </Link>
                  {subcategories.map((sub) => (
                    <Link
                      key={sub.id}
                      href={`/products/${categorySlug}/${sub.slug}`}
                      className={`block rounded-lg px-3 py-2 text-sm transition-colors ${
                        sub.slug === subcategorySlug
                          ? "bg-foreground text-background font-medium"
                          : "text-muted-foreground hover:bg-muted"
                      }`}
                    >
                      {sub.name}
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            {/* Mobile subcategory pills */}
            <div className="mb-4 flex flex-wrap gap-2 lg:hidden">
              <Link
                href={`/products/${categorySlug}`}
                className="rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted"
              >
                {t("products.sortDefault")}
              </Link>
              {subcategories.map((sub) => (
                <Link
                  key={sub.id}
                  href={`/products/${categorySlug}/${sub.slug}`}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                    sub.slug === subcategorySlug
                      ? "bg-foreground text-background"
                      : "border border-border text-muted-foreground hover:bg-muted"
                  }`}
                >
                  {sub.name}
                </Link>
              ))}
            </div>
          </aside>

          {/* ── Product grid ─────────────────────────────────────── */}
          <div className="flex-1">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <p className="text-xs text-muted-foreground">
                {loading ? t("common.loading") : `${pageProducts.length} / ${products.length}`}
              </p>
              <SortSelect value={sort} onChange={(s) => { setSort(s); setPage(1); }} />
            </div>

            {loading && products.length === 0 ? (
              <div className="mt-8 grid grid-cols-2 gap-5 sm:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="animate-pulse">
                    <div className="aspect-square rounded-xl bg-muted" />
                    <div className="mt-3 space-y-2">
                      <div className="h-4 w-3/4 rounded bg-muted" />
                      <div className="h-3 w-1/2 rounded bg-muted" />
                    </div>
                  </div>
                ))}
              </div>
            ) : pageProducts.length === 0 ? (
              <div className="mt-16 text-center">
                <p className="font-serif text-xl text-muted-foreground">
                  {t("products.noProducts")}
                </p>
                <Link
                  href={`/products/${categorySlug}`}
                  className="btn-pill btn-pill--outline mt-6 inline-flex"
                >
                  {currentCat?.name || t("products.title")}
                </Link>
              </div>
            ) : (
              <>
                <div className="mt-8 grid grid-cols-2 gap-5 sm:grid-cols-3">
                  {pageProducts.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
                <div className="mt-8">
                  <Pagination
                    currentPage={page}
                    totalPages={totalPages}
                    onPageChange={setPage}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SubcategoryPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    }>
      <SubcategoryPageContent />
    </Suspense>
  );
}
