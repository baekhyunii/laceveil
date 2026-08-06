"use client";

import { useEffect, useState, useCallback } from "react";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { getDb } from "@/lib/firebase/client";
import { ImageUpload } from "@/components/admin";
import { Loader2, Save, Plus, Trash2 } from "lucide-react";

interface HeroSlide {
  headline: string;
  sub: string;
  href: string;
  video: string;
  poster: string;
  caption: string;
  captionHref: string;
}

interface HomepageSettings {
  heroSlides: HeroSlide[];
  splitFeatureImage: string;
  splitFeatureTitle: string;
  splitFeatureText: string;
  splitFeatureLinkText: string;
  splitFeatureLinkHref: string;
  splitFeatureCaption: string;
  servicesTitle: string;
  servicesReadyToWearImage?: string;
  servicesMadeToOrderImage?: string;
  servicesCustomPiecesImage?: string;
  customPiecesTitle: string;
  customPiecesText: string;
  customPiecesImages: { image: string; title: string }[];
}

const DEFAULT_SETTINGS: HomepageSettings = {
  heroSlides: [
    {
      headline: "Handmade Cottagecore Accessories",
      sub: "Every stitch tells a story. Discover pieces crafted with love, patience, and attention to the smallest detail.",
      href: "/products",
      video: "https://cdn.coverr.co/videos/coverr-close-up-of-hands-sewing-a-cushion-3683/1080p.mp4",
      poster: "",
      caption: "Dried Pampas Collection",
      captionHref: "/products?category=dried-pampas",
    },
    {
      headline: "Stitched With Intention",
      sub: "From raw thread to finished treasure — watch our artisans bring beauty to life, one piece at a time.",
      href: "/products?new=1",
      video: "https://cdn.coverr.co/videos/coverr-woman-sewing-a-dress-on-a-sewing-machine-2132/1080p.mp4",
      poster: "",
      caption: "New Arrivals",
      captionHref: "/products?new=1",
    },
    {
      headline: "Your Vision, Our Craft",
      sub: "Custom orders welcome — describe your dream piece and we'll handcraft it from scratch, just for you.",
      href: "/custom-order",
      video: "https://cdn.coverr.co/videos/coverr-a-woman-is-doing-embroidery-at-home-3334/1080p.mp4",
      poster: "",
      caption: "Bridal Collection",
      captionHref: "/products?category=bridal",
    },
  ],
  splitFeatureImage: "",
  splitFeatureTitle: "Gifting Made\nPersonal",
  splitFeatureText: "Whether it's a birthday, wedding, or a simple \"thinking of you\" — nothing says love like something handmade. Let us craft a one-of-a-kind piece for the person who matters most.",
  splitFeatureLinkText: "Start a Custom Order",
  splitFeatureLinkHref: "/custom-order",
  splitFeatureCaption: "Handmade with love, delivered with care",
  servicesTitle: "Crafted Your Way",
  servicesReadyToWearImage: "",
  servicesMadeToOrderImage: "",
  servicesCustomPiecesImage: "",
  customPiecesTitle: "Past Custom Pieces",
  customPiecesText: "A selection of pieces we've crafted for our clients.",
  customPiecesImages: [],
};

const inputCls =
  "w-full rounded-md border border-border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:border-dusty-rose focus:outline-none focus:ring-1 focus:ring-dusty-rose";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-3 text-xs font-medium uppercase tracking-wider text-muted-foreground">
        {title}
      </h3>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium">{label}</label>
      {children}
    </div>
  );
}

