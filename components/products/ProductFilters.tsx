"use client";

import { useCallback } from "react";
import { ChevronDown, Star } from "lucide-react";
import type { ProductFilters } from "@/hooks/useProducts";
import type { Category } from "@/types";
import { cn } from "@/lib/utils";

/* ── Sub-component: collapsible section ───────────────────────────── */

function Section({
  title,
  defaultOpen = true,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  return (
    <details open={defaultOpen} className="group border-b border-border py-4">
      <summary className="flex cursor-pointer items-center justify-between text-xs font-semibold tracking-wider text-foreground uppercase select-none">
        {title}
        <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>
      <div className="mt-3 space-y-2">{children}</div>
    </details>
  );
}

/* ── Checkbox row ─────────────────────────────────────────────────── */

function Check({
  label,
  checked,
  onChange,
  color,
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
  color?: string;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className={cn(
          "h-4 w-4 rounded border-border accent-dusty-rose"
        )}
      />
      {color && (
        <span className={cn("h-2.5 w-2.5 rounded-full", color)} />
      )}
      {label}
    </label>
  );
}

/* ── Main component ───────────────────────────────────────────────── */

interface ProductFiltersProps {
  filters: ProductFilters;
  onChange: (filters: ProductFilters) => void;
  categories: Category[];
}

const AVAILABILITY_OPTIONS = [
  { value: "in_stock", label: "In Stock", color: "bg-sage-dark" },
  { value: "made_to_order", label: "Made to Order", color: "bg-amber-500" },
  { value: "pre_order", label: "Pre-order", color: "bg-purple-500" },
];

const RATING_OPTIONS = [4, 3, 2, 1];

const PRICE_RANGES = [
  { label: "Under 5 000 DZD", min: 0, max: 5000 },
  { label: "5 000 - 10 000 DZD", min: 5000, max: 10000 },
  { label: "10 000 - 20 000 DZD", min: 10000, max: 20000 },
  { label: "20 000 - 40 000 DZD", min: 20000, max: 40000 },
  { label: "40 000+ DZD", min: 40000, max: Infinity },
];

export default function ProductFilters({
  filters,
  onChange,
  categories,
}: ProductFiltersProps) {
  const toggle = useCallback(
    (key: keyof ProductFilters, value: unknown) => {
      const current = filters[key];
      if (Array.isArray(current) || key === "availabilityType") {
        const arr = Array.isArray(current) ? current : [];
        const next = (arr as string[]).includes(value as string)
          ? arr.filter((v) => v !== value)
          : [...arr, value];
        onChange({ ...filters, [key]: next.length > 0 ? next : undefined });
      } else {
        onChange({
          ...filters,
          [key]: current === value ? undefined : value,
        });
      }
    },
    [filters, onChange]
  );

  const set = useCallback(
    (key: keyof ProductFilters, value: unknown) => {
      onChange({
        ...filters,
        [key]: filters[key] === value ? undefined : value,
      });
    },
    [filters, onChange]
  );

  return (
    <div className="space-y-0">
      {/* Toggles */}
      <Section title="Show Only">
        <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <input
            type="checkbox"
            checked={filters.isNew === true}
            onChange={() => set("isNew", true)}
            className="h-4 w-4 rounded border-border accent-dusty-rose"
          />
          New Arrivals
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <input
            type="checkbox"
            checked={filters.isFeatured === true}
            onChange={() => set("isFeatured", true)}
            className="h-4 w-4 rounded border-border accent-dusty-rose"
          />
          Featured
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <input
            type="checkbox"
            checked={filters.isBestSeller === true}
            onChange={() => set("isBestSeller", true)}
            className="h-4 w-4 rounded border-border accent-dusty-rose"
          />
          Best Sellers
        </label>
      </Section>

      {/* Categories */}
      <Section title="Category">
        {categories.map((cat) => (
          <label
            key={cat.id}
            className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <input
              type="radio"
              name="category"
              checked={filters.category === cat.slug}
              onChange={() => set("category", cat.slug)}
              className="h-4 w-4 border-border accent-dusty-rose"
            />
            {cat.name}
          </label>
        ))}
        {filters.category && (
          <button
            onClick={() => onChange({ ...filters, category: undefined, subcategory: undefined })}
            className="text-xs text-dusty-rose-dark hover:underline"
          >
            Clear category
          </button>
        )}
      </Section>

      {/* Availability */}
      <Section title="Availability">
        {AVAILABILITY_OPTIONS.map((opt) => (
          <Check
            key={opt.value}
            label={opt.label}
            color={opt.color}
            checked={
              Array.isArray(filters.availabilityType) &&
              filters.availabilityType.includes(opt.value)
            }
            onChange={() => toggle("availabilityType", opt.value)}
          />
        ))}
      </Section>

      {/* Price */}
      <Section title="Price">
        {PRICE_RANGES.map((range) => (
          <Check
            key={range.label}
            label={range.label}
            checked={
              filters.minPrice === range.min && filters.maxPrice === range.max
            }
            onChange={() =>
              onChange({
                ...filters,
                minPrice:
                  filters.minPrice === range.min ? undefined : range.min,
                maxPrice:
                  filters.maxPrice === range.max ? undefined : range.max,
              })
            }
          />
        ))}
      </Section>

      {/* Rating */}
      <Section title="Rating">
        {RATING_OPTIONS.map((r) => (
          <label
            key={r}
            className="flex cursor-pointer items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <input
              type="radio"
              name="rating"
              checked={filters.minRating === r}
              onChange={() => set("minRating", r)}
              className="h-4 w-4 border-border accent-dusty-rose"
            />
            <span className="flex items-center gap-0.5">
              {Array.from({ length: r }).map((_, i) => (
                <Star
                  key={i}
                  className="h-3.5 w-3.5 fill-gold-accent text-gold-accent"
                />
              ))}
              {Array.from({ length: 5 - r }).map((_, i) => (
                <Star key={i} className="h-3.5 w-3.5 text-border" />
              ))}
            </span>
            <span>& up</span>
          </label>
        ))}
        {filters.minRating && (
          <button
            onClick={() => set("minRating", undefined)}
            className="text-xs text-dusty-rose-dark hover:underline"
          >
            Clear rating
          </button>
        )}
      </Section>

      {/* Reset all */}
      <div className="pt-4">
        <button
          onClick={() => onChange({})}
          className="w-full rounded-lg border border-border py-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase transition-colors hover:bg-muted"
        >
          Clear All Filters
        </button>
      </div>
    </div>
  );
}
