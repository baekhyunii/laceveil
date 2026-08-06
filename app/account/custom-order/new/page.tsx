"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { collection, addDoc, serverTimestamp, doc, getDoc } from "firebase/firestore";
import { getDb, getStorageInstance } from "@/lib/firebase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useTranslation } from "@/contexts/I18nContext";
import { Card, CardContent } from "@/components/ui";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Upload,
  X,
  Loader2,
  Sparkles,
  MessageCircle,
  ExternalLink,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface SocialSettings {
  whatsapp: string;
  instagram: string;
  tiktok: string;
}

/* ── Constants ────────────────────────────────────────────────────── */

function getItemTypes(t: (key: string) => string) {
  return [
    t("customOrder.types.collar"),
    t("customOrder.types.cuff"),
    t("customOrder.types.bag"),
    t("customOrder.types.belt"),
    t("customOrder.types.hairAccessory"),
    t("customOrder.types.dress"),
    t("customOrder.types.set"),
    t("customOrder.types.other"),
  ];
}

const SIZES = ["XS", "S", "M", "L", "XL", "XXL"];

function getSteps(t: (key: string) => string) {
  return [
    t("customOrder.steps.describe.title"),
    t("products.specifications"),
    t("products.description"),
    t("nav.contact"),
    t("common.details"),
  ];
}

/* ── Page ─────────────────────────────────────────────────────────── */

