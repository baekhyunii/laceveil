"use client";

import { useEffect, useState } from "react";
import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
  Timestamp,
} from "firebase/firestore";
import { getDb } from "@/lib/firebase/client";
import { Card, CardContent } from "@/components/ui";
import {
  Plus,
  Trash2,
  X,
  Loader2,
  Ticket,
  Search,
  Check,
} from "lucide-react";
import type { Coupon } from "@/types";

interface CouponForm {
  code: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  minOrderAmount: number;
  maxUses: number;
  expiresAt: string;
  isActive: boolean;
}

const EMPTY_FORM: CouponForm = {
  code: "",
  discountType: "percentage",
  discountValue: 0,
  minOrderAmount: 0,
  maxUses: 100,
  expiresAt: "",
  isActive: true,
};

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CouponForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  const loadCoupons = async () => {
    try {
      const db = getDb();
      const snap = await getDocs(
        query(collection(db, "coupons"), orderBy("code", "asc"))
      );
      setCoupons(
        snap.docs.map((d) => ({ id: d.id, ...d.data() } as Coupon))
      );
    } catch (err) {
      console.error("Error fetching coupons:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCoupons();
  }, []);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setShowForm(true);
  };

  const openEdit = (c: Coupon) => {
    setEditingId(c.id);
    let expiryStr = "";
    if (c.expiresAt) {
      const d = c.expiresAt.toDate();
      expiryStr = d.toISOString().slice(0, 10);
    }
    setForm({
      code: c.code,
      discountType: c.discountType,
      discountValue: c.discountValue,
      minOrderAmount: c.minOrderAmount,
      maxUses: c.maxUses,
      expiresAt: expiryStr,
      isActive: c.isActive,
    });
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code.trim()) return;

    setSaving(true);
    try {
      const db = getDb();
      const expiryTimestamp = form.expiresAt
        ? Timestamp.fromDate(new Date(form.expiresAt))
        : null;

      const payload = {
        code: form.code.trim().toUpperCase(),
        discountType: form.discountType,
        discountValue: Number(form.discountValue) || 0,
        minOrderAmount: Number(form.minOrderAmount) || 0,
        maxUses: Number(form.maxUses) || 0,
        usedCount: editingId ? (coupons.find((c) => c.id === editingId)?.usedCount ?? 0) : 0,
        expiresAt: expiryTimestamp,
        isActive: form.isActive,
        updatedAt: new Date(),
      };

      if (editingId) {
        await updateDoc(doc(db, "coupons", editingId), payload);
      } else {
        await addDoc(collection(db, "coupons"), {
          ...payload,
          createdAt: new Date(),
        });
      }

      await loadCoupons();
      setShowForm(false);
    } catch (err) {
      console.error("Failed to save coupon:", err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this coupon?")) return;
    setDeletingId(id);
    try {
      const db = getDb();
      await deleteDoc(doc(db, "coupons", id));
      setCoupons((prev) => prev.filter((c) => c.id !== id));
    } catch (err) {
      console.error("Failed to delete coupon:", err);
    } finally {
      setDeletingId(null);
    }
  };

  const toggleStatus = async (c: Coupon) => {
    try {
      const db = getDb();
      await updateDoc(doc(db, "coupons", c.id), {
        isActive: !c.isActive,
        updatedAt: new Date(),
      });
      setCoupons((prev) =>
        prev.map((item) => (item.id === c.id ? { ...item, isActive: !item.isActive } : item))
      );
    } catch (err) {
      console.error("Failed to toggle coupon status:", err);
    }
  };

  const filteredCoupons = coupons.filter((c) =>
    c.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const inputCls = "w-full rounded-md border border-border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-dusty-rose-dark";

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
          <h1 className="font-serif text-2xl font-bold text-foreground">Discount Coupons</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage promo codes, percentages, usage limits, and expiration dates</p>
        </div>
        <button
          onClick={openCreate}
          className="btn-pill btn-pill--dark inline-flex items-center gap-1.5 !text-xs"
        >
          <Plus size={14} /> Create Coupon
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
        <input
          placeholder="Search coupons..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-9 rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-dusty-rose-dark"
        />
      </div>

      {/* Coupons grid */}
      <Card className="border-border">
        <CardContent className="p-0">
          {/* Desktop table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/20 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="p-4">Code</th>
                  <th className="p-4">Discount</th>
                  <th className="p-4">Min Order</th>
                  <th className="p-4">Uses (Current / Max)</th>
                  <th className="p-4">Expires</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCoupons.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-muted-foreground">
                      No coupons found.
                    </td>
                  </tr>
                ) : (
                  filteredCoupons.map((c) => {
                    const isExpired = c.expiresAt && c.expiresAt.toDate() < new Date();
                    return (
                      <tr key={c.id} className="border-b border-border/50 hover:bg-muted/10">
                        <td className="p-4 font-mono font-bold text-foreground">
                          <span className="flex items-center gap-1.5">
                            <Ticket size={14} className="text-dusty-rose-dark" />
                            {c.code}
                          </span>
                        </td>
                        <td className="p-4 font-medium text-foreground">
                          {c.discountType === "percentage" ? `${c.discountValue}%` : `${c.discountValue.toLocaleString()} DZD`}
                        </td>
                        <td className="p-4 text-muted-foreground">
                          {c.minOrderAmount > 0 ? `${c.minOrderAmount.toLocaleString()} DZD` : "No minimum"}
                        </td>
                        <td className="p-4 text-muted-foreground">
                          {c.usedCount} / {c.maxUses}
                        </td>
                        <td className="p-4">
                          {c.expiresAt ? (
                            <span className={isExpired ? "text-red-600 font-semibold" : "text-muted-foreground"}>
                              {c.expiresAt.toDate().toLocaleDateString()} {isExpired && "(Expired)"}
                            </span>
                          ) : (
                            <span className="text-muted-foreground/60 italic">Never</span>
                          )}
                        </td>
                        <td className="p-4">
                          <button
                            onClick={() => toggleStatus(c)}
                            className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold uppercase tracking-wider border ${
                              c.isActive
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-red-50 text-red-700 border-red-200"
                            }`}
                          >
                            {c.isActive ? "Active" : "Inactive"}
                          </button>
                        </td>
                        <td className="p-4 text-right space-x-2">
                          <button
                            onClick={() => openEdit(c)}
                            className="inline-flex rounded border border-border px-2.5 py-1 text-xs font-semibold hover:bg-muted text-foreground"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(c.id)}
                            disabled={deletingId === c.id}
                            className="inline-flex rounded bg-red-50 border border-red-200 px-2.5 py-1 text-xs font-semibold hover:bg-red-100 text-red-600 disabled:opacity-50"
                          >
                            {deletingId === c.id ? <Loader2 size={12} className="animate-spin" /> : "Delete"}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="space-y-3 p-4 md:hidden">
            {filteredCoupons.length === 0 ? (
              <p className="py-8 text-center text-muted-foreground">No coupons found.</p>
            ) : (
              filteredCoupons.map((c) => {
                const isExpired = c.expiresAt && c.expiresAt.toDate() < new Date();
                return (
                  <div key={c.id} className="rounded-lg border border-border bg-background p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-mono font-bold text-foreground flex items-center gap-1.5">
                        <Ticket size={14} className="text-dusty-rose-dark" />
                        {c.code}
                      </span>
                      <button
                        onClick={() => toggleStatus(c)}
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold uppercase tracking-wider border ${
                          c.isActive
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-red-50 text-red-700 border-red-200"
                        }`}
                      >
                        {c.isActive ? "Active" : "Inactive"}
                      </button>
                    </div>
                    <div className="space-y-1 text-sm">
                      <p>
                        <span className="text-muted-foreground">Discount:</span>{' '}
                        <span className="font-medium">{c.discountType === "percentage" ? `${c.discountValue}%` : `${c.discountValue.toLocaleString()} DZD`}</span>
                      </p>
                      <p>
                        <span className="text-muted-foreground">Min Order:</span>{' '}
                        {c.minOrderAmount > 0 ? `${c.minOrderAmount.toLocaleString()} DZD` : "No minimum"}
                      </p>
                      <p>
                        <span className="text-muted-foreground">Uses:</span> {c.usedCount} / {c.maxUses}
                      </p>
                      <p>
                        <span className="text-muted-foreground">Expires:</span>{' '}
                        {c.expiresAt ? (
                          <span className={isExpired ? "text-red-600 font-semibold" : ""}>
                            {c.expiresAt.toDate().toLocaleDateString()} {isExpired && "(Expired)"}
                          </span>
                        ) : (
                          <span className="italic">Never</span>
                        )}
                      </p>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <button
                        onClick={() => openEdit(c)}
                        className="flex flex-1 items-center justify-center rounded-md border border-border px-3 py-2.5 text-sm font-medium text-foreground hover:bg-muted"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(c.id)}
                        disabled={deletingId === c.id}
                        className="flex flex-1 items-center justify-center rounded-md bg-red-50 border border-red-200 px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-100 disabled:opacity-50"
                      >
                        {deletingId === c.id ? <Loader2 size={14} className="animate-spin" /> : "Delete"}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </CardContent>
      </Card>

      {/* Edit Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-lg border border-border bg-background p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="font-serif text-lg font-bold text-foreground">
                {editingId ? "Edit Coupon" : "Create Coupon"}
              </h2>
              <button
                onClick={() => setShowForm(false)}
                className="rounded p-2 text-muted-foreground hover:bg-muted"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
                  Promo Code *
                </label>
                <input
                  required
                  placeholder="e.g. SUMMER20"
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  className={inputCls}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
                    Type
                  </label>
                  <select
                    value={form.discountType}
                    onChange={(e) => setForm({ ...form, discountType: e.target.value as any })}
                    className={inputCls}
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed (DZD)</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
                    Discount Value *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={form.discountValue}
                    onChange={(e) => setForm({ ...form, discountValue: Number(e.target.value) || 0 })}
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
                    Min Order (DZD)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.minOrderAmount}
                    onChange={(e) => setForm({ ...form, minOrderAmount: Number(e.target.value) || 0 })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
                    Usage limit (Max)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={form.maxUses}
                    onChange={(e) => setForm({ ...form, maxUses: Number(e.target.value) || 0 })}
                    className={inputCls}
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
                  Expiry Date
                </label>
                <input
                  type="date"
                  value={form.expiresAt}
                  onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
                  className={inputCls}
                />
              </div>

              <label className="inline-flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  className="h-5 w-5 rounded border-border accent-dusty-rose"
                />
                Active & Redeemable
              </label>

              <div className="mt-6 flex justify-end gap-3 border-t border-border pt-4">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="btn-pill btn-pill--outline text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-pill btn-pill--dark text-sm"
                >
                  {saving ? <Loader2 size={14} className="animate-spin" /> : "Save Coupon"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
