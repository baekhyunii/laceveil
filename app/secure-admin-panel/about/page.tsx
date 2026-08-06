"use client";

import { useEffect, useState, useCallback } from "react";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { getDb } from "@/lib/firebase/client";
import { ImageUpload } from "@/components/admin";
import { Loader2, Save, Plus, Trash2 } from "lucide-react";

interface Pillar {
  title: string;
  description: string;
}

interface AboutSettings {
  heroTagline: string;
  heroTitle: string;
  heroSubtitle: string;
  storyTitle: string;
  storyParagraph1: string;
  storyParagraph2: string;
  storyImage1: string;
  storyImage1Alt: string;
  storyImage2: string;
  storyImage2Alt: string;
  pillars: Pillar[];
  ctaTitle: string;
  ctaText: string;
  ctaButtonText: string;
  ctaButtonLink: string;
  ctaSecondaryText: string;
  ctaSecondaryLink: string;
}

const DEFAULT_SETTINGS: AboutSettings = {
  heroTagline: "Our Story",
  heroTitle: "Lace & Veil",
  heroSubtitle:
    "Stitching dreams into reality. We handcraft premium bridal veils, cottagecore accessories, and custom masterpieces designed to make your special moments unforgettable.",
  storyTitle: "Crafted with patience, stitched with love",
  storyParagraph1:
    "Founded with a passion for traditional craftsmanship, Lace & Veil brings timeless cottagecore and bridal beauty to the modern romantic. We believe that garments should tell stories, and every piece we design is made entirely by hand using curated, high-quality textiles.",
  storyParagraph2:
    "From delicate lace details to sweeping cathedral veils, we collaborate closely with our clients to customize and adapt designs. Whether you are walking down the aisle or looking for the perfect everyday accessories, our goal is to create objects of lasting beauty.",
  storyImage1: "",
  storyImage1Alt: "Seamstress sewing",
  storyImage2: "",
  storyImage2Alt: "Beautiful dress details",
  pillars: [
    { title: "Handmade Quality", description: "No factory lines. Every item is individually tailored and finished by hand." },
    { title: "Custom Fitting", description: "We personalize measurements and embroidery to match your exact requests." },
  ],
  ctaTitle: "Ready to find your piece?",
  ctaText: "Explore our collections or get in touch for custom requests.",
  ctaButtonText: "Shop Collections",
  ctaButtonLink: "/products",
  ctaSecondaryText: "Get in Touch",
  ctaSecondaryLink: "/contact",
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

export default function AdminAboutPage() {
  const [settings, setSettings] = useState<AboutSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<"ok" | "err" | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const db = getDb();
        const snap = await getDoc(doc(db, "settings", "about"));
        if (!cancelled && snap.exists()) {
          setSettings({ ...DEFAULT_SETTINGS, ...snap.data() } as AboutSettings);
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
      await setDoc(doc(db, "settings", "about"), settings, { merge: true });
      setSaveMsg("ok");
      setTimeout(() => setSaveMsg(null), 3000);
    } catch (err) {
      console.error("Failed to save about settings:", err);
      setSaveMsg("err");
    } finally {
      setSaving(false);
    }
  }, [settings]);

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
          <h1 className="font-serif text-2xl font-bold text-foreground">About Page Settings</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage content on the About page</p>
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

      {/* Hero Section */}
      <Section title="Hero Section">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Tagline">
            <input
              value={settings.heroTagline}
              onChange={(e) => setSettings((p) => ({ ...p, heroTagline: e.target.value }))}
              className={inputCls}
            />
          </Field>
          <Field label="Title">
            <input
              value={settings.heroTitle}
              onChange={(e) => setSettings((p) => ({ ...p, heroTitle: e.target.value }))}
              className={inputCls}
            />
          </Field>
        </div>
        <Field label="Subtitle">
          <textarea
            rows={2}
            value={settings.heroSubtitle}
            onChange={(e) => setSettings((p) => ({ ...p, heroSubtitle: e.target.value }))}
            className={inputCls}
          />
        </Field>
      </Section>

      {/* Story Section */}
      <Section title="Story Section">
        <Field label="Title">
          <input
            value={settings.storyTitle}
            onChange={(e) => setSettings((p) => ({ ...p, storyTitle: e.target.value }))}
            className={inputCls}
          />
        </Field>
        <Field label="Paragraph 1">
          <textarea
            rows={3}
            value={settings.storyParagraph1}
            onChange={(e) => setSettings((p) => ({ ...p, storyParagraph1: e.target.value }))}
            className={inputCls}
          />
        </Field>
        <Field label="Paragraph 2">
          <textarea
            rows={3}
            value={settings.storyParagraph2}
            onChange={(e) => setSettings((p) => ({ ...p, storyParagraph2: e.target.value }))}
            className={inputCls}
          />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <ImageUpload
              value={settings.storyImage1 ? [settings.storyImage1] : []}
              onChange={(urls) => setSettings((p) => ({ ...p, storyImage1: urls[0] ?? "" }))}
              path="about"
              max={1}
              label="Image 1"
            />
            <Field label="Image 1 Alt Text">
              <input
                value={settings.storyImage1Alt}
                onChange={(e) => setSettings((p) => ({ ...p, storyImage1Alt: e.target.value }))}
                className={inputCls}
                placeholder="Describe this image"
              />
            </Field>
          </div>
          <div>
            <ImageUpload
              value={settings.storyImage2 ? [settings.storyImage2] : []}
              onChange={(urls) => setSettings((p) => ({ ...p, storyImage2: urls[0] ?? "" }))}
              path="about"
              max={1}
              label="Image 2"
            />
            <Field label="Image 2 Alt Text">
              <input
                value={settings.storyImage2Alt}
                onChange={(e) => setSettings((p) => ({ ...p, storyImage2Alt: e.target.value }))}
                className={inputCls}
                placeholder="Describe this image"
              />
            </Field>
          </div>
        </div>
      </Section>

      {/* Pillars */}
      <Section title="Pillars (Features)">
        {settings.pillars.map((pillar, idx) => (
          <div key={idx} className="rounded-lg border border-border p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">Pillar {idx + 1}</span>
              <button
                onClick={() =>
                  setSettings((p) => ({
                    ...p,
                    pillars: p.pillars.filter((_, i) => i !== idx),
                  }))
                }
                className="text-red-500 hover:text-red-600"
              >
                <Trash2 size={14} />
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Title">
                <input
                  value={pillar.title}
                  onChange={(e) =>
                    setSettings((p) => ({
                      ...p,
                      pillars: p.pillars.map((item, i) =>
                        i === idx ? { ...item, title: e.target.value } : item
                      ),
                    }))
                  }
                  className={inputCls}
                />
              </Field>
              <Field label="Description">
                <input
                  value={pillar.description}
                  onChange={(e) =>
                    setSettings((p) => ({
                      ...p,
                      pillars: p.pillars.map((item, i) =>
                        i === idx ? { ...item, description: e.target.value } : item
                      ),
                    }))
                  }
                  className={inputCls}
                />
              </Field>
            </div>
          </div>
        ))}
        <button
          onClick={() =>
            setSettings((p) => ({
              ...p,
              pillars: [...p.pillars, { title: "", description: "" }],
            }))
          }
          className="flex items-center gap-1 text-xs font-semibold text-dusty-rose-dark hover:underline"
        >
          <Plus size={12} /> Add Pillar
        </button>
      </Section>

      {/* Call to Action */}
      <Section title="Call to Action">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Title">
            <input
              value={settings.ctaTitle}
              onChange={(e) => setSettings((p) => ({ ...p, ctaTitle: e.target.value }))}
              className={inputCls}
            />
          </Field>
          <Field label="Text">
            <input
              value={settings.ctaText}
              onChange={(e) => setSettings((p) => ({ ...p, ctaText: e.target.value }))}
              className={inputCls}
            />
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Primary Button Text">
            <input
              value={settings.ctaButtonText}
              onChange={(e) => setSettings((p) => ({ ...p, ctaButtonText: e.target.value }))}
              className={inputCls}
            />
          </Field>
          <Field label="Primary Button Link">
            <input
              value={settings.ctaButtonLink}
              onChange={(e) => setSettings((p) => ({ ...p, ctaButtonLink: e.target.value }))}
              className={inputCls}
            />
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Secondary Button Text">
            <input
              value={settings.ctaSecondaryText}
              onChange={(e) => setSettings((p) => ({ ...p, ctaSecondaryText: e.target.value }))}
              className={inputCls}
            />
          </Field>
          <Field label="Secondary Button Link">
            <input
              value={settings.ctaSecondaryLink}
              onChange={(e) => setSettings((p) => ({ ...p, ctaSecondaryLink: e.target.value }))}
              className={inputCls}
            />
          </Field>
        </div>
      </Section>
    </div>
  );
}
