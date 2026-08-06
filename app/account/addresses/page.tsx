"use client";

import { useCallback, useEffect, useState } from "react";
import { doc, updateDoc, serverTimestamp } from "firebase/firestore";
import { getDb } from "@/lib/firebase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useTranslation } from "@/contexts/I18nContext";
import { Card, CardContent, CardHeader, CardTitle, Button, Input } from "@/components/ui";
import { MapPin, Plus, Trash2, Star, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Address, WilayaDelivery } from "@/types";

const EMPTY_ADDR = {
  label: "Home",
  fullName: "",
  phone: "",
  line1: "",
  line2: "",
  wilayaNumber: "" as number | "",
  city: "",
  postalCode: "",
  country: "Algeria",
};

export default function AddressesPage() {
  const { currentUser, userProfile } = useAuth();
  const { t } = useTranslation();
  const [addresses, setAddresses] = useState<Address[]>(() => userProfile?.addresses ?? []);
  const [wilayas, setWilayas] = useState<WilayaDelivery[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_ADDR);
  const [saving, setSaving] = useState(false);

  /* eslint-disable react-hooks/set-state-in-effect -- syncing form from async auth profile */
  useEffect(() => {
    setAddresses(userProfile?.addresses ?? []);
  }, [userProfile]);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const { collection, getDocs } = await import("firebase/firestore");
        const db = getDb();
        const snap = await getDocs(collection(db, "deliveryPrices"));
        if (!cancelled) {
          setWilayas(
            snap.docs
              .map((d) => ({ id: d.id, ...d.data() } as WilayaDelivery))
              .filter((w) => w.isActive)
              .sort((a, b) => a.wilayaNumber - b.wilayaNumber)
          );
        }
      } catch {
        // silent
      }
    };
    load();
    return () => { cancelled = true; };
  }, []);

  const persist = useCallback(
    async (next: Address[]) => {
      if (!currentUser) return;
      setAddresses(next);
      const db = getDb();
      await updateDoc(doc(db, "users", currentUser.uid), {
        addresses: next,
        updatedAt: serverTimestamp(),
      });
    },
    [currentUser]
  );

  const handleField = useCallback(
    (field: string, value: string | number) => {
      setForm((prev) => {
        const next = { ...prev, [field]: value };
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

  const handleSave = useCallback(async () => {
    if (!form.fullName || !form.phone || !form.line1 || !form.wilayaNumber || !form.city) return;
    setSaving(true);

    const w = wilayas.find((wl) => wl.wilayaNumber === form.wilayaNumber);
    const addr: Address = {
      id: editing ?? `addr-${Date.now()}`,
      label: form.label as Address["label"],
      fullName: form.fullName,
      phone: form.phone,
      line1: form.line1,
      line2: form.line2,
      city: form.city,
      state: w?.wilayaName ?? "",
      postalCode: form.postalCode,
      country: form.country,
      isDefault: addresses.length === 0,
    };

    let next: Address[];
    if (editing) {
      next = addresses.map((a) => (a.id === editing ? addr : a));
    } else {
      next = [...addresses, addr];
    }

    await persist(next);
    setShowForm(false);
    setEditing(null);
    setForm(EMPTY_ADDR);
    setSaving(false);
  }, [form, editing, addresses, wilayas, persist]);

  const handleEdit = useCallback(
    (addr: Address) => {
      const w = wilayas.find((wl) => wl.wilayaName === addr.state);
      setForm({
        label: addr.label,
        fullName: addr.fullName,
        phone: addr.phone,
        line1: addr.line1,
        line2: addr.line2,
        wilayaNumber: w?.wilayaNumber ?? "",
        city: addr.city,
        postalCode: addr.postalCode,
        country: addr.country,
      });
      setEditing(addr.id);
      setShowForm(true);
    },
    [wilayas]
  );

  const handleDelete = useCallback(
    async (id: string) => {
      const next = addresses.filter((a) => a.id !== id);
      await persist(next);
    },
    [addresses, persist]
  );

  const handleSetDefault = useCallback(
    async (id: string) => {
      const next = addresses.map((a) => ({ ...a, isDefault: a.id === id }));
      await persist(next);
    },
    [addresses, persist]
  );

  return (
    <div className="space-y-6">
      {/* Address list */}
      {addresses.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {addresses.map((addr) => (
            <Card key={addr.id}>
              <CardContent className="relative p-4">
                {addr.isDefault && (
                  <span className="absolute right-3 top-3 rounded-full bg-dusty-rose/10 px-2 py-0.5 text-xs font-medium text-dusty-rose-dark">
                    {t("account.addresses.default")}
                  </span>
                )}
                <div className="flex items-start gap-3">
                  <MapPin size={18} className="mt-0.5 shrink-0 text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      {addr.label}
                    </p>
                    <p className="mt-1 text-sm font-medium">{addr.fullName}</p>
                    <p className="text-sm text-muted-foreground">{addr.line1}</p>
                    {addr.line2 && (
                      <p className="text-sm text-muted-foreground">{addr.line2}</p>
                    )}
                    <p className="text-sm text-muted-foreground">
                      {addr.city}, {addr.state} {addr.postalCode}
                    </p>
                    <p className="text-sm text-muted-foreground">{addr.phone}</p>
                  </div>
                </div>
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={() => handleEdit(addr)}
                    className="text-xs text-dusty-rose-dark underline"
                  >
                    {t("common.edit")}
                  </button>
                  {!addr.isDefault && (
                    <button
                      onClick={() => handleSetDefault(addr.id)}
                      className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                    >
                      <Star size={12} />
                      {t("account.addresses.setDefault")}
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(addr.id)}
                    className="ml-auto text-muted-foreground hover:text-red-500"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add / Edit form */}
      {showForm ? (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{editing ? t("account.addresses.editAddress") : t("account.addresses.addAddress")}</CardTitle>
            <button
              onClick={() => { setShowForm(false); setEditing(null); setForm(EMPTY_ADDR); }}
              className="text-muted-foreground hover:text-foreground"
            >
              <X size={18} />
            </button>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              {(["Home", "Work", "Other"] as const).map((label) => (
                <button
                  key={label}
                  onClick={() => handleField("label", label)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                    form.label === label
                      ? "border-dusty-rose bg-dusty-rose/10 text-dusty-rose-dark"
                      : "border-border text-muted-foreground hover:text-foreground"
                  )}
                >
                  {t(`account.addresses.${label.toLowerCase()}`)}
                </button>
              ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {t("account.addresses.fullName")} *
                </label>
                <Input value={form.fullName} onChange={(e) => handleField("fullName", e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {t("account.addresses.phone")} *
                </label>
                <Input value={form.phone} onChange={(e) => handleField("phone", e.target.value)} type="tel" />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {t("account.addresses.line1")} *
              </label>
              <Input value={form.line1} onChange={(e) => handleField("line1", e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {t("account.addresses.line2")}
              </label>
              <Input value={form.line2} onChange={(e) => handleField("line2", e.target.value)} />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {t("account.addresses.state")} *
                </label>
                <select
                  value={form.wilayaNumber}
                  onChange={(e) => handleField("wilayaNumber", Number(e.target.value))}
                  className="w-full rounded-md border border-foreground/20 bg-background px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-foreground/20"
                >
                  <option value="">{t("account.addresses.select")}</option>
                  {wilayas.map((w) => (
                    <option key={w.wilayaNumber} value={w.wilayaNumber}>
                      {String(w.wilayaNumber).padStart(2, "0")} — {w.wilayaName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {t("account.addresses.city")} *
                </label>
                <Input value={form.city} onChange={(e) => handleField("city", e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {t("account.addresses.postalCode")}
                </label>
                <Input value={form.postalCode} readOnly />
              </div>
            </div>

            <Button onClick={handleSave} disabled={saving}>
              {saving ? t("account.profile.saving") : editing ? t("account.addresses.editAddress") : t("account.addresses.addAddress")}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <button
          onClick={() => setShowForm(true)}
          className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border py-6 text-sm text-muted-foreground transition-colors hover:border-dusty-rose hover:text-dusty-rose-dark"
        >
          <Plus size={18} />
          {t("account.addresses.addAddress")}
        </button>
      )}
    </div>
  );
}