export default function AdminHomepagePage() {
  const [settings, setSettings] = useState<HomepageSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<"ok" | "err" | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const db = getDb();
        const snap = await getDoc(doc(db, "settings", "homepage"));
        if (!cancelled && snap.exists()) {
          setSettings({ ...DEFAULT_SETTINGS, ...snap.data() } as HomepageSettings);
        }
      } catch {
        // silent
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, []);

  const handleSave = useCallback(async () => {
    setSaving(true);
    setSaveMsg(null);
    try {
      const db = getDb();
      await setDoc(doc(db, "settings", "homepage"), settings, { merge: true });
      setSaveMsg("ok");
      setTimeout(() => setSaveMsg(null), 3000);
    } catch (err) {
      console.error("Failed to save homepage settings:", err);
      setSaveMsg("err");
    } finally {
      setSaving(false);
    }
  }, [settings]);

  const updateSlide = useCallback((idx: number, field: keyof HeroSlide, value: string) => {
    setSettings((prev) => ({
      ...prev,
      heroSlides: prev.heroSlides.map((s, i) => (i === idx ? { ...s, [field]: value } : s)),
    }));
  }, []);

  const addSlide = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      heroSlides: [...prev.heroSlides, { headline: "", sub: "", href: "/products", video: "", poster: "", caption: "", captionHref: "" }],
    }));
  }, []);

  const removeSlide = useCallback((idx: number) => {
    setSettings((prev) => ({
      ...prev,
      heroSlides: prev.heroSlides.filter((_, i) => i !== idx),
    }));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={32} className="animate-spin text-dusty-rose-dark" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold text-foreground">Homepage Settings</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage images and content on the home page</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="btn-pill btn-pill--dark gap-2 text-sm disabled:opacity-40"
        >
          {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
          Save Changes
        </button>
        {saveMsg === "ok" && <span className="ml-3 text-xs font-medium text-green-600">Saved!</span>}
        {saveMsg === "err" && <span className="ml-3 text-xs font-medium text-red-500">Save failed — check console</span>}
      </div>

      {/* Hero Slides */}
      <Section title="Hero Slides">
        {settings.heroSlides.map((slide, idx) => (
          <div key={idx} className="rounded-lg border border-border p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">Slide {idx + 1}</span>
              {settings.heroSlides.length > 1 && (
                <button onClick={() => removeSlide(idx)} className="text-red-500 hover:text-red-600">
                  <Trash2 size={14} />
                </button>
              )}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Headline">
                <input value={slide.headline} onChange={(e) => updateSlide(idx, "headline", e.target.value)} className={inputCls} />
              </Field>
              <Field label="Subtitle">
                <input value={slide.sub} onChange={(e) => updateSlide(idx, "sub", e.target.value)} className={inputCls} />
              </Field>
              <Field label="Video URL">
                <input value={slide.video} onChange={(e) => updateSlide(idx, "video", e.target.value)} className={inputCls} placeholder="https://..." />
              </Field>
              <Field label="Link URL">
                <input value={slide.href} onChange={(e) => updateSlide(idx, "href", e.target.value)} className={inputCls} />
              </Field>
              <Field label="Caption Text">
                <input value={slide.caption} onChange={(e) => updateSlide(idx, "caption", e.target.value)} className={inputCls} />
              </Field>
              <Field label="Caption Link">
                <input value={slide.captionHref} onChange={(e) => updateSlide(idx, "captionHref", e.target.value)} className={inputCls} />
              </Field>
            </div>
            <ImageUpload
              value={slide.poster ? [slide.poster] : []}
              onChange={(urls) => updateSlide(idx, "poster", urls[0] ?? "")}
              path="homepage"
              max={1}
              label="Poster Image"
            />
          </div>
        ))}
        <button onClick={addSlide} className="flex items-center gap-1 text-xs font-semibold text-dusty-rose-dark hover:underline">
          <Plus size={12} /> Add Slide
        </button>
      </Section>

      {/* Split Feature Section */}
      <Section title="Split Feature (Gifting Made Personal)">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Title">
            <input value={settings.splitFeatureTitle} onChange={(e) => setSettings((p) => ({ ...p, splitFeatureTitle: e.target.value }))} className={inputCls} />
          </Field>
          <Field label="Caption">
            <input value={settings.splitFeatureCaption} onChange={(e) => setSettings((p) => ({ ...p, splitFeatureCaption: e.target.value }))} className={inputCls} />
          </Field>
        </div>
        <Field label="Description">
          <textarea rows={2} value={settings.splitFeatureText} onChange={(e) => setSettings((p) => ({ ...p, splitFeatureText: e.target.value }))} className={inputCls} />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Button Text">
            <input value={settings.splitFeatureLinkText} onChange={(e) => setSettings((p) => ({ ...p, splitFeatureLinkText: e.target.value }))} className={inputCls} />
          </Field>
          <Field label="Button Link">
            <input value={settings.splitFeatureLinkHref} onChange={(e) => setSettings((p) => ({ ...p, splitFeatureLinkHref: e.target.value }))} className={inputCls} />
          </Field>
        </div>
        <ImageUpload
          value={settings.splitFeatureImage ? [settings.splitFeatureImage] : []}
          onChange={(urls) => setSettings((p) => ({ ...p, splitFeatureImage: urls[0] ?? "" }))}
          path="homepage"
          max={1}
          label="Section Image"
        />
      </Section>

      {/* Services Section Images */}
      <Section title="Services Section Images">
        <p className="text-xs text-muted-foreground mb-2">
          Upload custom images for the three service cards (Ready to Wear, Made to Order, Custom Pieces) displayed on the homepage. If left empty, they will fall back to showing the image of the first product in each category.
        </p>
        <div className="grid gap-4 sm:grid-cols-3">
          <ImageUpload
            value={settings.servicesReadyToWearImage ? [settings.servicesReadyToWearImage] : []}
            onChange={(urls) => setSettings((p) => ({ ...p, servicesReadyToWearImage: urls[0] ?? "" }))}
            path="homepage"
            max={1}
            label="Ready to Wear Card Image"
          />
          <ImageUpload
            value={settings.servicesMadeToOrderImage ? [settings.servicesMadeToOrderImage] : []}
            onChange={(urls) => setSettings((p) => ({ ...p, servicesMadeToOrderImage: urls[0] ?? "" }))}
            path="homepage"
            max={1}
            label="Made to Order Card Image"
          />
          <ImageUpload
            value={settings.servicesCustomPiecesImage ? [settings.servicesCustomPiecesImage] : []}
            onChange={(urls) => setSettings((p) => ({ ...p, servicesCustomPiecesImage: urls[0] ?? "" }))}
            path="homepage"
            max={1}
            label="Custom Pieces Card Image"
          />
        </div>
      </Section>

      {/* Section Titles */}
      <Section title="Section Titles">
        <Field label="Services Section Title">
          <input value={settings.servicesTitle} onChange={(e) => setSettings((p) => ({ ...p, servicesTitle: e.target.value }))} className={inputCls} />
        </Field>
        <Field label="Custom Pieces Section Title">
          <input value={settings.customPiecesTitle} onChange={(e) => setSettings((p) => ({ ...p, customPiecesTitle: e.target.value }))} className={inputCls} />
        </Field>
        <Field label="Custom Pieces Section Text">
          <input value={settings.customPiecesText} onChange={(e) => setSettings((p) => ({ ...p, customPiecesText: e.target.value }))} className={inputCls} />
        </Field>
      </Section>

      {/* Custom Pieces Images */}
      <Section title="Past Custom Pieces Images">
        <p className="text-xs text-muted-foreground mb-2">
          Upload images of your past custom work. These appear in the &ldquo;Past Custom Pieces&rdquo; section on the home page.
        </p>
        {settings.customPiecesImages.map((piece, idx) => (
          <div key={idx} className="rounded-lg border border-border p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">Piece {idx + 1}</span>
              <button
                onClick={() => setSettings((p) => ({
                  ...p,
                  customPiecesImages: p.customPiecesImages.filter((_, i) => i !== idx),
                }))}
                className="text-red-500 hover:text-red-600"
              >
                <Trash2 size={14} />
              </button>
            </div>
            <Field label="Title (optional)">
              <input
                value={piece.title}
                onChange={(e) => setSettings((p) => ({
                  ...p,
                  customPiecesImages: p.customPiecesImages.map((item, i) => i === idx ? { ...item, title: e.target.value } : item),
                }))}
                className={inputCls}
                placeholder="e.g. Bridal Headpiece"
              />
            </Field>
            <ImageUpload
              value={piece.image ? [piece.image] : []}
              onChange={(urls) => setSettings((p) => ({
                ...p,
                customPiecesImages: p.customPiecesImages.map((item, i) => i === idx ? { ...item, image: urls[0] ?? "" } : item),
              }))}
              path="homepage"
              max={1}
              label="Image"
            />
          </div>
        ))}
        <button
          onClick={() => setSettings((p) => ({
            ...p,
            customPiecesImages: [...p.customPiecesImages, { image: "", title: "" }],
          }))}
          className="flex items-center gap-1 text-xs font-semibold text-dusty-rose-dark hover:underline"
        >
          <Plus size={12} /> Add Image
        </button>
      </Section>
    </div>
  );
}
