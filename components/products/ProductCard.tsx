"use client";

import { useState } from "react";
import Link from "next/link";
import { Heart, ShoppingBag, Star, MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCart } from "@/contexts/CartContext";
import { useTranslation } from "@/contexts/I18nContext";
import type { Product } from "@/types";

/* ── Availability badge ───────────────────────────────────────────── */

function AvailabilityBadge({ product }: { product: Product }) {
  const { t, locale } = useTranslation();
  if (product.availabilityType === "in_stock") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-sage/20 px-2.5 py-0.5 text-[11px] font-semibold text-sage-dark">
        <span className="h-1.5 w-1.5 rounded-full bg-sage-dark" />
        {t("products.inStock")}
      </span>
    );
  }

  if (product.availabilityType === "made_to_order") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
        {t("products.madeToOrder")} &middot; {product.productionTimeDays}d
      </span>
    );
  }

  // pre_order
  const dateStr = product.preOrderBatchDate
    ? new Date(product.preOrderBatchDate.seconds * 1000).toLocaleDateString(
        locale === "ar" ? "ar-DZ" : locale === "fr" ? "fr-FR" : "en-US",
        { month: "short", day: "numeric" }
      )
    : "TBD";

  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-purple-100 px-2.5 py-0.5 text-[11px] font-semibold text-purple-700">
      <span className="h-1.5 w-1.5 rounded-full bg-purple-500" />
      {t("products.preOrder")} &middot; ships {dateStr}
    </span>
  );
}

/* ── Component ────────────────────────────────────────────────────── */

interface ProductCardProps {
  product: Product;
  onToggleWishlist?: (id: string) => void;
  isWishlisted?: boolean;
}

export default function ProductCard({
  product,
  onToggleWishlist,
  isWishlisted = false,
}: ProductCardProps) {
  const [imgError, setImgError] = useState(false);
  const { addItem } = useCart();
  const { t } = useTranslation();

  const isSurCommande = product.availabilityType === "made_to_order";

  return (
    <div className="group block">
      {/* Image */}
      <Link
        href={`/product/${product.slug}`}
        className="relative block aspect-square overflow-hidden rounded-xl bg-muted"
      >
        {product.images[0] && !imgError ? (
          <img
            src={product.images[0]}
            alt={product.name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="flex h-full items-center justify-center font-serif text-3xl text-muted-foreground/30">
            {product.name[0]}
          </div>
        )}

        {/* Badges */}
        <div className="absolute ltr:left-2.5 rtl:right-2.5 top-2.5 flex flex-col gap-1.5">
          {product.isNew && (
            <span className="rounded-full bg-sage px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase">
              {t("common.new")}
            </span>
          )}
          {product.isBestSeller && (
            <span className="rounded-full bg-gold-accent px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase">
              Best Seller
            </span>
          )}
        </div>

        {/* Wishlist */}
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onToggleWishlist?.(product.id);
          }}
          className={cn(
            "absolute ltr:right-2.5 rtl:left-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-background/80 backdrop-blur-sm transition-colors hover:bg-background",
            isWishlisted && "text-dusty-rose"
          )}
          aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
        >
          <Heart
            className={cn("h-4 w-4", isWishlisted && "fill-current")}
          />
        </button>
      </Link>

      {/* Info */}
      <div className="mt-3 space-y-2 px-0.5">
        <Link href={`/product/${product.slug}`}>
          <h3 className="font-serif text-sm font-semibold leading-snug line-clamp-1 transition-colors group-hover:text-dusty-rose-dark">
            {product.name}
          </h3>
        </Link>

        <p className="text-xs text-muted-foreground line-clamp-1">
          {product.shortDescription}
        </p>

        {/* Rating */}
        {product.rating > 0 && (
          <div className="flex items-center gap-1">
            <Star className="h-3.5 w-3.5 fill-gold-accent text-gold-accent" />
            <span className="text-xs font-medium">{product.rating.toFixed(1)}</span>
            <span className="text-xs text-muted-foreground">
              ({product.reviewCount})
            </span>
          </div>
        )}

        {/* Price + availability */}
        <div className="flex items-center justify-between gap-2">
          <span className="font-serif text-base font-bold text-dusty-rose-dark">
            {product.price.toLocaleString()} DZD
          </span>
          <AvailabilityBadge product={product} />
        </div>

        {/* Add to cart / Sur Commande */}
        {isSurCommande ? (
          <Link
            href={`/product/${product.slug}`}
            className="mt-1 flex w-full items-center justify-center gap-2 rounded-lg border border-amber-200 bg-amber-50 py-2 text-xs font-semibold tracking-wider text-amber-800 uppercase transition-colors hover:bg-amber-100"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            {t("products.madeToOrder")}
          </Link>
        ) : (
          <button
            onClick={() => addItem(product, 1)}
            className="mt-1 flex w-full items-center justify-center gap-2 rounded-lg border border-border py-2 text-xs font-semibold tracking-wider text-foreground uppercase transition-colors hover:bg-foreground hover:text-background"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            {t("products.addToCart")}
          </button>
        )}
      </div>
    </div>
  );
}
