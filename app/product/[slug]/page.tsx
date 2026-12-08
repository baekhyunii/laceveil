"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Timestamp } from "firebase/firestore";
import {
  Star,
  ChevronRight,
  Heart,
  ShoppingCart,
  Share2,
  Minus,
  Plus,
  Package,
  Clock,
  CalendarDays,
  AlertCircle,
  Check,
  Truck,
  Shield,
  RotateCcw,
  MessageCircle,
  Loader2,
} from "lucide-react";
import { useProduct, useReviews } from "@/hooks/useProduct";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import { useWishlist } from "@/contexts/WishlistContext";
import { useTranslation } from "@/contexts/I18nContext";
import { cn } from "@/lib/utils";
import ProductCard from "@/components/products/ProductCard";
import type { Product, ProductSpecification } from "@/types";

function generateOrderNumber() {
  return "SC-" + Date.now().toString(36).toUpperCase();
}

/* ── Image Gallery ────────────────────────────────────────────────── */

function ImageGallery({ images, name }: { images: string[]; name: string }) {
  const [active, setActive] = useState(0);
  const thumbsRef = useRef<HTMLDivElement>(null);

  const safeImages =
    images && images.length > 0 ? images : ["/placeholder-product.jpg"];

  const scrollToThumb = (i: number) => {
    setActive(i);
    const el = thumbsRef.current?.children[i] as HTMLElement | undefined;
    el?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="arch relative aspect-[4/5] w-full overflow-hidden bg-muted">
        <img
          src={safeImages[active]}
          alt={`${name} — image ${active + 1}`}
          className="h-full w-full object-cover transition-transform duration-500"
        />
        {safeImages.length > 1 && (
          <div className="absolute bottom-3 right-3 rounded-full bg-foreground/60 px-3 py-1 text-xs text-background backdrop-blur-sm">
            {active + 1} / {safeImages.length}
          </div>
        )}
      </div>
      {safeImages.length > 1 && (
        <div
          ref={thumbsRef}
          className="scrollbar-hidden flex gap-2 overflow-x-auto pb-1"
        >
          {safeImages.map((src, i) => (
            <button
              key={src + i}
              onClick={() => scrollToThumb(i)}
              className={cn(
                "h-16 w-16 flex-shrink-0 overflow-hidden rounded-md border-2 transition-all sm:h-20 sm:w-20",
                i === active
                  ? "border-dusty-rose ring-1 ring-dusty-rose"
                  : "border-transparent opacity-60 hover:opacity-100"
              )}
            >
              <img
                src={src}
                alt={`${name} thumbnail ${i + 1}`}
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Star Rating Display ──────────────────────────────────────────── */

function StarRating({
  rating,
  count,
  size = 16,
}: {
  rating: number;
  count?: number;
  size?: number;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center gap-1.5">
      <div className="flex">
        {[1, 2, 3, 4, 5].map((s) => (
          <Star
            key={s}
            size={size}
            className={cn(
              s <= Math.round(rating)
                ? "fill-gold-accent text-gold-accent"
                : "fill-muted text-muted"
            )}
          />
        ))}
      </div>
      <span className="text-sm font-medium">{rating.toFixed(1)}</span>
      {count !== undefined && (
        <span className="text-sm text-muted-foreground">
          ({count} {count === 1 ? t("product.review") : t("product.reviews")})
        </span>
      )}
    </div>
  );
}

/* ── Breadcrumb ───────────────────────────────────────────────────── */

function Breadcrumb({
  category,
  subcategory,
}: {
  category?: string;
  subcategory?: string;
}) {
  const { t } = useTranslation();
  return (
    <nav className="flex items-center gap-1.5 text-sm text-muted-foreground">
      <Link href="/products" className="hover:text-foreground transition-colors">
        {t("nav.shop")}
      </Link>
      {category && (
        <>
          <ChevronRight size={12} />
          <Link
            href={`/products/${encodeURIComponent(category.toLowerCase().replace(/\s+/g, "-"))}`}
            className="hover:text-foreground transition-colors capitalize"
          >
            {category}
          </Link>
        </>
      )}
      {subcategory && (
        <>
          <ChevronRight size={12} />
          <span className="text-foreground capitalize">{subcategory}</span>
        </>
      )}
    </nav>
  );
}

/* ── Availability Panels ──────────────────────────────────────────── */

function InStockPanel({ product }: { product: Product }) {
  const { t } = useTranslation();
  const stock = product.stock ?? 0;
  const stockLabel =
    stock <= 0
      ? t("products.outOfStock")
      : stock <= 3
        ? t("product.onlyLeft", { count: stock })
        : `${stock} ${t("products.inStock").toLowerCase()}`;
  const stockColor =
    stock <= 0
      ? "text-red-600"
      : stock <= 3
        ? "text-amber-600"
        : "text-sage-dark";

  return (
    <div className="space-y-3 rounded-lg border border-border bg-background p-4">
      <div className="flex items-center gap-2">
        <Package size={18} className={stockColor} />
        <span className={cn("text-sm font-semibold", stockColor)}>
          {stockLabel}
        </span>
      </div>
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Truck size={16} />
        <span>{t("cart.shipsIn")}</span>
      </div>
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Shield size={16} />
        <span>{t("common.qualityGuaranteed")}</span>
      </div>
    </div>
  );
}

function MadeToOrderPanel({
  product,
  selectedOptions,
  onOptionChange,
  specialInstructions,
  onSpecialInstructionsChange,
}: {
  product: Product;
  selectedOptions: Record<string, string>;
  onOptionChange: (key: string, value: string) => void;
  specialInstructions: string;
  onSpecialInstructionsChange: (v: string) => void;
}) {
  const { t, locale } = useTranslation();
  const { currentUser, userProfile } = useAuth();

  const [ordering, setOrdering] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);

  const depositPct = product.depositPercentage ?? 50;
  const depositAmount = Math.round((product.price * depositPct) / 100);
  const balanceAmount = product.price - depositAmount;

  const configuredColors = (product.colors ?? []).filter(
    (c) => c && typeof c.name === "string" && c.name.trim() !== ""
  );

  const specColors = useMemo<{ name: string; hex?: string }[]>(() => {
    const spec = (product.specifications ?? []).find((s) =>
      /colou?r/i.test(s.label)
    );
    if (!spec) return [];
    return spec.value
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean)
      .map((name) => ({ name }));
  }, [product.specifications]);

  const colorOptions: { name: string; hex?: string }[] =
    configuredColors.length > 0 ? configuredColors : specColors;
  const hasColors = colorOptions.length > 0;

  const options = useMemo(() => {
    const grouped: Record<string, string[]> = {};
    for (const spec of product.specifications ?? []) {
      const key = spec.label.trim().toLowerCase();
      if (
        key.includes("color") ||
        key.includes("colour") ||
        key.includes("size") ||
        key.includes("material")
      ) {
        if (
          hasColors &&
          (key.includes("color") || key.includes("colour"))
        ) {
          continue;
        }
        const vals = spec.value
          .split(",")
          .map((v) => v.trim())
          .filter(Boolean);
        if (vals.length === 0) continue;
        const label = spec.label.trim();
        if (!grouped[label]) grouped[label] = [];
        grouped[label].push(...vals);
      }
    }
    return grouped;
  }, [product.specifications, hasColors]);

  const optionKeys = Object.keys(options);
  const allSelected =
    (!hasColors || !!selectedOptions["Color"]) &&
    optionKeys.every((k) => selectedOptions[k]);

  const handleOrder = async () => {
    if (!currentUser || !allSelected) return;
    const waWindow = window.open("", "_blank");
    setOrdering(true);
    try {
      const { addDoc, collection, doc: fDoc, getDoc, serverTimestamp } = await import("firebase/firestore");
      const { getDb } = await import("@/lib/firebase/client");
      const db = getDb();

      const settingsSnap = await getDoc(fDoc(db, "settings", "site"));
      const whatsapp = String(
        settingsSnap.exists() ? settingsSnap.data()?.whatsapp ?? "" : ""
      ).replace(/[^0-9]/g, "");

      const orderNumber = generateOrderNumber();

      await addDoc(collection(db, "surCommandeOrders"), {
        orderNumber,
        userId: currentUser.uid,
        userName: userProfile?.displayName || currentUser.displayName || "",
        userEmail: currentUser.email || "",
        userPhone: userProfile?.phone || "",
        productId: product.id,
        productName: product.name,
        productSlug: product.slug,
        productImage: product.images?.[0] || "",
        productPrice: product.price,
        depositPercentage: depositPct,
        depositAmount,
        remainingBalance: balanceAmount,
        selectedOptions,
        specialInstructions,
        status: "new",
        depositPaid: false,
        balancePaid: false,
        adminNotes: "",
        timeline: [{
          title: t("sur-commande.status_new"),
          description: "Order placed via website",
          date: new Date().toLocaleDateString(locale, { month: "long", day: "numeric", year: "numeric" }),
        }],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setOrderPlaced(true);

      const optionsStr = Object.entries(selectedOptions)
        .filter(([, v]) => v)
        .map(([k, v]) => `${k}: ${v}`)
        .join(", ");

      const messageLines = [
        `Bonjour! Je souhaite commander : ${product.name}`,
        optionsStr ? `Options : ${optionsStr}` : "",
        specialInstructions ? `Instructions : ${specialInstructions}` : "",
        `Acompte : ${depositAmount.toLocaleString()} DZD`,
        "Merci de me confirmer les détails.",
      ].filter(Boolean).join("\n");

      if (whatsapp) {
        const url = `https://wa.me/${whatsapp}?text=${encodeURIComponent(messageLines)}`;
        if (waWindow) {
          waWindow.location.href = url;
        } else {
          window.open(url, "_blank");
        }
      } else if (waWindow) {
        waWindow.close();
      }
    } catch (e) {
      if (waWindow) waWindow.close();
      console.error("Sur commande order failed:", e);
    } finally {
      setOrdering(false);
    }
  };

  if (orderPlaced) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-sage-dark/30 bg-sage-light/10 p-6 text-center">
        <Check size={32} className="text-sage-dark" />
        <p className="font-semibold">{t("sur-commande.orderPlaced")}</p>
        <p className="text-sm text-muted-foreground">{t("sur-commande.orderPlacedText")}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-lg border border-border bg-background p-4">
      <div className="flex items-center gap-2">
        <Clock size={18} className="text-dusty-rose-dark" />
        <span className="text-sm font-semibold">
          {t("products.madeToOrder")} — {product.productionTimeDays ?? 14} {t("product.daysProduction")}
        </span>
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {t("product.color")}
        </label>
        {hasColors ? (
          <div className="flex flex-wrap gap-3">
            {colorOptions.map((c) => {
              const active = selectedOptions["Color"] === c.name;
              return (
                <button
                  key={c.name + (c.hex ?? "")}
                  type="button"
                  onClick={() => onOptionChange("Color", c.name)}
                  className={cn(
                    "flex flex-col items-center gap-1.5 rounded-lg border px-2.5 py-2 transition-colors",
                    active
                      ? "border-dusty-rose bg-dusty-rose/10"
                      : "border-border hover:border-dusty-rose/50"
                  )}
                >
                  <span
                    className="h-9 w-9 rounded-full border border-foreground/10"
                    style={c.hex ? { backgroundColor: c.hex } : undefined}
                  />
                  <span className="text-xs font-medium">{c.name}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <input
              type="color"
              value={
                selectedOptions["Color"]?.startsWith("#")
                  ? selectedOptions["Color"]
                  : "#000000"
              }
              onChange={(e) => onOptionChange("Color", e.target.value)}
              aria-label={t("product.color")}
              className="h-11 w-14 shrink-0 cursor-pointer rounded-md border border-border bg-background p-1"
            />
            <input
              type="text"
              value={
                selectedOptions["Color"]?.startsWith("#")
                  ? ""
                  : selectedOptions["Color"] ?? ""
              }
              onChange={(e) => onOptionChange("Color", e.target.value)}
              placeholder={t("product.color")}
              className="flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:border-dusty-rose focus:outline-none focus:ring-1 focus:ring-dusty-rose"
            />
          </div>
        )}
      </div>

      {optionKeys.length > 0 && (
        <div className="space-y-3">
          {optionKeys.map((key) => (
            <div key={key}>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {key}
              </label>
              <select
                value={selectedOptions[key] ?? ""}
                onChange={(e) => onOptionChange(key, e.target.value)}
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:border-dusty-rose focus:outline-none focus:ring-1 focus:ring-dusty-rose"
              >
                <option value="">{t("products.selectOptions")}</option>
                {options[key].map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      )}

      <div>
        <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {t("sur-commande.specialInstructions")}
        </label>
        <textarea
          rows={3}
          value={specialInstructions}
          onChange={(e) => onSpecialInstructionsChange(e.target.value)}
          placeholder={t("custom-order.placeholders.description")}
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:border-dusty-rose focus:outline-none focus:ring-1 focus:ring-dusty-rose"
        />
      </div>

      <div className="rounded-md bg-muted/50 p-3 text-sm">
        <p className="mb-1 font-semibold">{t("product.depositBreakdown")}</p>
        <p className="text-muted-foreground">
          {depositPct}% {t("product.depositNow")} —{" "}
          <span className="font-medium text-foreground">
            {depositAmount.toLocaleString()} {t("common.dzd")}
          </span>{" "}
          /{" "}
          <span className="font-medium text-foreground">
            {balanceAmount.toLocaleString()} {t("common.dzd")}
          </span>{" "}
          {t("product.balanceOnDelivery")}
        </p>
      </div>

      <button
        onClick={handleOrder}
        disabled={!currentUser || !allSelected || ordering}
        className="btn-pill btn-pill--dark w-full gap-2"
      >
        {ordering ? (
          <Loader2 size={18} className="animate-spin" />
        ) : (
          <MessageCircle size={18} />
        )}
        {ordering ? t("sur-commande.ordering") : t("sur-commande.orderNow")}
      </button>

      {!currentUser && (
        <p className="text-center text-xs text-muted-foreground">
          <Link href="/account/login" className="underline hover:text-foreground">
            {t("account.login.signIn")}
          </Link>{" "}
          {t("common.or")}{" "}
          <Link href="/account/register" className="underline hover:text-foreground">
            {t("account.register.title")}
          </Link>{" "}
          {t("common.continue")}
        </p>
      )}
    </div>
  );
}

function PreOrderPanel({ product }: { product: Product }) {
  const { t, locale } = useTranslation();
  const totalSlots = product.preOrderSlotsTotal ?? 0;
  const filled = product.preOrderSlotsFilled ?? 0;
  const left = Math.max(0, totalSlots - filled);
  const batchDate = (product.preOrderBatchDate as Timestamp | null)?.toDate();
  const depositPct = product.depositPercentage ?? 50;
  const depositAmount = Math.round((product.price * depositPct) / 100);

  return (
    <div className="space-y-3 rounded-lg border border-dusty-rose/30 bg-dusty-rose/5 p-4">
      <div className="flex items-center gap-2">
        <CalendarDays size={18} className="text-dusty-rose-dark" />
        <span className="text-sm font-semibold">{t("products.preOrder")}</span>
      </div>

      {batchDate && (
        <p className="text-sm text-muted-foreground">
          {t("product.batchShips")}{" "}
          {batchDate.toLocaleDateString(locale, {
            month: "long",
            day: "numeric",
            year: "numeric",
          })}
        </p>
      )}

      <div className="flex items-center gap-2">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-dusty-rose transition-all"
            style={{ width: `${totalSlots > 0 ? (filled / totalSlots) * 100 : 0}%` }}
          />
        </div>
        <span className="text-xs font-medium text-muted-foreground">
          {left} {t("common.of")} {totalSlots} {left === 1 ? t("common.spot") : t("common.spots")} left
        </span>
      </div>

      <p className="text-sm text-muted-foreground">
        {t("products.reserve")} {t("product.withA")}{" "}
        <span className="font-medium text-foreground">
          {depositPct}% {t("products.depositEach")} ({depositAmount.toLocaleString()} {t("common.dzd")})
        </span>
      </p>
    </div>
  );
}

/* ── Quantity Selector ────────────────────────────────────────────── */

function QuantitySelector({
  value,
  onChange,
  max = 99,
}: {
  value: number;
  onChange: (v: number) => void;
  max?: number;
}) {
  return (
    <div className="flex items-center rounded-md border border-border">
      <button
        onClick={() => onChange(Math.max(1, value - 1))}
        disabled={value <= 1}
        className="flex h-10 w-10 items-center justify-center text-muted-foreground transition-colors hover:text-foreground disabled:opacity-30"
      >
        <Minus size={16} />
      </button>
      <span className="flex h-10 w-12 items-center justify-center border-x border-border text-sm font-medium">
        {value}
      </span>
      <button
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        className="flex h-10 w-10 items-center justify-center text-muted-foreground transition-colors hover:text-foreground disabled:opacity-30"
      >
        <Plus size={16} />
      </button>
    </div>
  );
}

/* ── Specifications Table (grouped) ───────────────────────────────── */

function SpecificationsTable({
  specs,
}: {
  specs: ProductSpecification[];
}) {
  const { t } = useTranslation();
  const grouped = useMemo(() => {
    const groups: Record<string, { label: string; value: string }[]> = {};
    for (const spec of specs) {
      const label = spec.label.trim();
      const parts = label.split(/\s*[-–—:]\s*/);
      const groupKey = parts.length > 1 ? parts[0].trim() : t("common.details");
      const displayLabel =
        parts.length > 1 ? parts.slice(1).join(" ").trim() : label;
      if (!groups[groupKey]) groups[groupKey] = [];
      groups[groupKey].push({ label: displayLabel, value: spec.value });
    }
    return groups;
  }, [specs, t]);

  if (specs.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        {t("product.noSpecs")}
      </p>
    );
  }

  return (
    <div className="space-y-6 py-2">
      {Object.entries(grouped).map(([group, items]) => (
        <div key={group}>
          <h4 className="overline mb-2">{group}</h4>
          <div className="divide-y divide-border rounded-md border border-border">
            {items.map((item, i) => (
              <div key={i} className="flex text-sm">
                <span className="w-1/3 bg-muted/50 px-4 py-2.5 font-medium text-muted-foreground">
                  {item.label}
                </span>
                <span className="w-2/3 px-4 py-2.5">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ── Review Form ──────────────────────────────────────────────────── */

function ReviewForm({
  productId,
  onSubmitted,
}: {
  productId: string;
  onSubmitted: () => void;
}) {
  const { currentUser, userProfile } = useAuth();
  const { t } = useTranslation();
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  if (!currentUser) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        {t("product.loginToReview")}
      </p>
    );
  }

  if (submitted) {
    return (
      <div className="flex flex-col items-center gap-2 py-8 text-center">
        <Check size={32} className="text-sage-dark" />
        <p className="font-medium">{t("product.reviewSubmitted")}</p>
        <button
          onClick={onSubmitted}
          className="mt-2 text-sm text-dusty-rose-dark underline"
        >
          {t("product.refresh")}
        </button>
      </div>
    );
  }

  const handleSubmit = async () => {
    if (rating === 0 || !text.trim()) return;
    setSubmitting(true);
    try {
      const { addDoc, collection: col, serverTimestamp } = await import(
        "firebase/firestore"
      );
      const { getDb } = await import("@/lib/firebase/client");
      await addDoc(col(getDb(), "reviews"), {
        productId,
        userId: currentUser.uid,
        userName: userProfile?.displayName ?? currentUser.displayName ?? t("product.customer"),
        rating,
        text: text.trim(),
        createdAt: serverTimestamp(),
      });
      setSubmitted(true);
    } catch {
      // silent
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4 rounded-lg border border-border p-4">
      <h4 className="font-serif text-lg font-semibold">{t("product.writeReview")}</h4>
      <div>
        <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {t("product.rating")}
        </label>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((s) => (
            <button
              key={s}
              onMouseEnter={() => setHoverRating(s)}
              onMouseLeave={() => setHoverRating(0)}
              onClick={() => setRating(s)}
            >
              <Star
                size={24}
                className={cn(
                  "transition-colors",
                  s <= (hoverRating || rating)
                    ? "fill-gold-accent text-gold-accent"
                    : "fill-muted text-muted"
                )}
              />
            </button>
          ))}
        </div>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {t("product.yourReview")}
        </label>
        <textarea
          rows={4}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t("product.reviewPlaceholder")}
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:border-dusty-rose focus:outline-none focus:ring-1 focus:ring-dusty-rose"
        />
      </div>
      <button
        onClick={handleSubmit}
        disabled={rating === 0 || !text.trim() || submitting}
        className="btn-pill btn-pill--dark disabled:opacity-40"
      >
        {submitting ? t("common.submitting") : t("contact.send")}
      </button>
    </div>
  );
}

/* ── Reviews Tab ──────────────────────────────────────────────────── */

function ReviewsTab({
  product,
}: {
  product: Product;
}) {
  const { reviews, loading } = useReviews(product.id);
  const { t } = useTranslation();

  const avgRating =
    reviews.length > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) /
        reviews.length
      : product.rating ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-6">
        <div className="text-center">
          <p className="font-serif text-4xl font-bold">{avgRating.toFixed(1)}</p>
          <StarRating rating={avgRating} count={reviews.length} />
        </div>
      </div>

      {loading ? (
        <div className="space-y-4 py-4">
          {[1, 2].map((i) => (
            <div key={i} className="animate-pulse space-y-2 rounded-lg border border-border p-4">
              <div className="h-4 w-1/4 rounded bg-muted" />
              <div className="h-3 w-full rounded bg-muted" />
            </div>
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          {t("product.noReviewsYet")}
        </p>
      ) : (
        <div className="divide-y divide-border">
          {reviews.map((r) => (
            <div key={r.id} className="py-4">
              <div className="mb-1 flex items-center gap-2">
                <span className="text-sm font-semibold">{r.userName}</span>
                <StarRating rating={r.rating} size={14} />
              </div>
              <p className="text-sm text-muted-foreground">{r.text}</p>
              <p className="mt-1 text-xs text-muted-foreground/60">
                {r.createdAt.toLocaleDateString()}
              </p>
            </div>
          ))}
        </div>
      )}

      <ReviewForm productId={product.id} onSubmitted={() => {}} />
    </div>
  );
}

/* ── Main Page ────────────────────────────────────────────────────── */

export default function ProductDetailPage() {
  const { t, locale } = useTranslation();
  const params = useParams();
  const router = useRouter();
  const slug = params.slug as string;

  const { product, related, loading, error } = useProduct(slug);
  const { addItem } = useCart();
  const { toggle: toggleWishlist, isWishlisted } = useWishlist();

  const [quantity, setQuantity] = useState(1);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [activeTab, setActiveTab] = useState<"description" | "specs" | "reviews">("description");
  const [cartFeedback, setCartFeedback] = useState(false);

  const handleOptionChange = useCallback((key: string, value: string) => {
    setSelectedOptions((prev) => ({ ...prev, [key]: value }));
  }, []);

  const handleAddToCart = useCallback(() => {
    if (!product) return;
    addItem(product, quantity, selectedOptions);
    setCartFeedback(true);
    setTimeout(() => setCartFeedback(false), 2000);
  }, [product, quantity, selectedOptions, addItem]);

  const handleShare = useCallback(() => {
    if (navigator.share) {
      navigator.share({ title: product?.name, url: window.location.href });
    } else {
      navigator.clipboard.writeText(window.location.href);
    }
  }, [product]);

  const depositInfo = useMemo(() => {
    if (!product) return null;
    const pct = product.depositPercentage ?? 50;
    const deposit = Math.round((product.price * pct) / 100);
    return { pct, deposit, balance: product.price - deposit };
  }, [product]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="aspect-[4/5] animate-pulse rounded-lg bg-muted" />
          <div className="space-y-4">
            <div className="h-4 w-1/3 animate-pulse rounded bg-muted" />
            <div className="h-8 w-2/3 animate-pulse rounded bg-muted" />
            <div className="h-6 w-1/4 animate-pulse rounded bg-muted" />
            <div className="h-24 w-full animate-pulse rounded bg-muted" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="flex flex-col items-center gap-4 px-5 py-24 text-center">
        <AlertCircle size={48} className="text-muted-foreground/40" />
        <h1 className="font-serif text-2xl font-semibold">
          {error ?? t("product.notFound")}
        </h1>
        <p className="text-muted-foreground">
          {t("product.notFoundText")}
        </p>
        <button onClick={() => router.push("/products")} className="btn-pill btn-pill--outline">
          {t("common.back")} {t("nav.shop")}
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-12">
      {/* Breadcrumb */}
      <Breadcrumb category={product.category} subcategory={product.subcategory} />

      {/* Product Grid */}
      <div className="mt-6 grid gap-8 lg:grid-cols-2 lg:gap-12">
        {/* Left: Gallery */}
        <ImageGallery images={product.images} name={product.name} />

        {/* Right: Info */}
        <div className="flex flex-col gap-5">
          {/* Title + Rating */}
          <div>
            <h1 className="font-serif text-3xl font-semibold leading-tight sm:text-4xl">
              {product.name}
            </h1>
            <div className="mt-3">
              <StarRating rating={product.rating ?? 0} count={product.reviewCount ?? 0} />
            </div>
          </div>

          {/* Price */}
          <div>
            {product.availabilityType === "pre_order" && depositInfo ? (
              <div>
                <span className="font-serif text-2xl font-bold">
                  {product.price.toLocaleString()} {t("common.dzd")}
                </span>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {t("common.or")} {depositInfo.deposit.toLocaleString()} {t("common.dzd")} {t("products.depositEach")}
                </p>
              </div>
            ) : (
              <span className="font-serif text-2xl font-bold">
                {product.price.toLocaleString()} {t("common.dzd")}
              </span>
            )}
          </div>

          {/* Short description */}
          {product.shortDescription && (
            <p className="text-muted-foreground">{product.shortDescription}</p>
          )}

          {/* Materials */}
          {product.materials && product.materials.length > 0 && (
            <div>
              <h3 className="overline mb-1.5">{t("product.materials")}</h3>
              <div className="flex flex-wrap gap-2">
                {product.materials.map((m) => (
                  <span
                    key={m}
                    className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground"
                  >
                    {m}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Care Instructions */}
          {product.careInstructions && (
            <div className="rounded-lg border border-border bg-muted/30 p-3">
              <div className="mb-1 flex items-center gap-2 text-sm font-medium">
                <RotateCcw size={14} />
                {t("product.careInstructions")}
              </div>
              <p className="text-sm text-muted-foreground">
                {product.careInstructions}
              </p>
            </div>
          )}

          {/* Availability Panel */}
          {product.availabilityType === "in_stock" && (
            <InStockPanel product={product} />
          )}
          {product.availabilityType === "made_to_order" && (
            <MadeToOrderPanel
              product={product}
              selectedOptions={selectedOptions}
              onOptionChange={handleOptionChange}
              specialInstructions={specialInstructions}
              onSpecialInstructionsChange={setSpecialInstructions}
            />
          )}
          {product.availabilityType === "pre_order" && (
            <PreOrderPanel product={product} />
          )}

          {/* Quantity + Actions */}
          {product.availabilityType !== "made_to_order" && (
            <div className="space-y-3 border-t border-border pt-4">
              <div className="flex items-center gap-4">
                <QuantitySelector
                  value={quantity}
                  onChange={setQuantity}
                  max={
                    product.availabilityType === "in_stock" ? (product.stock ?? 99) : 99
                  }
                />
                <button
                  onClick={handleAddToCart}
                  className={cn(
                    "btn-pill flex-1 transition-all",
                    cartFeedback ? "btn-pill--rose" : "btn-pill--dark"
                  )}
                >
                  <ShoppingCart size={18} />
                  {t("products.addToCart")}
                </button>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => toggleWishlist(product.id)}
                  className={cn(
                    "btn-pill btn-pill--outline flex-1 gap-2",
                    isWishlisted(product.id) && "border-dusty-rose bg-dusty-rose/10 text-dusty-rose-dark"
                  )}
                >
                  <Heart
                    size={16}
                    className={cn(isWishlisted(product.id) && "fill-dusty-rose")}
                  />
                  {isWishlisted(product.id) ? t("nav.wishlist") : t("nav.wishlist")}
                </button>
                <button
                  onClick={handleShare}
                  className="btn-pill btn-pill--outline flex-1 gap-2"
                >
                  <Share2 size={16} />
                  {t("common.share")}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-16">
        <div className="flex gap-1 overflow-x-auto border-b border-border">
              {(
            [
              ["description", t("products.description")],
              ["specs", t("products.specifications")],
              ["reviews", t("account.reviews.title")],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={cn(
                "whitespace-nowrap border-b-2 px-5 py-3 text-sm font-medium transition-colors",
                activeTab === key
                  ? "border-dusty-rose text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              {label}
              {key === "reviews" && (product.reviewCount ?? 0) > 0 && (
                <span className="ml-1.5 text-xs text-muted-foreground">
                  ({product.reviewCount})
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="py-6">
          {activeTab === "description" && (
            <div className="prose prose-sm max-w-none text-muted-foreground">
              {product.description ? (
                <div
                  dangerouslySetInnerHTML={{ __html: product.description }}
                />
              ) : (
                <p>{t("product.noDescription")}</p>
              )}
            </div>
          )}
          {activeTab === "specs" && (
            <SpecificationsTable specs={product.specifications ?? []} />
          )}
          {activeTab === "reviews" && (
            <ReviewsTab product={product} />
          )}
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-16 border-t border-border pt-12">
          <h2 className="overline mb-6">{t("products.relatedProducts")}</h2>
          <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
