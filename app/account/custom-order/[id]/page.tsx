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
  ExternalLink,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { CustomOrderRequest, CustomOrderStatus } from "@/types";

interface SocialSettings {
  whatsapp: string;
  instagram: string;
  tiktok: string;
}

/* ── Timeline stepper ─────────────────────────────────────────────── */

function getTimelineSteps(t: (key: string) => string) {
  return [
    { status: "pending_review" as CustomOrderStatus, label: t("customOrder.steps.describe.title"), icon: Clock },
    { status: "quoted" as CustomOrderStatus, label: t("customOrder.steps.quote.title"), icon: CheckCircle },
    { status: "deposit_paid" as CustomOrderStatus, label: t("customOrder.steps.deposit.title"), icon: CheckCircle },
    { status: "in_production" as CustomOrderStatus, label: t("customOrder.steps.make.title"), icon: Scissors },
    { status: "ready" as CustomOrderStatus, label: t("customOrder.steps.make.title"), icon: CheckCircle },
    { status: "shipped" as CustomOrderStatus, label: t("customOrder.steps.delivery.title"), icon: Truck },
    { status: "delivered" as CustomOrderStatus, label: t("customOrder.steps.delivery.title"), icon: CheckCircle },
  ];
}

function getActiveIndex(status: CustomOrderStatus, steps: ReturnType<typeof getTimelineSteps>): number {
  if (status === "declined") return -1;
  const idx = steps.findIndex((s: { status: CustomOrderStatus }) => s.status === status);
  return idx >= 0 ? idx : 0;
}

