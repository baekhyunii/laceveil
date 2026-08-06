"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { collection, query, where, orderBy, getDocs } from "firebase/firestore";
import { getDb } from "@/lib/firebase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useTranslation } from "@/contexts/I18nContext";
import { Card, CardContent } from "@/components/ui";
import { ShoppingBag, ChevronRight, Clock, CheckCircle, XCircle, Scissors, Truck, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SurCommandeOrder, SurCommandeStatus } from "@/types";

const STATUS_STYLES: Record<string, string> = {
  new: "bg-amber-100 text-amber-700",
  confirmed: "bg-blue-100 text-blue-700",
  deposit_paid: "bg-indigo-100 text-indigo-700",
  in_production: "bg-orange-100 text-orange-700",
  ready: "bg-emerald-100 text-emerald-700",
  shipped: "bg-purple-100 text-purple-700",
  delivered: "bg-sage-light text-sage-dark",
  cancelled: "bg-red-100 text-red-600",
};

const STATUS_ICONS: Record<string, typeof Clock> = {
  new: Clock,
  confirmed: CheckCircle,
  deposit_paid: CheckCircle,
  in_production: Scissors,
  ready: CheckCircle,
  shipped: Truck,
  delivered: CheckCircle,
  cancelled: XCircle,
};

function formatStatus(status: string): string {
  return status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function SurCommandeListPage() {
  const { currentUser } = useAuth();
  const { t, locale } = useTranslation();
  const [orders, setOrders] = useState<SurCommandeOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentUser) return;
    let cancelled = false;
    const load = async () => {
      try {
        const db = getDb();
        const snap = await getDocs(
          query(
            collection(db, "surCommandeOrders"),
            where("userId", "==", currentUser.uid),
            orderBy("createdAt", "desc")
          )
        );
        if (!cancelled) {
          setOrders(snap.docs.map((d) => ({ id: d.id, ...d.data() } as SurCommandeOrder)));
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
        <ShoppingBag size={48} className="text-muted-foreground/30" />
        <p className="text-muted-foreground">{t("sur-commande.noOrders")}</p>
        <Link href="/products" className="btn-pill btn-pill--dark text-sm">
          {t("sur-commande.startBrowsing")}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {orders.map((order) => {
        const StatusIcon = STATUS_ICONS[order.status] ?? Clock;
        const created = order.createdAt?.toDate?.();

        return (
          <Card key={order.id}>
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold">
                      {order.orderNumber}
                    </span>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
                        STATUS_STYLES[order.status] ?? "bg-muted text-muted-foreground"
                      )}
                    >
                      <StatusIcon size={12} />
                      {t(`sur-commande.status_${order.status}`)}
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

                  <div className="mt-2 flex items-center gap-3">
                    {order.productImage && (
                      <img
                        src={order.productImage}
                        alt={order.productName}
                        className="h-10 w-10 rounded-md object-cover bg-muted"
                      />
                    )}
                    <div className="text-sm">
                      <p className="font-medium">{order.productName}</p>
                      <p className="text-muted-foreground">
                        {order.productPrice.toLocaleString()} {t("common.dzd")}
                      </p>
                    </div>
                  </div>
                </div>

                <Link
                  href={`/account/sur-commande/${order.id}`}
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
