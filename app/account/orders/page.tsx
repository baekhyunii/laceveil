"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { collection, query, where, getDocs } from "firebase/firestore";
import { getDb } from "@/lib/firebase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useTranslation } from "@/contexts/I18nContext";
import { Card, CardContent } from "@/components/ui";
import { Package, ChevronRight, Truck, Clock, CheckCircle } from "lucide-react";
import { cn, normalizeOrder, orderCreatedAtMs } from "@/lib/utils";
import type { Order } from "@/types";

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-100 text-amber-700",
  confirmed: "bg-blue-100 text-blue-700",
  processing: "bg-blue-100 text-blue-700",
  shipped: "bg-purple-100 text-purple-700",
  delivered: "bg-sage-light text-sage-dark",
  cancelled: "bg-red-100 text-red-600",
  refunded: "bg-gray-100 text-gray-600",
};

const STATUS_ICON: Record<string, typeof Package> = {
  pending: Clock,
  confirmed: CheckCircle,
  processing: Package,
  shipped: Truck,
  delivered: CheckCircle,
  cancelled: Package,
  refunded: Package,
};

export default function OrdersPage() {
  const { currentUser } = useAuth();
  const { t, locale } = useTranslation();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentUser) return;

    let cancelled = false;
    const load = async () => {
      try {
        const db = getDb();
        const snap = await getDocs(
          query(
            collection(db, "orders"),
            where("userId", "==", currentUser.uid)
          )
        );
        if (!cancelled) {
          setOrders(
            snap.docs
              .map((d) => normalizeOrder({ id: d.id, ...d.data() }))
              .sort((a, b) => orderCreatedAtMs(b) - orderCreatedAtMs(a))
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
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-32 animate-pulse rounded-lg bg-muted" />
        ))}
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 py-16 text-center">
        <Package size={48} className="text-muted-foreground/30" />
        <p className="text-muted-foreground">{t("account.orders.noOrders")}</p>
        <Link href="/products" className="btn-pill btn-pill--dark text-sm">
          {t("account.orders.startShopping")}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {orders.map((order) => {
        const StatusIcon = STATUS_ICON[order.status] ?? Package;
        const depositPaid = order.depositAmount ?? 0;
        const balance = order.remainingBalance ?? (order.total - depositPaid);
        const created = order.createdAt?.toDate?.();

        return (
          <Card key={order.id}>
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold">
                      #{order.id.slice(0, 8).toUpperCase()}
                    </span>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
                        STATUS_STYLES[order.status] ?? "bg-muted text-muted-foreground"
                      )}
                    >
                      <StatusIcon size={12} />
                      {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                    </span>
                  </div>

                  {created && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {created.toLocaleDateString(locale, {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </p>
                  )}

                  <div className="mt-2 text-sm">
                    <span className="text-muted-foreground">{t("account.orders.total")}: </span>
                    <span className="font-medium">
                      {order.total.toLocaleString()} {t("common.dzd")}
                    </span>
                  </div>

                  <div className="mt-1 flex gap-4 text-xs text-muted-foreground">
                    {depositPaid > 0 && (
                      <span>
                        {t("account.orders.deposit")}: <strong className="text-foreground">{depositPaid.toLocaleString()} {t("common.dzd")}</strong>
                      </span>
                    )}
                    {balance > 0 && (
                      <span>
                        {t("account.orders.balance")}: <strong className="text-foreground">{balance.toLocaleString()} {t("common.dzd")}</strong>
                      </span>
                    )}
                  </div>

                  <p className="mt-1 text-xs text-muted-foreground">
                    {order.items.length} {order.items.length === 1 ? t("cart.item") : t("cart.items")}
                    {order.shippingMethod && ` · ${order.shippingMethod === "domicil" ? t("account.orders.homeDelivery") : t("account.orders.bureauDelivery")} ${t("account.orders.delivery")}`}
                  </p>
                </div>

                <Link
                  href={`/checkout/confirmation?orderId=${order.id}`}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <ChevronRight size={18} />
                </Link>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
