"use client";

import { useEffect, useState, useCallback } from "react";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { getDb } from "@/lib/firebase/client";
import { Loader2, Save } from "lucide-react";

interface SiteSettings {
  storeName: string;
  storeEmail: string;
  storePhone: string;
  storeAddress: string;
  currency: string;
  freeShippingThreshold: number;
  whatsapp: string;
  instagram: string;
  tiktok: string;
}

const DEFAULTS: SiteSettings = {
  storeName: "Lace Veil",
  storeEmail: "",
  storePhone: "",
  storeAddress: "",
  currency: "DZD",
  freeShippingThreshold: 0,
  whatsapp: "",
  instagram: "",
  tiktok: "",
};

const inputCls =
  "w-full rounded-md border border-border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:border-dusty-rose focus:outline-none focus:ring-1 focus:ring-dusty-rose";

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULTS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<"ok" | "err" | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const db = getDb();
        const snap = await getDoc(doc(db, "settings", "site"));
        if (!cancelled && snap.exists()) {
          setSettings({ ...DEFAULTS, ...snap.data() } as SiteSettings);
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
      await setDoc(doc(db, "settings", "site"), settings, { merge: true });
      setSaveMsg("ok");
      setTimeout(() => setSaveMsg(null), 3000);
    } catch (err) {
      console.error("Failed to save settings:", err);
      setSaveMsg("err");
    } finally {
      setSaving(false);
    }
  }, [settings]);

  const set = (field: keyof SiteSettings, value: string | number) =>
    setSettings((p) => ({ ...p, [field]: value }));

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
          <h1 className="font-serif text-2xl font-bold text-foreground">Settings</h1>
          <p className="text-sm text-muted-foreground mt-1">General store configuration</p>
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
        {saveMsg === "err" && <span className="ml-3 text-xs font-medium text-red-500">Save failed</span>}
      </div>

      <div className="rounded-lg border border-border p-6 space-y-4 max-w-lg">
        <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Store Info</h3>
        <div>
          <label className="mb-1 block text-sm font-medium">Store Name</label>
          <input value={settings.storeName} onChange={(e) => set("storeName", e.target.value)} className={inputCls} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Contact Email</label>
          <input type="email" value={settings.storeEmail} onChange={(e) => set("storeEmail", e.target.value)} className={inputCls} placeholder="hello@example.com" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Phone Number</label>
          <input value={settings.storePhone} onChange={(e) => set("storePhone", e.target.value)} className={inputCls} placeholder="+213 ..." />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Address</label>
          <input value={settings.storeAddress} onChange={(e) => set("storeAddress", e.target.value)} className={inputCls} />
        </div>
      </div>

      <div className="rounded-lg border border-border p-6 space-y-4 max-w-lg">
        <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Social Media</h3>
        <div>
          <label className="mb-1 block text-sm font-medium">WhatsApp Number</label>
          <input value={settings.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} className={inputCls} placeholder="213XXXXXXXXX (no + or spaces)" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Instagram URL</label>
          <input value={settings.instagram} onChange={(e) => set("instagram", e.target.value)} className={inputCls} placeholder="https://instagram.com/yourshop" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">TikTok URL</label>
          <input value={settings.tiktok} onChange={(e) => set("tiktok", e.target.value)} className={inputCls} placeholder="https://tiktok.com/@yourshop" />
        </div>
      </div>

      <div className="rounded-lg border border-border p-6 space-y-4 max-w-lg">
        <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Shipping</h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-sm font-medium">Currency</label>
            <input value={settings.currency} onChange={(e) => set("currency", e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Free Shipping Threshold</label>
            <input
              type="number"
              min={0}
              value={settings.freeShippingThreshold}
              onChange={(e) => set("freeShippingThreshold", Number(e.target.value) || 0)}
              className={inputCls}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