function formatStatus(status: string): string {
  return status
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/* ── Page ─────────────────────────────────────────────────────────── */

export default function CustomOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { currentUser } = useAuth();
  const { t, locale } = useTranslation();
  const router = useRouter();
  const timelineSteps = getTimelineSteps(t);
  const [request, setRequest] = useState<CustomOrderRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [social, setSocial] = useState<SocialSettings>({ whatsapp: "", instagram: "", tiktok: "" });

  useEffect(() => {
    if (!currentUser || !id) return;

    const db = getDb();
    const unsub = onSnapshot(
      doc(db, "customOrderRequests", id),
      (snap) => {
        if (!snap.exists()) {
          router.push("/account/custom-order");
          return;
        }
        const data = { id: snap.id, ...snap.data() } as CustomOrderRequest;
        if (data.userId !== currentUser.uid) {
          router.push("/account/custom-order");
          return;
        }
        setRequest(data);
        setLoading(false);
      },
      () => {
        setLoading(false);
      }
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

  if (!request) return null;

  const activeIdx = getActiveIndex(request.status, timelineSteps);
  const isDeclined = request.status === "declined";
  const created = request.createdAt?.toDate?.();
  const updated = request.updatedAt?.toDate?.();
  const depositNow = request.quotedPrice
    ? Math.round((request.quotedPrice * request.depositPercentage) / 100)
    : null;

  return (
    <div className="mx-auto max-w-2xl px-5 py-8 sm:px-8 sm:py-12">
      <Link
        href="/account/custom-order"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft size={14} />
        {t("account.customOrder.title")}
      </Link>

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold">
            {request.requestNumber}
          </h1>
          {created && (
            <p className="mt-1 text-sm text-muted-foreground">
              {t("common.submit")}{" "}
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
            isDeclined
              ? "bg-red-100 text-red-600"
              : activeIdx >= timelineSteps.length - 1
                ? "bg-sage-light text-sage-dark"
                : "bg-dusty-rose/15 text-dusty-rose-dark"
          )}
        >
          {isDeclined ? <XCircle size={12} /> : <CheckCircle size={12} />}
          {formatStatus(request.status)}
        </span>
      </div>

      {/* Timeline */}
      {!isDeclined && (
        <Card className="mt-6">
          <CardContent className="p-5">
              <h2 className="mb-4 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {t("customOrder.stepsTitle")}
              </h2>
            <div className="relative">
              {/* Line */}
              <div className="absolute left-[14px] top-4 h-[calc(100%-32px)] w-0.5 bg-border" />

              <div className="space-y-6">
                {timelineSteps.map((step: { status: CustomOrderStatus; label: string; icon: React.ComponentType<{ size?: number; className?: string }> }, i: number) => {
                  const Icon = step.icon;
                  const reached = i <= activeIdx;
                  const current = i === activeIdx;
                  return (
                    <div key={step.status} className="relative flex items-center gap-3">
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
                        {step.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Declined notice */}
      {isDeclined && request.adminNotes && (
        <Card className="mt-6 border-red-200 bg-red-50/50">
          <CardContent className="p-5">
            <h2 className="mb-2 text-sm font-semibold text-red-700">
              {t("account.customOrder.declined")}
            </h2>
            <p className="text-sm text-red-600">{request.adminNotes}</p>
          </CardContent>
        </Card>
      )}

      {/* Details */}
      <Card className="mt-6">
        <CardContent className="space-y-4 p-5 text-sm">
          <h2 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {t("common.details")}
          </h2>

          <Row label={t("common.details")} value={request.itemType} />
          {request.color && <Row label={t("account.customOrder.color")} value={request.color} />}
          {request.size && <Row label={t("account.customOrder.size")} value={request.size} />}
          {request.embroideryText && (
            <Row label={t("account.customOrder.embroidery")} value={request.embroideryText} />
          )}

          <div className="pt-2">
            <span className="text-xs text-muted-foreground">{t("account.customOrder.description")}</span>
            <p className="mt-1 whitespace-pre-line text-sm">{request.description}</p>
          </div>

          {request.referenceImages.length > 0 && (
            <div className="pt-2">
              <span className="text-xs text-muted-foreground">{t("account.customOrder.referenceImages")}</span>
              <div className="mt-2 flex flex-wrap gap-2">
                {request.referenceImages.map((url, i) => (
                  <div
                    key={i}
                    className="h-20 w-20 overflow-hidden rounded-md bg-muted"
                  >
                    <img
                      src={url}
                      alt={`${t("account.customOrder.reference")} ${i + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Contact & Quote */}
      <Card className="mt-6">
        <CardContent className="space-y-3 p-5 text-sm">
          <h2 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {t("account.customOrder.contactQuote")}
          </h2>
          <Row
            label={t("account.customOrder.contactMethod")}
            value={`${request.contactMethod.charAt(0).toUpperCase() + request.contactMethod.slice(1)} — ${request.contactPhone}`}
          />
          <Row label={t("account.login.email")} value={request.userEmail} />

          {request.quotedPrice !== null && (
            <>
              <div className="border-t border-border pt-3">
                <Row
                  label={t("account.customOrder.quotedPrice")}
                  value={`${request.quotedPrice.toLocaleString()} ${t("common.dzd")}`}
                />
              </div>
              {depositNow !== null && (
                <>
                  <Row
                    label={`${t("account.customOrder.depositNow")} (${request.depositPercentage}%)`}
                    value={`${depositNow.toLocaleString()} ${t("common.dzd")}`}
                  />
                  <Row
                    label={t("products.balanceOnDelivery")}
                    value={`${(request.quotedPrice - depositNow).toLocaleString()} ${t("common.dzd")}`}
                  />
                </>
              )}
              <div className="pt-1 text-xs text-muted-foreground">
                {t("account.customOrder.depositStatus")}{" "}
                <span className={request.depositPaid ? "font-medium text-sage-dark" : "font-medium text-amber-600"}>
                  {request.depositPaid ? t("account.customOrder.paid") : t("account.customOrder.pendingLower")}
                </span>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Admin notes (when quoted) */}
      {request.adminNotes && request.status !== "declined" && (
        <Card className="mt-6">
          <CardContent className="p-5">
            <h2 className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {t("account.customOrder.noteFromUs")}
            </h2>
            <p className="whitespace-pre-line text-sm">{request.adminNotes}</p>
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

      {/* CTA for awaiting_deposit */}
      {request.status === "awaiting_deposit" && social.whatsapp && (
        <div className="mt-6 text-center">
          <p className="mb-3 text-sm text-muted-foreground">
            {t("account.customOrder.contactUsDeposit")}
          </p>
          <a
            href={`https://wa.me/${social.whatsapp}?text=${encodeURIComponent(
              `${t("account.customOrder.whatsappDeposit")} ${request.requestNumber}.`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-pill btn-pill--dark inline-block"
          >
            {t("account.customOrder.contactWhatsApp")}
          </a>
        </div>
      )}

      {/* Social media contact buttons when order is approved */}
      {["in_production", "ready", "shipped", "delivered"].includes(request.status) && (
        <Card className="mt-6">
          <CardContent className="p-5 text-center">
            <h2 className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {t("account.customOrder.contactQuote")}
            </h2>
            <p className="mb-4 text-sm text-muted-foreground">
              {request.status === "in_production"
                ? "Your order is being crafted! Contact us for updates."
                : request.status === "ready"
                  ? "Your order is ready! Let's arrange delivery."
                  : request.status === "shipped"
                    ? "Your order is on its way!"
                    : "Order delivered! Thank you for choosing us."}
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              {social.whatsapp && (
                <a
                  href={`https://wa.me/${social.whatsapp}?text=${encodeURIComponent(
                    `Hi! I'm checking on my custom order ${request.requestNumber}.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-green-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-600 transition-colors"
                >
                  <MessageCircle size={16} />
                  WhatsApp
                </a>
              )}
              {social.instagram && (
                <a
                  href={social.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 transition-opacity"
                >
                  <ExternalLink size={16} />
                  Instagram
                </a>
              )}
              {social.tiktok && (
                <a
                  href={social.tiktok}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-black px-5 py-2.5 text-sm font-semibold text-white hover:bg-gray-800 transition-colors"
                >
                  <ExternalLink size={16} />
                  TikTok
                </a>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

/* ── Helper ───────────────────────────────────────────────────────── */

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  );
}
