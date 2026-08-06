"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import {
  ShoppingBag,
  Minus,
  Plus,
  Trash2,
  Bookmark,
  ArrowRight,
  Tag,
  Truck,
  Clock,
  Package,
  AlertCircle,
  X,
  Check,
  ChevronDown,
} from "lucide-react";
import { useCart, type CartEntry } from "@/contexts/CartContext";
import { useTranslation } from "@/contexts/I18nContext";
import { cn } from "@/lib/utils";

/* ── Cart Item Row ────────────────────────────────────────────────── */

function CartItemRow({
  item,
  onRemove,
  onSaveForLater,
  onUpdateQty,
}: {
  item: CartEntry;
  onRemove: (id: string) => void;
  onSaveForLater: (id: string) => void;
  onUpdateQty: (id: string, qty: number) => void;
}) {
  const { t } = useTranslation();
  const unitDeposit = Math.round(
    (item.price * item.depositPercentage) / 100
  );

  return (
    <div className="flex gap-4 py-4">
      {/* Image */}
      <Link
        href={`/product/${item.productSlug}`}
        className="h-20 w-20 flex-shrink-0 overflow-hidden rounded-md bg-muted sm:h-24 sm:w-24"
      >
        {item.productImage ? (
          <img
            src={item.productImage}
            alt={item.productName}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-lg font-bold text-muted-foreground/30">
            {item.productName[0]}
          </div>
        )}
      </Link>

      {/* Details */}
      <div className="flex min-w-0 flex-1 flex-col justify-between">
        <div>
          <Link
            href={`/product/${item.productSlug}`}
            className="font-serif text-sm font-semibold leading-tight hover:underline sm:text-base"
          >
            {item.productName}
          </Link>

          {Object.keys(item.selectedOptions).length > 0 && (
            <p className="mt-0.5 text-xs text-muted-foreground">
              {Object.entries(item.selectedOptions)
                .map(([k, v]) => `${k}: ${v}`)
                .join(" · ")}
            </p>
          )}

          {item.availabilityType !== "in_stock" && (
            <p className="mt-0.5 text-xs text-muted-foreground">
              {item.availabilityType === "made_to_order"
                ? `${unitDeposit} ${t("common.dzd")} ${t("cart.depositEach")}`
                : `${t("products.reserve")}: ${unitDeposit} ${t("common.dzd")} ${t("cart.depositEach")}`}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {/* Quantity */}
            <div className="flex items-center rounded-md border border-border">
              <button
                onClick={() => onUpdateQty(item.id, item.quantity - 1)}
                disabled={item.quantity <= 1}
                className="flex h-8 w-8 items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-30"
              >
                <Minus size={14} />
              </button>
              <span className="flex h-8 w-8 items-center justify-center border-x border-border text-sm font-medium">
                {item.quantity}
              </span>
              <button
                onClick={() => onUpdateQty(item.id, item.quantity + 1)}
                className="flex h-8 w-8 items-center justify-center text-muted-foreground hover:text-foreground"
              >
                <Plus size={14} />
              </button>
            </div>

            {/* Save for later */}
            {onSaveForLater && (
              <button
                onClick={() => onSaveForLater(item.id)}
                className="flex h-8 items-center gap-1 rounded-md px-2 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <Bookmark size={12} />
                <span className="hidden sm:inline">{t("cart.save")}</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span className="font-serif text-sm font-bold sm:text-base">
              {(item.price * item.quantity).toLocaleString()} {t("common.dzd")}
            </span>
            <button
              onClick={() => onRemove(item.id)}
              className="text-muted-foreground transition-colors hover:text-red-500"
              aria-label="Remove item"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Collapsible Section ──────────────────────────────────────────── */

function CartSection({
  label,
  icon: Icon,
  description,
  color,
  items,
  defaultOpen,
  onRemove,
  onSaveForLater,
  onUpdateQty,
}: {
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  description: string;
  color: string;
  items: CartEntry[];
  defaultOpen?: boolean;
  onRemove: (id: string) => void;
  onSaveForLater: (id: string) => void;
  onUpdateQty: (id: string, qty: number) => void;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(defaultOpen ?? true);

  if (items.length === 0) return null;

  const count = items.reduce((s, i) => s + i.quantity, 0);

  return (
    <div className="rounded-lg border border-border bg-background">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between p-4 text-left"
      >
        <div className="flex items-center gap-3">
          <Icon size={18} className={color} />
          <div>
            <span className="text-sm font-semibold">{label}</span>
            <span className="ml-2 text-xs text-muted-foreground">
              {count} {count === 1 ? t("cart.item") : t("cart.items")}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">{description}</span>
          <ChevronDown
            size={16}
            className={cn(
              "text-muted-foreground transition-transform",
              open && "rotate-180"
            )}
          />
        </div>
      </button>

      {open && (
        <div className="divide-y divide-border border-t border-border px-4">
          {items.map((item) => (
            <CartItemRow
              key={item.id}
              item={item}
              onRemove={onRemove}
              onSaveForLater={onSaveForLater}
              onUpdateQty={onUpdateQty}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Coupon Input ─────────────────────────────────────────────────── */

function CouponInput({
  onApply,
  onRemove,
  currentCode,
  error,
}: {
  onApply: (code: string) => Promise<string | null>;
  onRemove: () => void;
  currentCode: string | null;
  error: string | null;
}) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const { t } = useTranslation();

  const handleApply = async () => {
    if (!code.trim()) return;
    setLoading(true);
    setMsg(null);
    const err = await onApply(code.trim());
    if (err) {
      setMsg(err);
    } else {
      setCode("");
    }
    setLoading(false);
  };

  if (currentCode) {
    return (
      <div className="flex items-center justify-between rounded-md border border-sage/30 bg-sage/5 px-3 py-2">
        <div className="flex items-center gap-2 text-sm">
          <Tag size={14} className="text-sage-dark" />
          <span className="font-medium">{currentCode}</span>
          <Check size={14} className="text-sage-dark" />
        </div>
        <button
          onClick={onRemove}
          className="text-muted-foreground hover:text-foreground"
        >
          <X size={14} />
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="flex gap-2">
        <input
          type="text"
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            setMsg(null);
          }}
          onKeyDown={(e) => e.key === "Enter" && handleApply()}
          placeholder={t("cart.couponPlaceholder")}
          className="flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:border-dusty-rose focus:outline-none focus:ring-1 focus:ring-dusty-rose"
        />
        <button
          onClick={handleApply}
          disabled={loading || !code.trim()}
          className="btn-pill btn-pill--outline px-4 py-2 text-xs disabled:opacity-40"
        >
          {loading ? "…" : t("common.apply")}
        </button>
      </div>
      {(msg || error) && (
        <p className="mt-1 text-xs text-red-500">{msg ?? error}</p>
      )}
    </div>
  );
}

/* ── Main Page ────────────────────────────────────────────────────── */

export default function CartPage() {
  const {
    totals,
    loading,
    removeItem,
    updateQuantity,
    saveForLater,
    moveToCart,
    applyCoupon,
    removeCoupon,
    coupon,
  } = useCart();

  const { t } = useTranslation();

  const SECTIONS = [
    {
      key: "in_stock" as const,
      label: t("cart.readyToShip"),
      icon: Truck,
      description: t("cart.shipsIn"),
      color: "text-sage-dark",
    },
    {
      key: "made_to_order" as const,
      label: t("cart.madeToOrder"),
      icon: Clock,
      description: t("cart.handcraftedAfter"),
      color: "text-amber-600",
    },
    {
      key: "pre_order" as const,
      label: t("cart.preOrder"),
      icon: Package,
      description: t("cart.shipsOnDate"),
      color: "text-purple-600",
    },
  ];

  const [couponError, setCouponError] = useState<string | null>(null);

  const handleApplyCoupon = useCallback(
    async (code: string) => {
      const err = await applyCoupon(code);
      setCouponError(err);
      return err;
    },
    [applyCoupon]
  );

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
        <div className="h-8 w-40 animate-pulse rounded bg-muted" />
        <div className="mt-8 space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      </div>
    );
  }

  if (totals.itemCount === 0 && totals.savedItems.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 px-5 py-24 text-center">
        <ShoppingBag size={48} className="text-muted-foreground/30" />
        <h1 className="font-serif text-2xl font-semibold">{t("cart.empty")}</h1>
        <p className="text-muted-foreground">
          {t("cart.emptyText")}
        </p>
        <Link href="/products" className="btn-pill btn-pill--dark">
          {t("cart.browseShop")}
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-12">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-2xl font-semibold sm:text-3xl">
          {t("cart.title")}
        </h1>
        <span className="text-sm text-muted-foreground">
          {totals.itemCount} {totals.itemCount === 1 ? t("cart.item") : t("cart.items")}
        </span>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        {/* Left: Cart items */}
        <div className="space-y-4">
          {SECTIONS.map((sec) => (
            <CartSection
              key={sec.key}
              label={sec.label}
              icon={sec.icon}
              description={sec.description}
              color={sec.color}
              items={totals.byAvailability[sec.key]}
              onRemove={removeItem}
              onSaveForLater={saveForLater}
              onUpdateQty={updateQuantity}
            />
          ))}

          {/* Saved for later */}
          {totals.savedItems.length > 0 && (
            <div className="rounded-lg border border-border bg-background">
              <div className="flex items-center gap-2 p-4">
                <Bookmark size={16} className="text-muted-foreground" />
                <span className="text-sm font-semibold">
                  {t("cart.savedForLater")} ({totals.savedItems.length})
                </span>
              </div>
              <div className="divide-y divide-border border-t border-border px-4">
                {totals.savedItems.map((item) => (
                  <div key={item.id} className="flex items-center gap-4 py-3">
                    <Link
                      href={`/product/${item.productSlug}`}
                      className="h-14 w-14 flex-shrink-0 overflow-hidden rounded-md bg-muted"
                    >
                      {item.productImage ? (
                        <img
                          src={item.productImage}
                          alt={item.productName}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center-center justify-center text-sm font-bold text-muted-foreground/30">
                          {item.productName[0]}
                        </div>
                      )}
                    </Link>
                    <div className="flex min-w-0 flex-1 justify-between">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {item.productName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {item.price.toLocaleString()} {t("common.dzd")}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => moveToCart(item.id)}
                          className="text-xs text-dusty-rose-dark underline"
                        >
                          {t("cart.moveToCart")}
                        </button>
                        <button
                          onClick={() => removeItem(item.id)}
                          className="text-muted-foreground hover:text-red-500"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Order summary sidebar */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-lg border border-border bg-background p-5">
            <h2 className="font-serif text-lg font-semibold">{t("cart.orderSummary")}</h2>

            <div className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t("cart.subtotal")}</span>
                <span className="font-medium">
                  {totals.subtotal.toLocaleString()} {t("common.dzd")}
                </span>
              </div>

              {totals.discount > 0 && (
                <div className="flex justify-between text-sage-dark">
                  <span>{t("cart.discount")}</span>
                  <span className="font-medium">
                    −{totals.discount.toLocaleString()} {t("common.dzd")}
                  </span>
                </div>
              )}

              <div className="border-t border-border pt-3">
                {totals.depositDueNow > 0 && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">{t("cart.depositDueNow")}</span>
                    <span className="font-medium">
                      {totals.depositDueNow.toLocaleString()} {t("common.dzd")}
                    </span>
                  </div>
                )}
                {totals.balanceDueLater > 0 && (
                  <div className="mt-1 flex justify-between text-xs text-muted-foreground">
                    <span>{t("cart.balanceDueLater")}</span>
                    <span>
                      {totals.balanceDueLater.toLocaleString()} {t("common.dzd")}
                    </span>
                  </div>
                )}
              </div>

              <div className="border-t border-border pt-3">
                <div className="flex justify-between font-semibold">
                  <span>{t("cart.total")}</span>
                  <span className="font-serif text-lg">
                    {totals.total.toLocaleString()} {t("common.dzd")}
                  </span>
                </div>
              </div>
            </div>

            {/* Coupon */}
            <div className="mt-5 space-y-2 border-t border-border pt-4">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {t("cart.couponCode")}
              </p>
              <CouponInput
                onApply={handleApplyCoupon}
                onRemove={removeCoupon}
                currentCode={coupon?.code ?? null}
                error={couponError}
              />
            </div>

            {/* Deposit explanation */}
            {totals.balanceDueLater > 0 && (
              <div className="mt-4 flex gap-2 rounded-md bg-muted/50 p-3 text-xs text-muted-foreground">
                <AlertCircle size={14} className="mt-0.5 flex-shrink-0" />
                <p>
                  {t("cart.depositExplanation")}
                </p>
              </div>
            )}

            {/* Checkout button */}
            <Link
              href="/checkout"
              className="btn-pill btn-pill--dark mt-6 flex w-full justify-center gap-2"
            >
              {t("cart.proceedToCheckout")}
              <ArrowRight size={16} />
            </Link>

            <Link
              href="/products"
              className="mt-3 block text-center text-sm text-muted-foreground underline hover:text-foreground"
            >
              {t("cart.continueShopping")}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
