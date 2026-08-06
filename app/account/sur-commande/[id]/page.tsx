"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { doc, onSnapshot, getDoc } from "firebase/firestore";
import { getDb } from "@/lib/firebase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useTranslation } from "@/contexts/I18nContext";
import { Card, CardContent } from "@/components/ui";
import {
  ArrowLeft,
  Clock,
  CheckCircle,
  XCircle,
  Scissors,
  Truck,
  Loader2,
  MessageCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { SurCommandeOrder, SurCommandeStatus } from "@/types";

interface SocialSettings {
  whatsapp: string;
  instagram: string;
  tiktok: string;
}

const TIMELINE_STEPS: SurCommandeStatus[] = [
  "new",
  "confirmed",
  "deposit_paid",
  "in_production",
  "ready",
  "shipped",
  "delivered",
];

const STEP_ICONS: Record<SurCommandeStatus, typeof Clock> = {
  new: Clock,
  confirmed: CheckCircle,
  deposit_paid: CheckCircle,
  in_production: Scissors,
  ready: CheckCircle,
  shipped: Truck,
  delivered: CheckCircle,
  cancelled: XCircle,
};

function getActiveIndex(status: SurCommandeStatus): number {
  if (status === "cancelled") return -1;
  const idx = TIMELINE_STEPS.indexOf(status);
  return idx >= 0 ? idx : 0;
}

export default function SurCommandeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { currentUser } = useAuth();
  const { t, locale } = useTranslation();
  const router = useRouter();
  const [order, setOrder] = useState<SurCommandeOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [social, setSocial] = useState<SocialSettings>({ whatsapp: "", instagram: "", tiktok: "" });

  useEffect(() => {
    if (!currentUser || !id) return;
    const db = getDb();
    const unsub = onSnapshot(
      doc(db, "surCommandeOrders", id),
      (snap) => {
        if (!snap.exists()) {
          router.push("/account/sur-commande");
          return;
        }
        const data = { id: snap.id, ...snap.data() } as SurCommandeOrder;
        if (data.userId !== currentUser.uid) {
          router.push("/account/sur-commande");
          return;
        }
        setOrder(data);
        setLoading(false);
      },
      () => setLoading(false)
    );
    return () => unsub();
  }, [id, currentUser, router]);

  useEffect(() => {
    const loadSocial = async () => {
      try {
        const db = getDb();
        const snap = await getDoc(doc(db, "settings", "site"));
        if (snap.exists()) {
          const d = snap.data();
          setSocial({
            whatsapp: d.whatsapp || "",
            instagram: d.instagram || "",
            tiktok: d.tiktok || "",
          });
        }
      } catch { /* silent */ }
    };
    loadSocial();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={24} className="animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!order) return null;

  const activeIdx = getActiveIndex(order.status);
  const isCancelled = order.status === "cancelled";
  const created = order.createdAt?.toDate?.();
  const updated = order.updatedAt?.toDate?.();

  return (
    <div className="mx-auto max-w-2xl px-5 py-8 sm:px-8 sm:py-12">
      <Link
        href="/account/sur-commande"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft size={14} />
        {t("sur-commande.title")}
      </Link>

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold">
            {order.orderNumber}
          </h1>
          {created && (
            <p className="mt-1 text-sm text-muted-foreground">
              {t("sur-commande.placedOn")}{" "}
              {created.toLocaleDateString(locale, {
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </p>
          )}
        </div>
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium",
            isCancelled
              ? "bg-red-100 text-red-600"
              : activeIdx >= TIMELINE_STEPS.length - 1
                ? "bg-sage-light text-sage-dark"
                : "bg-dusty-rose/15 text-dusty-rose-dark"
          )}
        >
          {isCancelled ? <XCircle size={12} /> : <CheckCircle size={12} />}
          {t(`sur-commande.status_${order.status}`)}
        </span>
      </div>

      {/* Product info */}
      <Card className="mt-6">
        <CardContent className="flex items-center gap-4 p-5">
          {order.productImage && (
            <img
              src={order.productImage}
              alt={order.productName}
              className="h-16 w-16 rounded-lg object-cover bg-muted"
            />
          )}
          <div>
            <h3 className="font-medium">{order.productName}</h3>
            <p className="text-sm text-muted-foreground">
              {order.productPrice.toLocaleString()} {t("common.dzd")}
            </p>
            <Link
              href={`/product/${order.productSlug}`}
              className="text-xs text-dusty-rose-dark underline"
            >
              {t("products.description")}
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* Timeline */}
      {!isCancelled && (
        <Card className="mt-6">
          <CardContent className="p-5">
            <h2 className="mb-4 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {t("sur-commande.productionTimeline")}
            </h2>
            <div className="relative">
              <div className="absolute left-[14px] top-4 h-[calc(100%-32px)] w-0.5 bg-border" />
              <div className="space-y-6">
                {TIMELINE_STEPS.map((step, i) => {
                  const Icon = STEP_ICONS[step];
                  const reached = i <= activeIdx;
                  const current = i === activeIdx;
                  return (
                    <div key={step} className="relative flex items-center gap-3">
                      <div
                        className={cn(
                          "relative z-10 flex h-7 w-7 items-center justify-center rounded-full text-xs transition-colors",
                          reached
                            ? "bg-dusty-rose text-white"
                            : "bg-muted text-muted-foreground"
                        )}
                      >
                        {reached ? <Icon size={14} /> : i + 1}
                      </div>
                      <span
                        className={cn(
                          "text-sm",
                          current ? "font-semibold" : reached ? "text-foreground" : "text-muted-foreground"
                        )}
                      >
                        {t(`sur-commande.status_${step}`)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Cancelled notice */}
      {isCancelled && order.adminNotes && (
        <Card className="mt-6 border-red-200 bg-red-50/50">
          <CardContent className="p-5">
            <h2 className="mb-2 text-sm font-semibold text-red-700">
              {t("sur-commande.status_cancelled")}
            </h2>
            <p className="text-sm text-red-600">{order.adminNotes}</p>
          </CardContent>
        </Card>
      )}

      {/* Details */}
      <Card className="mt-6">
        <CardContent className="space-y-4 p-5 text-sm">
          <h2 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {t("common.details")}
          </h2>

          {Object.entries(order.selectedOptions).map(([key, val]) => (
            val && (
              <div key={key} className="flex justify-between gap-4">
                <span className="text-muted-foreground">{key}</span>
                <span className="text-right font-medium">{val}</span>
              </div>
            )
          ))}

          {order.specialInstructions && (
            <div className="pt-2">
              <span className="text-xs text-muted-foreground">{t("sur-commande.specialInstructions")}</span>
              <p className="mt-1 whitespace-pre-line text-sm">{order.specialInstructions}</p>
            </div>
          )}

          <div className="border-t border-border pt-3">
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">{t("product.depositBreakdown")}</span>
              <span className="text-right font-medium">
                {order.depositAmount.toLocaleString()} {t("common.dzd")}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">{t("product.balanceOnDelivery")}</span>
              <span className="text-right font-medium">
                {order.remainingBalance.toLocaleString()} {t("common.dzd")}
              </span>
            </div>
            <div className="flex justify-between gap-4 pt-1">
              <span className="text-muted-foreground">{t("account.customOrder.depositStatus")}</span>
              <span className={cn(
                "text-right font-medium",
                order.depositPaid ? "text-sage-dark" : "text-amber-600"
              )}>
                {order.depositPaid ? t("account.customOrder.paid") : t("account.customOrder.pendingLower")}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Timeline events */}
      {order.timeline && order.timeline.length > 0 && (
        <Card className="mt-6">
          <CardContent className="p-5">
            <h2 className="mb-3 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {t("customOrder.stepsTitle")}
            </h2>
            <div className="space-y-3">
              {order.timeline.map((event, idx) => (
                <div key={idx} className="border-l-2 border-dusty-rose pl-3 pb-2">
                  <p className="text-sm font-medium">{event.title}</p>
                  {event.description && (
                    <p className="text-xs text-muted-foreground">{event.description}</p>
                  )}
                  {event.date && (
                    <p className="text-[10px] text-muted-foreground/60">{event.date}</p>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Admin notes */}
      {order.adminNotes && !isCancelled && (
        <Card className="mt-6">
          <CardContent className="p-5">
            <h2 className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {t("account.customOrder.noteFromUs")}
            </h2>
            <p className="whitespace-pre-line text-sm">{order.adminNotes}</p>
          </CardContent>
        </Card>
      )}

      {/* Updated timestamp */}
      {updated && (
        <p className="mt-6 text-center text-xs text-muted-foreground">
          {t("account.customOrder.lastUpdated")}{" "}
          {updated.toLocaleDateString(locale, {
            month: "long",
            day: "numeric",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}
        </p>
      )}

      {/* WhatsApp contact */}
      {social.whatsapp && !isCancelled && (
        <div className="mt-6 text-center">
          <a
            href={`https://wa.me/${social.whatsapp}?text=${encodeURIComponent(
              `Bonjour! J'ai une question concernant ma commande ${order.orderNumber}.`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-pill btn-pill--dark inline-flex items-center gap-2"
          >
            <MessageCircle size={16} />
            {t("account.customOrder.contactWhatsApp")}
          </a>
        </div>
      )}
    </div>
  );
}