export default function NewCustomOrderPage() {
  const router = useRouter();
  const { currentUser, userProfile } = useAuth();
  const { t } = useTranslation();
  const fileRef = useRef<HTMLInputElement>(null);

  const steps = getSteps(t);
  const itemTypes = getItemTypes(t);
  const [step, setStep] = useState(0);
  const [itemType, setItemType] = useState("");
  const [color, setColor] = useState("");
  const [size, setSize] = useState("");
  const [embroideryText, setEmbroideryText] = useState("");
  const [description, setDescription] = useState("");
  const [refImages, setRefImages] = useState<File[]>([]);
  const [refPreviews, setRefPreviews] = useState<string[]>([]);
  const [contactMethod, setContactMethod] = useState<"phone" | "email" | "whatsapp">("whatsapp");
  const [contactPhone, setContactPhone] = useState(userProfile?.phone ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [social, setSocial] = useState<SocialSettings>({ whatsapp: "", instagram: "", tiktok: "" });
  const [submitted, setSubmitted] = useState(false);
  const [requestNumber, setRequestNumber] = useState("");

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

  const handleImageAdd = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setRefImages((prev) => [...prev, ...files].slice(0, 5));
    const newPreviews = files.map((f) => URL.createObjectURL(f));
    setRefPreviews((prev) => [...prev, ...newPreviews].slice(0, 5));
  }, []);

  const removeImage = useCallback((idx: number) => {
    setRefImages((prev) => prev.filter((_, i) => i !== idx));
    setRefPreviews((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  const handleSubmit = useCallback(async () => {
    if (!currentUser) {
      router.push("/account/login?redirect=/account/custom-order/new");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const db = getDb();
      const storage = getStorageInstance();

      // Upload reference images
      const imageUrls: string[] = [];
      for (const file of refImages) {
        const storageRef = ref(storage, `custom-orders/${currentUser.uid}/${Date.now()}-${file.name}`);
        const compressed = await compressImage(file);
        await uploadBytes(storageRef, compressed);
        const url = await getDownloadURL(storageRef);
        imageUrls.push(url);
      }

      // Generate request number
      const requestNumber = `CO-${Date.now().toString(36).toUpperCase().slice(-6)}`;

      const docRef = await addDoc(collection(db, "customOrderRequests"), {
        requestNumber,
        userId: currentUser.uid,
        userName: userProfile?.displayName ?? currentUser.displayName ?? "Customer",
        userEmail: userProfile?.email ?? currentUser.email ?? "",
        itemType,
        color,
        size,
        embroideryText,
        description,
        referenceImages: imageUrls,
        contactMethod,
        contactPhone,
        status: "pending_review",
        quotedPrice: null,
        depositPercentage: 50,
        depositPaid: false,
        adminNotes: "",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setSubmitting(false);
      setRequestNumber(requestNumber);
      setSubmitted(true);

      const waNumber = (social.whatsapp || "").replace(/[^0-9]/g, "");
      if (waNumber) {
        const waMessage = [
          "Hello! I just submitted a custom order and would like to confirm it.",
          "",
          `Order #: ${requestNumber}`,
          itemType ? `Item: ${itemType}` : "",
          color ? `Color: ${color}` : "",
          size ? `Size: ${size}` : "",
          contactPhone ? `Phone: ${contactPhone}` : "",
        ].filter(Boolean).join("\n");
        window.open(
          `https://wa.me/${waNumber}?text=${encodeURIComponent(waMessage)}`,
          "_blank"
        );
      }
    } catch {
      setError(t("customOrder.errorSubmit"));
      setSubmitting(false);
    }
  }, [
    currentUser, userProfile, itemType, color, size, embroideryText,
    description, refImages, contactMethod, contactPhone, social, router,
  ]);

  const canNext = () => {
    if (step === 0) return !!itemType;
    if (step === 1) return !!color || !!size;
    if (step === 2) return description.trim().length > 10;
    if (step === 3) return !!contactPhone;
    return true;
  };

  return (
    <div className="mx-auto max-w-2xl px-5 py-8 sm:px-8 sm:py-12">
      {submitted ? (
        <div className="text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-sage/20">
            <Check size={32} className="text-sage-dark" />
          </div>
          <h1 className="mt-4 font-serif text-2xl font-semibold sm:text-3xl">
            {t("customOrder.thankYou") || "Thank You!"}
          </h1>
          <p className="mt-2 text-muted-foreground">
            Your custom order has been submitted. We'll review it and get back to you soon!
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Follow us on social media for updates and behind-the-scenes content!
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-4">
            {social.whatsapp && (
              <a
                href={`https://wa.me/${social.whatsapp.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
                  requestNumber
                    ? `Hello! I just submitted custom order ${requestNumber} and would like to confirm it.`
                    : "Hello! I just submitted a custom order and would like to confirm it."
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-green-500 px-6 py-3 text-sm font-semibold text-white hover:bg-green-600 transition-colors"
              >
                <MessageCircle size={18} />
                Chat on WhatsApp
              </a>
            )}
            {social.instagram && (
              <a
                href={social.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 px-6 py-3 text-sm font-semibold text-white hover:opacity-90 transition-opacity"
              >
                <ExternalLink size={18} />
                Follow on Instagram
              </a>
            )}
            {social.tiktok && (
              <a
                href={social.tiktok}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-black px-6 py-3 text-sm font-semibold text-white hover:bg-gray-800 transition-colors"
              >
                <ExternalLink size={18} />
                Follow on TikTok
              </a>
            )}
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link href={`/account/custom-order`} className="btn-pill btn-pill--dark text-sm">
              View My Custom Orders
            </Link>
            <Link href="/products" className="btn-pill btn-pill--outline text-sm">
              {t("cart.continueShopping")}
            </Link>
          </div>
        </div>
      ) : (
      <>
      <Link
        href="/account/custom-order"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft size={14} />
        {t("account.customOrder.title")}
      </Link>

      <h1 className="font-serif text-2xl font-semibold sm:text-3xl">
        {t("account.customOrder.newOrder")}
      </h1>

      {/* Step indicator */}
      <div className="mt-6 flex items-center gap-1 overflow-x-auto">
        {steps.map((label, i) => (
          <div key={label} className="flex items-center gap-1">
            <div
              className={cn(
                "flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-colors",
                i < step
                  ? "bg-sage text-white"
                  : i === step
                    ? "bg-dusty-rose text-white"
                    : "bg-muted text-muted-foreground"
              )}
            >
              {i < step ? <Check size={14} /> : i + 1}
            </div>
            <span className={cn("text-xs", i === step ? "font-medium" : "text-muted-foreground")}>
              {label}
            </span>
            {i < steps.length - 1 && <div className="mx-1 h-px w-4 bg-border" />}
          </div>
        ))}
      </div>

      {/* Step content */}
      <Card className="mt-6">
        <CardContent className="p-6">
          {step === 0 && (
            <div className="space-y-4">
              <h2 className="font-serif text-lg font-semibold">{t("customOrder.title")}</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {itemTypes.map((type) => (
                  <button
                    key={type}
                    onClick={() => setItemType(type)}
                    className={cn(
                      "rounded-lg border p-3 text-center text-sm font-medium transition-all",
                      itemType === type
                        ? "border-dusty-rose bg-dusty-rose/10 text-dusty-rose-dark"
                        : "border-border text-muted-foreground hover:border-muted-foreground/30"
                    )}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-6">
              <h2 className="font-serif text-lg font-semibold">{t("products.specifications")}</h2>

              <div>
                <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {t("account.customOrder.color")}
                </label>
                <input
                  type="text"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  placeholder={t("customOrder.placeholders.color")}
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:border-dusty-rose focus:outline-none focus:ring-1 focus:ring-dusty-rose"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {t("account.customOrder.size")}
                </label>
                <div className="flex flex-wrap gap-2">
                  {SIZES.map((s) => (
                    <button
                      key={s}
                      onClick={() => setSize(s)}
                      className={cn(
                        "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                        size === s
                          ? "border-dusty-rose bg-dusty-rose/10 text-dusty-rose-dark"
                          : "border-border text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {t("account.customOrder.embroidery")}
                </label>
                <input
                  type="text"
                  value={embroideryText}
                  onChange={(e) => setEmbroideryText(e.target.value)}
                  placeholder={t("customOrder.placeholders.embroidery")}
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:border-dusty-rose focus:outline-none focus:ring-1 focus:ring-dusty-rose"
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <h2 className="font-serif text-lg font-semibold">{t("customOrder.steps.describe.title")}</h2>

              <div>
                <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {t("account.customOrder.description")} *
                </label>
                <textarea
                  rows={5}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t("customOrder.placeholders.description")}
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:border-dusty-rose focus:outline-none focus:ring-1 focus:ring-dusty-rose"
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  {description.length} {t("customOrder.charactersMin")}
                </p>
              </div>

              <div>
                <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {t("account.customOrder.referenceImages")}
                </label>
                <div className="flex flex-wrap gap-3">
                  {refPreviews.map((src, i) => (
                    <div key={i} className="relative h-20 w-20 overflow-hidden rounded-md bg-muted">
                      <img src={src} alt="" className="h-full w-full object-cover" />
                      <button
                        onClick={() => removeImage(i)}
                        className="absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-foreground/80 text-background"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                  {refImages.length < 5 && (
                    <button
                      onClick={() => fileRef.current?.click()}
                      className="flex h-20 w-20 flex-col items-center justify-center rounded-md border-2 border-dashed border-border text-xs text-muted-foreground hover:border-dusty-rose hover:text-dusty-rose-dark"
                    >
                      <Upload size={16} />
                      {t("common.add")}
                    </button>
                  )}
                </div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImageAdd}
                  className="hidden"
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <h2 className="font-serif text-lg font-semibold">{t("account.customOrder.contactQuote")}</h2>

              <div>
                <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {t("account.profile.phone")} *
                </label>
                <input
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="0555 00 00 00"
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:border-dusty-rose focus:outline-none focus:ring-1 focus:ring-dusty-rose"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {t("account.login.email")}
                </label>
                <input
                  type="email"
                  value={currentUser?.email ?? ""}
                  disabled
                  className="w-full rounded-md border border-border bg-muted/50 px-3 py-2 text-sm text-muted-foreground"
                />
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-6">
              <h2 className="font-serif text-lg font-semibold">{t("common.details")}</h2>

              <div className="space-y-3 text-sm">
                <Row label={t("common.details")} value={itemType} />
                {color && <Row label={t("account.customOrder.color")} value={color} />}
                {size && <Row label={t("account.customOrder.size")} value={size} />}
                {embroideryText && <Row label={t("account.customOrder.embroidery")} value={embroideryText} />}
                <Row label={t("account.customOrder.description")} value={description} />
                {refImages.length > 0 && (
                  <Row label={t("account.customOrder.referenceImages")} value={`${refImages.length} ${t("common.images")}`} />
                )}
                <Row label={t("account.profile.phone")} value={contactPhone} />
                <Row label={t("account.login.email")} value={currentUser?.email ?? ""} />
              </div>

              {error && (
                <p className="rounded-md bg-red-50 p-3 text-sm text-red-600">{error}</p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Navigation */}
      <div className="mt-6 flex items-center justify-between">
        <button
          onClick={() => setStep((s) => s - 1)}
          disabled={step === 0}
          className="btn-pill btn-pill--outline gap-2 disabled:opacity-30"
        >
          <ArrowLeft size={16} />
          {t("common.back")}
        </button>

        {step < steps.length - 1 ? (
          <button
            onClick={() => setStep((s) => s + 1)}
            disabled={!canNext()}
            className="btn-pill btn-pill--dark gap-2 disabled:opacity-40"
          >
            {t("common.next")}
            <ArrowRight size={16} />
          </button>
        ) : (
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="btn-pill btn-pill--dark gap-2 disabled:opacity-40"
          >
            {submitting ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Sparkles size={16} />
            )}
            {submitting ? t("common.submitting") : t("common.submit")}
          </button>
        )}
      </div>
      </>
      )}
    </div>
  );
}

/* ── Helpers ──────────────────────────────────────────────────────── */

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  );
}

async function compressImage(file: File): Promise<Blob> {
  return new Promise((resolve) => {
    if (file.size <= 500 * 1024) {
      resolve(file);
      return;
    }
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const maxDim = 1200;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => resolve(blob ?? file),
        "image/jpeg",
        0.8
      );
    };
    img.src = URL.createObjectURL(file);
  });
}
