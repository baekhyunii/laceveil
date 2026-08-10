"use client";

import { useEffect, useRef, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { doc, getDoc } from "firebase/firestore";
import { getDb } from "@/lib/firebase/client";
import { normalizeOrder } from "@/lib/utils";
import {
  CheckCircle,
  Clock,
  Package,
  Truck,
  MessageCircle,
  ArrowRight,
} from "lucide-react";
import type { Order } from "@/types";
import { useTranslation } from "@/contexts/I18nContext";

const FALLBACK_WHATSAPP = "213555000000";

async function fetchWhatsappNumber(): Promise<string> {
  try {
    const db = getDb();
    const snap = await getDoc(doc(db, "settings", "site"));
    if (snap.exists()) {
      const phone = snap.data().storePhone;
      if (phone) return phone.replace(/[^0-9]/g, "");
    }
  } catch { /* silent */ }
  return FALLBACK_WHATSAPP;
}

/* ── Timeline helpers ─────────────────────────────────────────────── */

function getTimeline(order: Order, t: (key: string, params?: Record<string, string | number>) => string) {
  const hasPreOrder = order.items.some((i) =>
    i.selectedOptions?.availabilityType === "pre_order"
  );
  const hasMadeToOrder = order.items.some((i) =>
    i.selectedOptions?.availabilityType === "made_to_order"
  );

  const steps: { icon: typeof CheckCircle; label: string; detail: string; active: boolean }[] = [];

  steps.push({
    icon: CheckCircle,
    label: t("confirmation.orderConfirmed"),
    detail: t("confirmation.receivedOrder"),
    active: ["confirmed", "processing", "shipped", "delivered"].includes(order.status),
  });

  if (hasMadeToOrder || hasPreOrder) {
    steps.push({
      icon: Clock,
      label: t("confirmation.handcrafting"),
      detail: hasPreOrder
        ? t("confirmation.waitingBatch")
        : t("confirmation.beingHandmade"),
      active: ["processing", "shipped", "delivered"].includes(order.status),
    });
  }

  steps.push({
    icon: Package,
    label: t("confirmation.qualityCheck"),
    detail: t("confirmation.finalInspection"),
    active: ["shipped", "delivered"].includes(order.status),
  });

  steps.push({
    icon: Truck,
    label: t("confirmation.shipped"),
    detail: order.shippingDays
      ? t("confirmation.estimatedDelivery", { days: order.shippingDays })
      : t("confirmation.onItsWay"),
    active: order.status === "shipped" || order.status === "delivered",
  });

  return steps;
}

/* ── Page ─────────────────────────────────────────────────────────── */

function ConfirmationPageContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId");

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(() => !!orderId);
  const [whatsappNumber, setWhatsappNumber] = useState(FALLBACK_WHATSAPP);
  const mountedRef = useRef(true);
  const { t } = useTranslation();

  useEffect(() => {
    let cancelled = false;
    fetchWhatsappNumber().then((n) => {
      if (!cancelled) setWhatsappNumber(n);
    });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!orderId) return;

    mountedRef.current = true;
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const db = getDb();
        const snap = await getDoc(doc(db, "orders", orderId));
        if (cancelled) return;
        if (snap.exists()) {
          setOrder(normalizeOrder({ id: snap.id, ...snap.data() }));
        }
      } catch {
        // silent
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [orderId]);

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-16 text-center">
        <div className="mx-auto h-8 w-48 animate-pulse rounded bg-muted" />
      </div>
    );
  }

  if (!orderId || !order) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-24 text-center">
        <p className="text-muted-foreground">{t("confirmation.orderNotFound")}</p>
        <Link href="/" className="btn-pill btn-pill--outline mt-4 inline-block">
          {t("confirmation.goHome")}
        </Link>
      </div>
    );
  }

  const timeline = getTimeline(order, t);
  const depositAmount = order.depositAmount ?? order.total;

  return (
    <div className="mx-auto max-w-2xl px-5 py-12 sm:py-16">
      {/* Success header */}
      <div className="text-center">
        <CheckCircle size={56} className="mx-auto text-sage-dark" />
        <h1 className="mt-4 font-serif text-2xl font-semibold sm:text-3xl">
          {t("confirmation.title")}
        </h1>
        <p className="mt-2 text-muted-foreground">
          {t("confirmation.subtitle")}
        </p>
        <p className="mt-2 rounded-md bg-muted px-4 py-2 font-mono text-sm font-bold tracking-wide">
          {orderId.slice(0, 8).toUpperCase()}
        </p>
      </div>

      {/* Timeline */}
      <div className="mt-10">
        <h2 className="overline mb-4">{t("confirmation.expectedTimeline")}</h2>
        <div className="relative space-y-0">
          {timeline.map((step, i) => (
            <div key={i} className="flex gap-4">
              {/* Line + dot */}
              <div className="flex flex-col items-center">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full ${
                    step.active
                      ? "bg-sage text-white"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  <step.icon size={16} />
                </div>
                {i < timeline.length - 1 && (
                  <div className="w-px flex-1 bg-border" />
                )}
              </div>
              {/* Content */}
              <div className="pb-6 pt-1">
                <p className="text-sm font-semibold">{step.label}</p>
                <p className="text-xs text-muted-foreground">{step.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Payment note */}
      <div className="rounded-lg border border-dusty-rose/30 bg-dusty-rose/5 p-5">
        <div className="flex items-start gap-3">
          <MessageCircle size={20} className="mt-0.5 flex-shrink-0 text-dusty-rose-dark" />
          <div>
            {depositAmount > 0 ? (
              <>
                <p className="font-semibold">{t("confirmation.confirmPayment")}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t("confirmation.whatsappBody")}{" "}
                  <strong>{depositAmount.toLocaleString()} {t("common.dzd")}</strong> {t("confirmation.finalizeOrder")}
                </p>
              </>
            ) : (
              <>
                <p className="font-semibold">{t("confirmation.paidOnDelivery")}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t("confirmation.noDepositBody")}
                </p>
              </>
            )}
            <a
              href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
                depositAmount > 0
                  ? `${t("confirmation.helloConfirm")}\n\nOrder ID: ${orderId.slice(0, 8).toUpperCase()}\n${t("confirmation.depositAmount")}: ${depositAmount.toLocaleString()} ${t("common.dzd")}`
                  : `${t("confirmation.helloConfirm")}\n\nOrder ID: ${orderId.slice(0, 8).toUpperCase()}`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-pill btn-pill--rose mt-3 inline-flex items-center gap-2"
            >
              <MessageCircle size={16} />
              {t("confirmation.chatWhatsApp")}
            </a>
          </div>
        </div>
      </div>

      {/* Order summary */}
      <div className="mt-8 rounded-lg border border-border bg-background p-5">
        <h2 className="overline mb-3">{t("confirmation.orderDetails")}</h2>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">{t("checkout.items")}</span>
            <span>{order.items.length}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">{t("cart.subtotal")}</span>
            <span>{(order.subtotal ?? order.total).toLocaleString()} {t("common.dzd")}</span>
          </div>
          {order.shippingCost > 0 && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t("checkout.shippingCost")}</span>
              <span>{order.shippingCost.toLocaleString()} {t("common.dzd")}</span>
            </div>
          )}
          <div className="flex justify-between font-semibold border-t border-border pt-2">
            <span>{t("checkout.total")}</span>
            <span className="font-serif">{order.total.toLocaleString()} {t("common.dzd")}</span>
          </div>
          {depositAmount > 0 && (
            <div className="flex justify-between text-sage-dark">
              <span>{t("checkout.depositDue")}</span>
              <span className="font-medium">{depositAmount.toLocaleString()} {t("common.dzd")}</span>
            </div>
          )}
          {order.total - depositAmount > 0 && (
            <div className="flex justify-between text-muted-foreground">
              <span>{t("checkout.balanceDue")}</span>
              <span>{(order.total - depositAmount).toLocaleString()} {t("common.dzd")}</span>
            </div>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Link href="/products" className="btn-pill btn-pill--dark flex items-center justify-center gap-2">
          {t("cart.continueShopping")}
          <ArrowRight size={16} />
        </Link>
        <Link href="/" className="btn-pill btn-pill--outline flex items-center justify-center">
          {t("confirmation.backToHome")}
        </Link>
      </div>
    </div>
  );
}

export default function ConfirmationPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    }>
      <ConfirmationPageContent />
    </Suspense>
  );
}
