"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { collection, query, where, orderBy, getDocs } from "firebase/firestore";
import { getDb } from "@/lib/firebase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useTranslation } from "@/contexts/I18nContext";
import { Card, CardContent } from "@/components/ui";
import { Scissors, ChevronRight, Clock, CheckCircle, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CustomOrderRequest } from "@/types";

const STATUS_STYLES: Record<string, string> = {
  pending_review: "bg-amber-100 text-amber-700",
  quoted: "bg-blue-100 text-blue-700",
  awaiting_deposit: "bg-orange-100 text-orange-700",
  deposit_paid: "bg-sage-light text-sage-dark",
  in_production: "bg-dusty-rose/15 text-dusty-rose-dark",
  ready: "bg-purple-100 text-purple-700",
  shipped: "bg-purple-100 text-purple-700",
  delivered: "bg-sage-light text-sage-dark",
  declined: "bg-red-100 text-red-600",
};

const STATUS_ICON: Record<string, typeof Scissors> = {
  pending_review: Clock,
  quoted: CheckCircle,
  awaiting_deposit: Clock,
  deposit_paid: CheckCircle,
  in_production: Scissors,
  ready: CheckCircle,
  shipped: Clock,
  delivered: CheckCircle,
  declined: XCircle,
};

function formatStatus(status: string): string {
  return status
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function CustomOrderListPage() {
  const { currentUser } = useAuth();
  const { t, locale } = useTranslation();
  const [requests, setRequests] = useState<CustomOrderRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentUser) return;

    let cancelled = false;
    const load = async () => {
      try {
        const db = getDb();
        const snap = await getDocs(
          query(
            collection(db, "customOrderRequests"),
            where("userId", "==", currentUser.uid),
            orderBy("createdAt", "desc")
          )
        );
        if (!cancelled) {
          setRequests(
            snap.docs.map((d) => ({ id: d.id, ...d.data() } as CustomOrderRequest))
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

  if (requests.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 py-16 text-center">
        <Scissors size={48} className="text-muted-foreground/30" />
        <p className="text-muted-foreground">{t("account.customOrder.noOrders")}</p>
        <Link href="/custom-order" className="btn-pill btn-pill--dark text-sm">
          {t("account.customOrder.startOne")}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {requests.map((req) => {
        const StatusIcon = STATUS_ICON[req.status] ?? Clock;
        const created = req.createdAt?.toDate?.();

        return (
          <Card key={req.id}>
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold">
                      {req.requestNumber}
                    </span>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
                        STATUS_STYLES[req.status] ?? "bg-muted text-muted-foreground"
                      )}
                    >
                      <StatusIcon size={12} />
                      {formatStatus(req.status)}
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

                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                    <span>{req.itemType}</span>
                    {req.color && <span>{t("account.customOrder.color")}: {req.color}</span>}
                    {req.size && <span>{t("account.customOrder.size")}: {req.size}</span>}
                  </div>

                  {req.quotedPrice !== null && (
                    <div className="mt-2 text-sm">
                      <span className="text-muted-foreground">{t("account.customOrder.quotedPrice")}: </span>
                      <span className="font-medium">
                        {req.quotedPrice.toLocaleString()} {t("common.dzd")}
                      </span>
                      {req.depositPercentage > 0 && (
                        <span className="ml-3 text-xs text-muted-foreground">
                          {t("account.customOrder.depositStatus")}: {req.depositPaid ? t("account.customOrder.paid") : t("account.customOrder.pendingLower")} ({req.depositPercentage}%)
                        </span>
                      )}
                    </div>
                  )}

                  {req.description && (
                    <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
                      {req.description}
                    </p>
                  )}
                </div>

                <Link
                  href={`/account/custom-order/${req.id}`}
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
