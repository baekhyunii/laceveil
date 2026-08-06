"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Home,
  Building2,
  MapPin,
  Phone,
  User,
  Truck,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { collection, getDocs, addDoc, doc, getDoc, serverTimestamp } from "firebase/firestore";
import { getDb } from "@/lib/firebase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import { useTranslation } from "@/contexts/I18nContext";
import { cn } from "@/lib/utils";
import type { WilayaDelivery, Address, OrderItem } from "@/types";

/* ── Helpers ────────────────────────────────────────────────────── */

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

/* ── Forms ────────────────────────────────────────────────────────── */

interface ShippingForm {
  fullName: string;
  phone: string;
  line1: string;
  line2: string;
  wilayaNumber: number | "";
  city: string;
  postalCode: string;
}

const emptyForm: ShippingForm = {
  fullName: "",
  phone: "",
  line1: "",
  line2: "",
  wilayaNumber: "",
  city: "",
  postalCode: "",
};

/* ── Page ─────────────────────────────────────────────────────────── */

export default function CheckoutPage() {
  const router = useRouter();
  const { currentUser, userProfile } = useAuth();
  const { totals, clearCart, coupon } = useCart();
  const { t } = useTranslation();

  const [wilayas, setWilayas] = useState<WilayaDelivery[]>([]);
  const [form, setForm] = useState<ShippingForm>(emptyForm);
  const [deliveryMethod, setDeliveryMethod] = useState<"domicil" | "bureau">("domicil");
  const [selectedAddressIdx, setSelectedAddressIdx] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [whatsappNumber, setWhatsappNumber] = useState(FALLBACK_WHATSAPP);

  // Load WhatsApp number from Firestore
  useEffect(() => {
    let cancelled = false;
    fetchWhatsappNumber().then((n) => {
      if (!cancelled) setWhatsappNumber(n);
    });
    return () => { cancelled = true; };
  }, []);

  // Load wilayas
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const db = getDb();
        const snap = await getDocs(collection(db, "deliveryPrices"));
        if (cancelled) return;
        const data = snap.docs
          .map((d) => ({ id: d.id, ...d.data() } as WilayaDelivery))
          .filter((w) => w.isActive)
          .sort((a, b) => a.wilayaNumber - b.wilayaNumber);
        setWilayas(data);
      } catch {
        // silent
      }
    };
    load();
    return () => { cancelled = true; };
  }, []);

  // Auto-fill from user's saved addresses when they load
  /* eslint-disable react-hooks/set-state-in-effect -- hydrating form from async auth state */
  useEffect(() => {
    if (!userProfile?.addresses?.length || selectedAddressIdx !== null) return;
    const def = userProfile.addresses.find((a) => a.isDefault) ?? userProfile.addresses[0];
    if (def) {
      setForm({
        fullName: def.fullName,
        phone: def.phone,
        line1: def.line1,
        line2: def.line2,
        wilayaNumber: def.state ? (wilayas.find((w) => w.wilayaName === def.state)?.wilayaNumber ?? "") : "",
        city: def.city,
        postalCode: def.postalCode,
      });
      setSelectedAddressIdx(0);
    }
  }, [userProfile, wilayas, selectedAddressIdx]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const selectedWilaya = useMemo(
    () => wilayas.find((w) => w.wilayaNumber === form.wilayaNumber) ?? null,
    [wilayas, form.wilayaNumber]
  );

  const shippingCost = useMemo(() => {
    if (!selectedWilaya) return 0;
    return deliveryMethod === "domicil" ? selectedWilaya.domicilPrice : selectedWilaya.bureauPrice;
  }, [selectedWilaya, deliveryMethod]);

  const shippingDays = useMemo(() => {
    if (!selectedWilaya) return 0;
    return deliveryMethod === "domicil" ? selectedWilaya.domicilDays : selectedWilaya.bureauDays;
  }, [selectedWilaya, deliveryMethod]);

  const depositDue = totals.depositDueNow;
  const balanceDue = totals.balanceDueLater + shippingCost;

  const handleField = useCallback(
    (field: keyof ShippingForm, value: string | number) => {
      setForm((prev) => {
        const next = { ...prev, [field]: value };
        // Auto-fill postal code from wilaya
        if (field === "wilayaNumber" && typeof value === "number") {
          next.postalCode = String(value).padStart(5, "0");
          const w = wilayas.find((wl) => wl.wilayaNumber === value);
          if (w) next.city = w.wilayaName;
        }
        return next;
      });
    },
    [wilayas]
  );

  const handleAddressSelect = useCallback(
    (idx: number) => {
      const addr = userProfile?.addresses?.[idx];
      if (!addr) return;
      setSelectedAddressIdx(idx);
      const w = wilayas.find((wl) => wl.wilayaName === addr.state);
      setForm({
        fullName: addr.fullName,
        phone: addr.phone,
        line1: addr.line1,
        line2: addr.line2,
        wilayaNumber: w?.wilayaNumber ?? "",
        city: addr.city,
        postalCode: addr.postalCode,
      });
    },
    [userProfile, wilayas]
  );

  /* ── Submit ──────────────────────────────────────────────────────── */

  const handleSubmit = useCallback(async () => {
    if (totals.activeItems.length === 0) {
      setError(t("cart.empty"));
      return;
    }
    if (!form.fullName || !form.phone || !form.line1 || !form.wilayaNumber || !form.city) {
      setError(t("checkout.fillRequired"));
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const db = getDb();
      const wilaya = wilayas.find((w) => w.wilayaNumber === form.wilayaNumber);

      const shippingAddr: Address = {
        id: `addr-${Date.now()}`,
        label: "Shipping",
        fullName: form.fullName,
        phone: form.phone,
        line1: form.line1,
        line2: form.line2,
        city: form.city,
        state: wilaya?.wilayaName ?? "",
        postalCode: form.postalCode,
        country: "Algeria",
        isDefault: false,
      };

      const items: OrderItem[] = totals.activeItems.map((i) => ({
        productId: i.productId,
        productName: i.productName,
        productSlug: i.productSlug,
        productImage: i.productImage,
        price: i.price,
        quantity: i.quantity,
        selectedOptions: i.selectedOptions,
      }));

      const depositAmount = totals.depositDueNow;

      const total = totals.total + shippingCost;

      const orderData = {
        userId: currentUser?.uid ?? "guest",
        items,
        status: "pending",
        paymentStatus: depositAmount > 0 ? "partially_paid" : "pending",
        subtotal: totals.subtotal,
        discount: totals.discount,
        depositAmount,
        remainingBalance: Math.max(0, total - depositAmount),
        shippingCost,
        shippingMethod: deliveryMethod,
        shippingDays,
        total,
        currency: "DZD" as const,
        shippingAddress: shippingAddr,
        billingAddress: shippingAddr,
        couponCode: coupon?.code ?? null,
        trackingNumber: "",
        notes: "",
        paymentMethod: "bank_transfer",
        depositPaid: false,
        balancePaid: false,
        userName: form.fullName,
        userEmail: currentUser?.email ?? "",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, "orders"), orderData);
      const orderId = docRef.id;

      // Build WhatsApp message
      const lines: string[] = [];
      lines.push("*New Order — Lace & Veil*");
      lines.push(`Order ID: ${orderId}`);
      lines.push("");
      lines.push("*Items:*");
      for (const item of totals.activeItems) {
        const opts = Object.entries(item.selectedOptions)
          .map(([k, v]) => `${k}: ${v}`)
          .join(", ");
        const suffix = opts ? ` (${opts})` : "";
        lines.push(`• ${item.productName}${suffix} × ${item.quantity} — ${(item.price * item.quantity).toLocaleString()} ${t("common.dzd")}`);
      }
      lines.push("");
      lines.push(`*${t("cart.subtotal")}:* ${totals.subtotal.toLocaleString()} ${t("common.dzd")}`);
      if (totals.discount > 0) {
        lines.push(`*${t("cart.discount")} (${coupon?.code}):* -${totals.discount.toLocaleString()} ${t("common.dzd")}`);
      }
      lines.push(`*${t("checkout.shippingCost")} (${deliveryMethod === "domicil" ? t("checkout.homeDelivery") : t("checkout.bureauDelivery")}):* ${shippingCost.toLocaleString()} ${t("common.dzd")}`);
      lines.push(`*${t("checkout.total")}:* ${total.toLocaleString()} ${t("common.dzd")}`);
      lines.push("");
      if (depositAmount > 0) {
        lines.push(`*${t("checkout.depositDue")}:* ${depositAmount.toLocaleString()} ${t("common.dzd")}`);
      }
      if (balanceDue > 0) {
        lines.push(`*${t("checkout.balanceDue")}:* ${balanceDue.toLocaleString()} ${t("common.dzd")}`);
      }
      lines.push("");
      lines.push(`*${t("checkout.items")}:*`);
      lines.push(`${shippingAddr.fullName}`);
      lines.push(`${shippingAddr.line1}`);
      if (shippingAddr.line2) lines.push(`${shippingAddr.line2}`);
      lines.push(`${shippingAddr.city}, ${shippingAddr.state} ${shippingAddr.postalCode}`);
      lines.push(`Phone: ${shippingAddr.phone}`);
      lines.push("");
      lines.push(`${t("checkout.estimatedDelivery")}: ${shippingDays} ${t("checkout.businessDays")}`);

      clearCart();
      router.push(`/checkout/confirmation?orderId=${orderId}`);
    } catch {
      setError(t("checkout.failedOrder"));
      setSubmitting(false);
    }
  }, [
    totals, form, wilayas, deliveryMethod, shippingCost, shippingDays,
    balanceDue, currentUser, coupon, clearCart, router,
  ]);

  /* ── Guard: empty cart ──────────────────────────────────────────── */

  if (totals.activeItems.length === 0 && !submitting) {
    return (
      <div className="flex flex-col items-center gap-4 px-5 py-24 text-center">
        <AlertCircle size={48} className="text-muted-foreground/30" />
        <h1 className="font-serif text-2xl font-semibold">{t("checkout.emptyCart")}</h1>
        <Link href="/cart" className="btn-pill btn-pill--outline">
          {t("checkout.backToCartBtn")}
        </Link>
      </div>
    );
  }

  /* ── Render ──────────────────────────────────────────────────────── */

  return (
    <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-12">
      <Link
        href="/cart"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft size={14} className="rtl:rotate-180" />
        {t("checkout.backToCart")}
      </Link>

      <h1 className="font-serif text-2xl font-semibold sm:text-3xl">{t("checkout.title")}</h1>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_400px]">
        {/* Left: Forms */}
        <div className="space-y-8">
          {/* Saved addresses */}
          {userProfile?.addresses && userProfile.addresses.length > 0 && (
            <section>
              <h2 className="overline mb-3">{t("checkout.savedAddresses")}</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {userProfile.addresses.map((addr, i) => (
                  <button
                    key={addr.id}
                    onClick={() => handleAddressSelect(i)}
                    className={cn(
                      "rounded-lg border p-3 text-left rtl:text-right text-sm transition-all",
                      selectedAddressIdx === i
                        ? "border-dusty-rose bg-dusty-rose/5"
                        : "border-border hover:border-muted-foreground/30"
                    )}
                  >
                    <p className="font-medium">{addr.fullName}</p>
                    <p className="text-muted-foreground">{addr.line1}</p>
                    <p className="text-muted-foreground">
                      {addr.city}, {addr.state}
                    </p>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Shipping form */}
          <section className="space-y-4">
            <h2 className="overline">{t("checkout.shipping")}</h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                icon={User}
                label={t("checkout.fullName")}
                value={form.fullName}
                onChange={(v) => handleField("fullName", v)}
                required
              />
              <Field
                icon={Phone}
                label={t("checkout.phone")}
                value={form.phone}
                onChange={(v) => handleField("phone", v)}
                type="tel"
                required
              />
            </div>

            <Field
              icon={MapPin}
              label={t("checkout.addressLine1")}
              value={form.line1}
              onChange={(v) => handleField("line1", v)}
              required
            />
            <Field
              icon={MapPin}
              label={t("checkout.addressLine2")}
              value={form.line2}
              onChange={(v) => handleField("line2", v)}
            />

            <div className="grid gap-4 sm:grid-cols-3">
              {/* Wilaya select */}
              <div className="sm:col-span-1">
                <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {t("checkout.wilaya")} *
                </label>
                <select
                  value={form.wilayaNumber}
                  onChange={(e) => handleField("wilayaNumber", Number(e.target.value))}
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:border-dusty-rose focus:outline-none focus:ring-1 focus:ring-dusty-rose"
                  required
                >
                  <option value="">{t("checkout.selectWilaya")}</option>
                  {wilayas.map((w) => (
                    <option key={w.wilayaNumber} value={w.wilayaNumber}>
                      {String(w.wilayaNumber).padStart(2, "0")} — {w.wilayaName}
                    </option>
                  ))}
                </select>
              </div>
              <Field
                label={t("checkout.city")}
                value={form.city}
                onChange={(v) => handleField("city", v)}
                required
              />
              <Field
                label={t("checkout.postalCode")}
                value={form.postalCode}
                onChange={(v) => handleField("postalCode", v)}
                readOnly
              />
            </div>
          </section>

          {/* Delivery method */}
          <section className="space-y-3">
            <h2 className="overline">{t("checkout.deliveryMethod")}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <DeliveryOption
                icon={Home}
                label={t("checkout.homeDelivery")}
                price={selectedWilaya?.domicilPrice ?? 0}
                days={selectedWilaya?.domicilDays ?? 0}
                active={deliveryMethod === "domicil"}
                disabled={!selectedWilaya}
                onClick={() => setDeliveryMethod("domicil")}
              />
              <DeliveryOption
                icon={Building2}
                label={t("checkout.bureauDelivery")}
                price={selectedWilaya?.bureauPrice ?? 0}
                days={selectedWilaya?.bureauDays ?? 0}
                active={deliveryMethod === "bureau"}
                disabled={!selectedWilaya}
                onClick={() => setDeliveryMethod("bureau")}
              />
            </div>
            {selectedWilaya && (
              <p className="text-xs text-muted-foreground">
                {t("checkout.estimatedDelivery")}: <strong>{shippingDays} {t("checkout.businessDays")}</strong> to{" "}
                {selectedWilaya.wilayaName}
              </p>
            )}
          </section>
        </div>

        {/* Right: Order Summary */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-lg border border-border bg-background p-5">
            <h2 className="font-serif text-lg font-semibold">{t("cart.orderSummary")}</h2>

            {/* Items preview */}
            <div className="mt-4 max-h-48 space-y-3 overflow-y-auto">
              {totals.activeItems.map((item) => (
                <div key={item.id} className="flex gap-3 text-sm">
                  <div className="h-12 w-12 flex-shrink-0 overflow-hidden rounded bg-muted">
                    {item.productImage ? (
                      <img src={item.productImage} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground/30">
                        {item.productName[0]}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{item.productName}</p>
                    <p className="text-xs text-muted-foreground">{t("checkout.qty")}: {item.quantity}</p>
                  </div>
                  <span className="whitespace-nowrap font-medium">
                    {(item.price * item.quantity).toLocaleString()} {t("common.dzd")}
                  </span>
                </div>
              ))}
            </div>

            {/* Totals */}
            <div className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
              <Row label={t("cart.subtotal")} value={`${totals.subtotal.toLocaleString()} ${t("common.dzd")}`} />
              {totals.discount > 0 && (
                <Row
                  label={`${t("cart.discount")} (${coupon?.code})`}
                  value={`-${totals.discount.toLocaleString()} ${t("common.dzd")}`}
                  valueClass="text-sage-dark"
                />
              )}
              <Row
                label={`${t("checkout.shippingCost")} (${deliveryMethod === "domicil" ? t("checkout.homeDelivery") : t("checkout.bureauDelivery")})`}
                value={selectedWilaya ? `${shippingCost.toLocaleString()} ${t("common.dzd")}` : "—"}
              />

              <div className="border-t border-border pt-2">
                {depositDue > 0 && (
                  <Row
                    label={t("checkout.depositDue")}
                    value={`${depositDue.toLocaleString()} ${t("common.dzd")}`}
                    bold
                  />
                )}
                <Row
                  label={t("checkout.balanceDue")}
                  value={`${balanceDue.toLocaleString()} ${t("common.dzd")}`}
                  valueClass="text-muted-foreground"
                />
              </div>

              <div className="border-t border-border pt-2">
                <div className="flex justify-between font-semibold">
                  <span>{t("checkout.total")}</span>
                  <span className="font-serif text-lg">
                    {(totals.total + shippingCost).toLocaleString()} {t("common.dzd")}
                  </span>
                </div>
              </div>
            </div>

            {error && (
              <p className="mt-3 flex items-center gap-1.5 text-sm text-red-500">
                <AlertCircle size={14} />
                {error}
              </p>
            )}

            <button
              onClick={handleSubmit}
              disabled={submitting || !selectedWilaya}
              className="btn-pill btn-pill--dark mt-5 flex w-full justify-center gap-2 disabled:opacity-40"
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  {t("checkout.placing")}
                </>
              ) : (
                <>
                  <Truck size={16} />
                  {t("checkout.placeOrder")}
                </>
              )}
            </button>

            <p className="mt-3 text-center text-xs text-muted-foreground">
              {t("checkout.whatsappRedirect")}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Sub-components ───────────────────────────────────────────────── */

function Field({
  icon: Icon,
  label,
  value,
  onChange,
  type = "text",
  required = false,
  readOnly = false,
}: {
  icon?: React.ComponentType<{ size?: number; className?: string }>;
  label: string;
  value: string;
  onChange?: (v: string) => void;
  type?: string;
  required?: boolean;
  readOnly?: boolean;
}) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </label>
      <div className="relative">
        {Icon && (
          <Icon
            size={16}
            className="absolute ltr:left-3 rtl:right-3 top-1/2 -translate-y-1/2 text-muted-foreground/50"
          />
        )}
        <input
          type={type}
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
          readOnly={readOnly}
          required={required}
          className={cn(
            "w-full rounded-md border border-border bg-background py-2 text-sm placeholder:text-muted-foreground focus:border-dusty-rose focus:outline-none focus:ring-1 focus:ring-dusty-rose",
            Icon ? "ltr:pl-9 ltr:pr-3 rtl:pr-9 rtl:pl-3" : "px-3",
            readOnly && "bg-muted/50"
          )}
        />
      </div>
    </div>
  );
}

function DeliveryOption({
  icon: Icon,
  label,
  price,
  days,
  active,
  disabled,
  onClick,
}: {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  label: string;
  price: number;
  days: number;
  active: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  const { t } = useTranslation();
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex items-center gap-3 rounded-lg border p-4 text-left rtl:text-right transition-all",
        active
          ? "border-dusty-rose bg-dusty-rose/5"
          : "border-border hover:border-muted-foreground/30",
        disabled && "opacity-40"
      )}
    >
      <Icon size={20} className={active ? "text-dusty-rose-dark" : "text-muted-foreground"} />
      <div>
        <p className="text-sm font-semibold">{label}</p>
        <p className="text-xs text-muted-foreground">
          {price.toLocaleString()} {t("common.dzd")} · {days} {days === 1 ? t("common.day") : t("common.days")}
        </p>
      </div>
    </button>
  );
}

function Row({
  label,
  value,
  bold = false,
  valueClass = "",
}: {
  label: string;
  value: string;
  bold?: boolean;
  valueClass?: string;
}) {
  return (
    <div className="flex justify-between">
      <span className={cn("text-muted-foreground", bold && "font-medium text-foreground")}>
        {label}
      </span>
      <span className={cn("font-medium", valueClass)}>{value}</span>
    </div>
  );
}
