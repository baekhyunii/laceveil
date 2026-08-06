"use client";

import { useEffect, useState } from "react";
import {
  collection,
  getDocs,
  setDoc,
  doc,
  writeBatch,
} from "firebase/firestore";
import { getDb } from "@/lib/firebase/client";
import { Card, CardContent } from "@/components/ui";
import {
  Truck,
  Search,
  Check,
  X,
  Loader2,
  RefreshCw,
} from "lucide-react";
import type { WilayaDelivery } from "@/types";

const WILAYAS_DEFAULTS: Omit<WilayaDelivery, "id">[] = [
  { wilayaNumber: 1,  wilayaName: "Adrar",                domicilPrice: 700, domicilDays: 5, bureauPrice: 400, bureauDays: 3, isActive: true },
  { wilayaNumber: 2,  wilayaName: "Chlef",                domicilPrice: 500, domicilDays: 3, bureauPrice: 300, bureauDays: 2, isActive: true },
  { wilayaNumber: 3,  wilayaName: "Laghouat",             domicilPrice: 600, domicilDays: 4, bureauPrice: 350, bureauDays: 3, isActive: true },
  { wilayaNumber: 4,  wilayaName: "Oum El Bouaghi",       domicilPrice: 500, domicilDays: 3, bureauPrice: 300, bureauDays: 2, isActive: true },
  { wilayaNumber: 5,  wilayaName: "Batna",                domicilPrice: 500, domicilDays: 3, bureauPrice: 300, bureauDays: 2, isActive: true },
  { wilayaNumber: 6,  wilayaName: "B\u00e9ja\u00efa",     domicilPrice: 450, domicilDays: 3, bureauPrice: 250, bureauDays: 2, isActive: true },
  { wilayaNumber: 7,  wilayaName: "Biskra",               domicilPrice: 550, domicilDays: 4, bureauPrice: 300, bureauDays: 2, isActive: true },
  { wilayaNumber: 8,  wilayaName: "B\u00e9char",           domicilPrice: 700, domicilDays: 5, bureauPrice: 400, bureauDays: 3, isActive: true },
  { wilayaNumber: 9,  wilayaName: "Blida",                domicilPrice: 400, domicilDays: 2, bureauPrice: 200, bureauDays: 1, isActive: true },
  { wilayaNumber: 10, wilayaName: "Bouira",               domicilPrice: 400, domicilDays: 2, bureauPrice: 200, bureauDays: 1, isActive: true },
  { wilayaNumber: 11, wilayaName: "Tamanrasset",          domicilPrice: 800, domicilDays: 6, bureauPrice: 500, bureauDays: 4, isActive: true },
  { wilayaNumber: 12, wilayaName: "T\u00e9bessa",          domicilPrice: 500, domicilDays: 3, bureauPrice: 300, bureauDays: 2, isActive: true },
  { wilayaNumber: 13, wilayaName: "Tlemcen",              domicilPrice: 450, domicilDays: 3, bureauPrice: 250, bureauDays: 2, isActive: true },
  { wilayaNumber: 14, wilayaName: "Tiaret",               domicilPrice: 450, domicilDays: 3, bureauPrice: 250, bureauDays: 2, isActive: true },
  { wilayaNumber: 15, wilayaName: "Tizi Ouzou",           domicilPrice: 400, domicilDays: 2, bureauPrice: 200, bureauDays: 1, isActive: true },
  { wilayaNumber: 16, wilayaName: "Alger",                domicilPrice: 350, domicilDays: 1, bureauPrice: 150, bureauDays: 1, isActive: true },
  { wilayaNumber: 17, wilayaName: "Djelfa",               domicilPrice: 550, domicilDays: 4, bureauPrice: 300, bureauDays: 2, isActive: true },
  { wilayaNumber: 18, wilayaName: "Jijel",                domicilPrice: 450, domicilDays: 3, bureauPrice: 250, bureauDays: 2, isActive: true },
  { wilayaNumber: 19, wilayaName: "S\u00e9tif",            domicilPrice: 450, domicilDays: 3, bureauPrice: 250, bureauDays: 2, isActive: true },
  { wilayaNumber: 20, wilayaName: "Sa\u00efda",            domicilPrice: 500, domicilDays: 3, bureauPrice: 300, bureauDays: 2, isActive: true },
  { wilayaNumber: 21, wilayaName: "Skikda",               domicilPrice: 450, domicilDays: 3, bureauPrice: 250, bureauDays: 2, isActive: true },
  { wilayaNumber: 22, wilayaName: "Sidi Bel Abb\u00e8s",   domicilPrice: 450, domicilDays: 3, bureauPrice: 250, bureauDays: 2, isActive: true },
  { wilayaNumber: 23, wilayaName: "Annaba",               domicilPrice: 450, domicilDays: 3, bureauPrice: 250, bureauDays: 2, isActive: true },
  { wilayaNumber: 24, wilayaName: "Guelma",               domicilPrice: 450, domicilDays: 3, bureauPrice: 250, bureauDays: 2, isActive: true },
  { wilayaNumber: 25, wilayaName: "Constantine",          domicilPrice: 450, domicilDays: 2, bureauPrice: 250, bureauDays: 2, isActive: true },
  { wilayaNumber: 26, wilayaName: "M\u00e9d\u00e9a",      domicilPrice: 400, domicilDays: 2, bureauPrice: 200, bureauDays: 1, isActive: true },
  { wilayaNumber: 27, wilayaName: "Mostaganem",           domicilPrice: 450, domicilDays: 3, bureauPrice: 250, bureauDays: 2, isActive: true },
  { wilayaNumber: 28, wilayaName: "M'Sila",               domicilPrice: 500, domicilDays: 3, bureauPrice: 300, bureauDays: 2, isActive: true },
  { wilayaNumber: 29, wilayaName: "Mascara",              domicilPrice: 450, domicilDays: 3, bureauPrice: 250, bureauDays: 2, isActive: true },
  { wilayaNumber: 30, wilayaName: "Ouargla",              domicilPrice: 600, domicilDays: 4, bureauPrice: 350, bureauDays: 3, isActive: true },
  { wilayaNumber: 31, wilayaName: "Oran",                 domicilPrice: 400, domicilDays: 2, bureauPrice: 200, bureauDays: 1, isActive: true },
  { wilayaNumber: 32, wilayaName: "El Bayadh",            domicilPrice: 550, domicilDays: 4, bureauPrice: 300, bureauDays: 3, isActive: true },
  { wilayaNumber: 33, wilayaName: "Illizi",               domicilPrice: 800, domicilDays: 6, bureauPrice: 500, bureauDays: 4, isActive: true },
  { wilayaNumber: 34, wilayaName: "Bordj Bou Arr\u00e9ridj", domicilPrice: 450, domicilDays: 3, bureauPrice: 250, bureauDays: 2, isActive: true },
  { wilayaNumber: 35, wilayaName: "Boumerd\u00e8s",       domicilPrice: 400, domicilDays: 2, bureauPrice: 200, bureauDays: 1, isActive: true },
  { wilayaNumber: 36, wilayaName: "El Tarf",              domicilPrice: 500, domicilDays: 3, bureauPrice: 300, bureauDays: 2, isActive: true },
  { wilayaNumber: 37, wilayaName: "Tindouf",              domicilPrice: 850, domicilDays: 7, bureauPrice: 550, bureauDays: 5, isActive: true },
  { wilayaNumber: 38, wilayaName: "Tissemsilt",           domicilPrice: 500, domicilDays: 3, bureauPrice: 300, bureauDays: 2, isActive: true },
  { wilayaNumber: 39, wilayaName: "El Oued",              domicilPrice: 600, domicilDays: 4, bureauPrice: 350, bureauDays: 3, isActive: true },
  { wilayaNumber: 40, wilayaName: "Khenchela",            domicilPrice: 500, domicilDays: 3, bureauPrice: 300, bureauDays: 2, isActive: true },
  { wilayaNumber: 41, wilayaName: "Souk Ahras",           domicilPrice: 500, domicilDays: 3, bureauPrice: 300, bureauDays: 2, isActive: true },
  { wilayaNumber: 42, wilayaName: "Tipaza",               domicilPrice: 400, domicilDays: 2, bureauPrice: 200, bureauDays: 1, isActive: true },
  { wilayaNumber: 43, wilayaName: "Mila",                 domicilPrice: 450, domicilDays: 3, bureauPrice: 250, bureauDays: 2, isActive: true },
  { wilayaNumber: 44, wilayaName: "A\u00efn Defla",       domicilPrice: 450, domicilDays: 3, bureauPrice: 250, bureauDays: 2, isActive: true },
  { wilayaNumber: 45, wilayaName: "Na\u00e2ma",           domicilPrice: 600, domicilDays: 4, bureauPrice: 350, bureauDays: 3, isActive: true },
  { wilayaNumber: 46, wilayaName: "A\u00efn T\u00e9mouchent", domicilPrice: 450, domicilDays: 3, bureauPrice: 250, bureauDays: 2, isActive: true },
  { wilayaNumber: 47, wilayaName: "Gharda\u00efa",        domicilPrice: 600, domicilDays: 4, bureauPrice: 350, bureauDays: 3, isActive: true },
  { wilayaNumber: 48, wilayaName: "Relizane",             domicilPrice: 450, domicilDays: 3, bureauPrice: 250, bureauDays: 2, isActive: true },
  { wilayaNumber: 49, wilayaName: "El M'Ghair",           domicilPrice: 600, domicilDays: 4, bureauPrice: 350, bureauDays: 3, isActive: true },
  { wilayaNumber: 50, wilayaName: "El Meniaa",            domicilPrice: 650, domicilDays: 5, bureauPrice: 350, bureauDays: 3, isActive: true },
  { wilayaNumber: 51, wilayaName: "Ouled Djellal",        domicilPrice: 550, domicilDays: 4, bureauPrice: 300, bureauDays: 2, isActive: true },
  { wilayaNumber: 52, wilayaName: "Bordj Baji Mokhtar",   domicilPrice: 900, domicilDays: 8, bureauPrice: 600, bureauDays: 5, isActive: true },
  { wilayaNumber: 53, wilayaName: "B\u00e9ni Abb\u00e8s", domicilPrice: 750, domicilDays: 6, bureauPrice: 450, bureauDays: 4, isActive: true },
  { wilayaNumber: 54, wilayaName: "Timimoun",             domicilPrice: 700, domicilDays: 5, bureauPrice: 400, bureauDays: 3, isActive: true },
  { wilayaNumber: 55, wilayaName: "Touggourt",            domicilPrice: 600, domicilDays: 4, bureauPrice: 350, bureauDays: 3, isActive: true },
  { wilayaNumber: 56, wilayaName: "Djanet",               domicilPrice: 900, domicilDays: 8, bureauPrice: 600, bureauDays: 5, isActive: true },
  { wilayaNumber: 57, wilayaName: "In Salah",             domicilPrice: 750, domicilDays: 6, bureauPrice: 450, bureauDays: 4, isActive: true },
  { wilayaNumber: 58, wilayaName: "In Guezzam",           domicilPrice: 950, domicilDays: 9, bureauPrice: 650, bureauDays: 6, isActive: true },
];

