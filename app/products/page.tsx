"use client";

import { useCallback, useEffect, useMemo, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { collection, getDocs, query, where, orderBy } from "firebase/firestore";
import { getDb } from "@/lib/firebase/client";
import { useProducts, type ProductFilters, type SortOption } from "@/hooks/useProducts";
import { ProductCard, ProductFilters as Filters, SortSelect, Pagination } from "@/components/products";
import { useTranslation } from "@/contexts/I18nContext";
import type { Category } from "@/types";

const PAGE_SIZE = 12;

function parseSearchParams(sp: URLSearchParams): ProductFilters {
  const f: ProductFilters = {};
  const cat = sp.get("category");
  const sub = sp.get("subcategory");
  const avail = sp.get("availability");
  const minP = sp.get("minPrice");
  const maxP = sp.get("maxPrice");
  const rating = sp.get("rating");
  const isNew = sp.get("new");
  const featured = sp.get("featured");
  const best = sp.get("best");

  if (cat) f.category = cat;
  if (sub) f.subcategory = sub;
  if (avail) f.availabilityType = avail.split(",");
  if (minP) f.minPrice = Number(minP);
  if (maxP) f.maxPrice = Number(maxP);
  if (rating) f.minRating = Number(rating);
  if (isNew === "1") f.isNew = true;
  if (featured === "1") f.isFeatured = true;
  if (best === "1") f.isBestSeller = true;

  return f;
}

function filtersToSearchParams(filters: ProductFilters, sort: SortOption): URLSearchParams {
  const sp = new URLSearchParams();
  if (filters.category) sp.set("category", filters.category);
  if (filters.subcategory) sp.set("subcategory", filters.subcategory);
  if (filters.availabilityType?.length) sp.set("availability", filters.availabilityType.join(","));
  if (filters.minPrice !== undefined) sp.set("minPrice", String(filters.minPrice));
  if (filters.maxPrice !== undefined && filters.maxPrice < Infinity) sp.set("maxPrice", String(filters.maxPrice));
  if (filters.minRating) sp.set("rating", String(filters.minRating));
  if (filters.isNew) sp.set("new", "1");
  if (filters.isFeatured) sp.set("featured", "1");
  if (filters.isBestSeller) sp.set("best", "1");
  if (sort !== "newest") sp.set("sort", sort);
  return sp;
}

function ProductsPageContent() {
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [categories, setCategories] = useState<Category[]>([]);
  const [page, setPage] = useState(1);

  // Read initial state from URL
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const initialFilters = useMemo(() => parseSearchParams(searchParams), []);
  const [filters, setFilters] = useState<ProductFilters>(initialFilters);
  const [sort, setSort] = useState<SortOption>(
    (searchParams.get("sort") as SortOption) || "newest"
  );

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
        if (!cancelled) {
          setCategories(
            snap.docs.map((d) => ({ id: d.id, ...d.data() } as Category))
          );
        }
      } catch { /* silent */ }
    };
    load();
    return () => { cancelled = true; };
  }, []);

  // Fetch products
  const { products, loading, hasMore, total } = useProducts(filters, sort, PAGE_SIZE);

  // Paginate client-side from the fetched results
  const totalPages = Math.ceil(products.length / PAGE_SIZE);
  const pageProducts = products.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Update URL when filters/sort change
  const handleFiltersChange = useCallback(
    (f: ProductFilters) => {
      setFilters(f);
      setPage(1);
      const sp = filtersToSearchParams(f, sort);
      router.push(`/products?${sp.toString()}`, { scroll: false });
    },
    [sort, router]
  );

  const handleSortChange = useCallback(
    (s: SortOption) => {
      setSort(s);
      setPage(1);
      const sp = filtersToSearchParams(filters, s);
      router.push(`/products?${sp.toString()}`, { scroll: false });
    },
    [filters, router]
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border bg-section-warm">
        <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
          <span className="overline text-dusty-rose-dark">{t("categories.tagline")}</span>
          <h1 className="mt-1 font-serif text-2xl font-bold tracking-tight sm:text-3xl">
            {t("products.title")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {loading ? t("common.loading") : `${total} ${t("products.title").toLowerCase()}`}
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        <div className="flex flex-col gap-8 lg:flex-row">
          {/* ── Sidebar ──────────────────────────────────────────── */}
          <aside className="w-full shrink-0 lg:w-64">
            <div className="sticky top-24 hidden lg:block">
              <Filters
                filters={filters}
                onChange={handleFiltersChange}
                categories={categories}
              />
            </div>
            {/* Mobile filter toggle */}
            <details className="lg:hidden">
              <summary className="flex cursor-pointer items-center justify-between rounded-lg border border-border px-4 py-3 text-sm font-medium">
                {t("products.filter")}
                <span className="text-xs text-muted-foreground">
                  {Object.keys(filters).length} {t("common.active")}
                </span>
              </summary>
              <div className="mt-2 rounded-lg border border-border p-4">
                <Filters
                  filters={filters}
                  onChange={handleFiltersChange}
                  categories={categories}
                />
              </div>
            </details>
          </aside>

          {/* ── Main content ─────────────────────────────────────── */}
          <div className="flex-1">
            {/* Sort bar */}
            <div className="flex items-center justify-between border-b border-border pb-4">
              <p className="text-xs text-muted-foreground">
                {loading ? t("common.loading") : `${pageProducts.length} / ${products.length}`}
              </p>
              <SortSelect value={sort} onChange={handleSortChange} />
            </div>

            {/* Grid */}
            {loading && products.length === 0 ? (
              <div className="mt-8 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="animate-pulse">
                    <div className="aspect-square rounded-xl bg-muted" />
                    <div className="mt-3 space-y-2">
                      <div className="h-4 w-3/4 rounded bg-muted" />
                      <div className="h-3 w-1/2 rounded bg-muted" />
                      <div className="h-8 w-full rounded-lg bg-muted" />
                    </div>
                  </div>
                ))}
              </div>
            ) : pageProducts.length === 0 ? (
              <div className="mt-16 text-center">
                <p className="font-serif text-xl text-muted-foreground">{t("products.noProducts")}</p>
                <p className="mt-2 text-sm text-muted-foreground/60">
                  {t("search.noResultsText")}
                </p>
                <button
                  onClick={() => handleFiltersChange({})}
                  className="btn-pill btn-pill--outline mt-6"
                >
                  {t("products.filter")}
                </button>
              </div>
            ) : (
              <>
                <div className="mt-8 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-3">
                  {pageProducts.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>

                {/* Load more */}
                {hasMore && (
                  <div className="mt-8 text-center">
                    <button
                      onClick={() => {
                        // For now, page through fetched results
                        setPage((p) => p + 1);
                      }}
                      disabled={page >= totalPages}
                      className="btn-pill btn-pill--outline disabled:opacity-40"
                    >
                      {t("common.viewMore")}
                    </button>
                  </div>
                )}

                {/* Pagination */}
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

export default function ProductsPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    }>
      <ProductsPageContent />
    </Suspense>
  );
}