export default function AdminDeliveryPage() {
  const [wilayas, setWilayas] = useState<WilayaDelivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [editId, setEditId] = useState<string | null>(null);

  const [editDp, setEditDp] = useState("");
  const [editDd, setEditDd] = useState("");
  const [editBp, setEditBp] = useState("");
  const [editBd, setEditBd] = useState("");

  const loadWilayas = async () => {
    try {
      const db = getDb();
      const snap = await getDocs(collection(db, "deliveryPrices"));
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as WilayaDelivery));
      list.sort((a, b) => a.wilayaNumber - b.wilayaNumber);
      setWilayas(list);
    } catch (err) {
      console.error("Error loading delivery prices:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWilayas();
  }, []);

  const handleSeedDefaults = async () => {
    if (!confirm("This will initialize/reset all 58 Wilayas delivery pricing to standard defaults. Proceed?")) return;
    setSeeding(true);
    try {
      const db = getDb();
      const batch = writeBatch(db);

      WILAYAS_DEFAULTS.forEach((w) => {
        const ref = doc(db, "deliveryPrices", String(w.wilayaNumber));
        batch.set(ref, {
          wilayaNumber: w.wilayaNumber,
          wilayaName: w.wilayaName,
          domicilPrice: w.domicilPrice,
          domicilDays: w.domicilDays,
          bureauPrice: w.bureauPrice,
          bureauDays: w.bureauDays,
          isActive: w.isActive,
          updatedAt: new Date(),
        });
      });

      await batch.commit();
      await loadWilayas();
    } catch (err) {
      console.error("Failed to seed Wilayas:", err);
    } finally {
      setSeeding(false);
    }
  };

  const startEdit = (w: WilayaDelivery) => {
    setEditId(w.id);
    setEditDp(String(w.domicilPrice));
    setEditDd(String(w.domicilDays));
    setEditBp(String(w.bureauPrice));
    setEditBd(String(w.bureauDays));
  };

  const cancelEdit = () => {
    setEditId(null);
  };

  const saveEdit = async (w: WilayaDelivery) => {
    try {
      const db = getDb();
      const updated = {
        domicilPrice: Number(editDp) || 0,
        domicilDays: Number(editDd) || 0,
        bureauPrice: Number(editBp) || 0,
        bureauDays: Number(editBd) || 0,
        updatedAt: new Date(),
      };

      await setDoc(doc(db, "deliveryPrices", w.id), updated, { merge: true });

      setWilayas((prev) =>
        prev.map((item) => (item.id === w.id ? { ...item, ...updated } : item))
      );
      setEditId(null);
    } catch (err) {
      console.error("Failed to save delivery price update:", err);
    }
  };

  const filteredWilayas = wilayas.filter((w) => {
    const s = searchTerm.toLowerCase();
    return (
      w.wilayaName.toLowerCase().includes(s) ||
      String(w.wilayaNumber).includes(s)
    );
  });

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
          <h1 className="font-serif text-2xl font-bold text-foreground">Delivery Prices</h1>
          <p className="text-sm text-muted-foreground mt-1">Configure shipping rates and delivery times per wilaya (Algeria)</p>
        </div>
        <button
          onClick={handleSeedDefaults}
          disabled={seeding}
          className="btn-pill btn-pill--outline inline-flex items-center gap-1.5 !text-xs"
        >
          {seeding ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
          Seed 58 Wilaya Defaults
        </button>
      </div>

      {/* Controls */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
        <input
          placeholder="Search by Wilaya name or code..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-9 rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-dusty-rose-dark"
        />
      </div>

      {/* Price Grid */}
      <Card className="border-border">
        <CardContent className="p-0">
          {/* Desktop table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/20 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="p-4 w-20">Code</th>
                  <th className="p-4">Wilaya</th>
                  <th className="p-4">Home Delivery (Price / Days)</th>
                  <th className="p-4">Desk/Bureau Delivery (Price / Days)</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredWilayas.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-muted-foreground">
                      {wilayas.length === 0 ? (
                        <div className="space-y-2">
                          <p>No Wilaya data exists in database.</p>
                          <button onClick={handleSeedDefaults} className="btn-pill btn-pill--rose inline-flex !text-xs">
                            Seed Defaults Now
                          </button>
                        </div>
                      ) : (
                        "No wilayas match search criteria."
                      )}
                    </td>
                  </tr>
                ) : (
                  filteredWilayas.map((w) => {
                    const isEditing = editId === w.id;
                    return (
                      <tr key={w.id} className="border-b border-border/50 hover:bg-muted/10">
                        <td className="p-4 font-mono font-bold text-foreground">
                          #{String(w.wilayaNumber).padStart(2, "0")}
                        </td>
                        <td className="p-4 font-serif text-sm font-semibold text-foreground">
                          {w.wilayaName}
                        </td>

                        {/* Domicile / Home Delivery */}
                        <td className="p-4">
                          {isEditing ? (
                            <div className="flex items-center gap-2 max-w-[200px]">
                              <input
                                type="number"
                                value={editDp}
                                onChange={(e) => setEditDp(e.target.value)}
                                className="w-20 rounded border border-border px-2 py-0.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-dusty-rose-dark"
                                placeholder="Price"
                              />
                              <span className="text-xs text-muted-foreground">DZD</span>
                              <input
                                type="number"
                                value={editDd}
                                onChange={(e) => setEditDd(e.target.value)}
                                className="w-12 rounded border border-border px-2 py-0.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-dusty-rose-dark"
                                placeholder="Days"
                              />
                              <span className="text-xs text-muted-foreground">days</span>
                            </div>
                          ) : (
                            <span className="text-foreground">
                              {w.domicilPrice.toLocaleString()} DZD <span className="text-xs text-muted-foreground">({w.domicilDays} days)</span>
                            </span>
                          )}
                        </td>

                        {/* Bureau / Desk Delivery */}
                        <td className="p-4">
                          {isEditing ? (
                            <div className="flex items-center gap-2 max-w-[200px]">
                              <input
                                type="number"
                                value={editBp}
                                onChange={(e) => setEditBp(e.target.value)}
                                className="w-20 rounded border border-border px-2 py-0.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-dusty-rose-dark"
                                placeholder="Price"
                              />
                              <span className="text-xs text-muted-foreground">DZD</span>
                              <input
                                type="number"
                                value={editBd}
                                onChange={(e) => setEditBd(e.target.value)}
                                className="w-12 rounded border border-border px-2 py-0.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-dusty-rose-dark"
                                placeholder="Days"
                              />
                              <span className="text-xs text-muted-foreground">days</span>
                            </div>
                          ) : (
                            <span className="text-foreground">
                              {w.bureauPrice.toLocaleString()} DZD <span className="text-xs text-muted-foreground">({w.bureauDays} days)</span>
                            </span>
                          )}
                        </td>

                        <td className="p-4 text-right">
                          {isEditing ? (
                            <div className="flex justify-end gap-2">
                              <button
                                onClick={() => saveEdit(w)}
                                className="p-2 rounded bg-emerald-50 text-emerald-600 border border-emerald-200 hover:bg-emerald-100"
                              >
                                <Check size={16} />
                              </button>
                              <button
                                onClick={cancelEdit}
                                className="p-2 rounded bg-red-50 text-red-600 border border-red-200 hover:bg-red-100"
                              >
                                <X size={16} />
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => startEdit(w)}
                              className="inline-flex rounded border border-border px-2.5 py-1 text-xs font-semibold hover:bg-muted text-foreground"
                            >
                              Edit Pricing
                            </button>
                          )}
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
            {filteredWilayas.length === 0 ? (
              <p className="py-8 text-center text-muted-foreground">
                {wilayas.length === 0 ? "No Wilaya data exists." : "No wilayas match search criteria."}
              </p>
            ) : (
              filteredWilayas.map((w) => {
                const isEditing = editId === w.id;
                return (
                  <div key={w.id} className="rounded-lg border border-border bg-background p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-mono font-bold text-foreground">
                        #{String(w.wilayaNumber).padStart(2, "0")}
                      </span>
                      <span className="font-serif text-sm font-semibold text-foreground">{w.wilayaName}</span>
                    </div>

                    {isEditing ? (
                      <div className="space-y-3">
                        <div>
                          <label className="text-xs font-medium text-muted-foreground">Home Delivery</label>
                          <div className="mt-1 flex items-center gap-2">
                            <input
                              type="number"
                              value={editDp}
                              onChange={(e) => setEditDp(e.target.value)}
                              className="flex-1 rounded border border-border px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-dusty-rose-dark"
                              placeholder="Price"
                            />
                            <span className="text-xs text-muted-foreground">DZD</span>
                            <input
                              type="number"
                              value={editDd}
                              onChange={(e) => setEditDd(e.target.value)}
                              className="w-16 rounded border border-border px-2 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-dusty-rose-dark"
                              placeholder="Days"
                            />
                            <span className="text-xs text-muted-foreground">days</span>
                          </div>
                        </div>
                        <div>
                          <label className="text-xs font-medium text-muted-foreground">Bureau Delivery</label>
                          <div className="mt-1 flex items-center gap-2">
                            <input
                              type="number"
                              value={editBp}
                              onChange={(e) => setEditBp(e.target.value)}
                              className="flex-1 rounded border border-border px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-dusty-rose-dark"
                              placeholder="Price"
                            />
                            <span className="text-xs text-muted-foreground">DZD</span>
                            <input
                              type="number"
                              value={editBd}
                              onChange={(e) => setEditBd(e.target.value)}
                              className="w-16 rounded border border-border px-2 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-dusty-rose-dark"
                              placeholder="Days"
                            />
                            <span className="text-xs text-muted-foreground">days</span>
                          </div>
                        </div>
                        <div className="flex gap-2 pt-1">
                          <button
                            onClick={() => saveEdit(w)}
                            className="flex flex-1 items-center justify-center gap-1.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-2.5 text-sm font-semibold hover:bg-emerald-100"
                          >
                            <Check size={16} /> Save
                          </button>
                          <button
                            onClick={cancelEdit}
                            className="flex flex-1 items-center justify-center gap-1.5 rounded-md bg-red-50 text-red-600 border border-red-200 px-3 py-2.5 text-sm font-semibold hover:bg-red-100"
                          >
                            <X size={16} /> Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Home:</span>
                          <span className="font-medium">{w.domicilPrice.toLocaleString()} DZD ({w.domicilDays} days)</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Bureau:</span>
                          <span className="font-medium">{w.bureauPrice.toLocaleString()} DZD ({w.bureauDays} days)</span>
                        </div>
                        <button
                          onClick={() => startEdit(w)}
                          className="mt-2 flex w-full items-center justify-center rounded-md border border-border px-3 py-2.5 text-sm font-medium text-foreground hover:bg-muted"
                        >
                          Edit Pricing
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
