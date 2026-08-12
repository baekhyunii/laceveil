"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { getDb } from "@/lib/firebase/client";
import {
  ImageUpload,
  SpecificationsEditor,
  AvailabilityTypeEditor,
  ColorEditor,
} from "@/components/admin";
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  X,
  Loader2,
  Package,
  ChevronDown,
} from "lucide-react";
import type {
  Product,
  Category,
  AvailabilityType,
  ProductSpecification,
  ProductColor,
} from "@/types";

/* ── Empty product form ───────────────────────────────────────────── */

interface ProductForm {
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  categoryId: string;
  categoryName: string;
  subcategoryId: string;
  subcategoryName: string;
  images: string[];
  specifications: ProductSpecification[];
  colors: ProductColor[];
  price: number;
  depositPercentage: number;
  availabilityType: AvailabilityType;
  stock: number;
  productionTimeDays: number;
  preOrderBatchDate: string;
  preOrderSlotsTotal: number;
  preOrderSlotsFilled: number;
  materials: string;
  careInstructions: string;
  isFeatured: boolean;
  isNew: boolean;
  isBestSeller: boolean;
  isCustomPiece: boolean;
  tags: string;
  sku: string;
  weight: number;
}

const EMPTY_FORM: ProductForm = {
  name: "",
  slug: "",
  shortDescription: "",
  description: "",
  categoryId: "",
  categoryName: "",
  subcategoryId: "",
  subcategoryName: "",
  images: [],
  specifications: [],
  colors: [],
  price: 0,
  depositPercentage: 50,
  availabilityType: "in_stock",
  stock: 0,
  productionTimeDays: 14,
  preOrderBatchDate: "",
  preOrderSlotsTotal: 10,
  preOrderSlotsFilled: 0,
  materials: "",
  careInstructions: "",
  isFeatured: false,
  isNew: false,
  isBestSeller: false,
  isCustomPiece: false,
  tags: "",
  sku: "",
  weight: 0,
};

function productToForm(p: Product): ProductForm {
  return {
    name: p.name,
    slug: p.slug,
    shortDescription: p.shortDescription,
    description: p.description,
    categoryId: p.categoryId ?? "",
    categoryName: p.category ?? "",
    subcategoryId: p.subcategoryId ?? "",
    subcategoryName: p.subcategory ?? "",
    images: p.images ?? [],
    specifications: p.specifications ?? [],
    colors: p.colors ?? [],
    price: p.price ?? 0,
    depositPercentage: p.depositPercentage ?? 50,
    availabilityType: p.availabilityType ?? "in_stock",
    stock: p.stock ?? 0,
    productionTimeDays: p.productionTimeDays ?? 14,
    preOrderBatchDate: p.preOrderBatchDate
      ? typeof p.preOrderBatchDate.toDate === "function"
        ? p.preOrderBatchDate.toDate().toISOString().split("T")[0]
        : ""
      : "",
    preOrderSlotsTotal: p.preOrderSlotsTotal ?? 10,
    preOrderSlotsFilled: p.preOrderSlotsFilled ?? 0,
    materials: (p.materials ?? []).join(", "),
    careInstructions: p.careInstructions ?? "",
    isFeatured: p.isFeatured ?? false,
    isNew: p.isNew ?? false,
    isBestSeller: p.isBestSeller ?? false,
    isCustomPiece: p.isCustomPiece ?? false,
    tags: (p.tags ?? []).join(", "),
    sku: p.sku ?? "",
    weight: p.weight ?? 0,
  };
}

function formToFirestore(f: ProductForm) {
  return {
    name: f.name,
    slug: f.slug || f.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    shortDescription: f.shortDescription,
    description: f.description,
    categoryId: f.categoryId,
    category: f.categoryName,
    subcategoryId: f.subcategoryId,
    subcategory: f.subcategoryName,
    images: f.images,
    specifications: f.specifications,
    colors: f.colors,
    price: f.price,
    depositPercentage: f.depositPercentage,
    availabilityType: f.availabilityType,
    stock: f.availabilityType === "in_stock" ? f.stock : 0,
    productionTimeDays: f.availabilityType === "made_to_order" ? f.productionTimeDays : 0,
    preOrderBatchDate:
      f.availabilityType === "pre_order" && f.preOrderBatchDate
        ? new Date(f.preOrderBatchDate)
        : null,
    preOrderSlotsTotal: f.availabilityType === "pre_order" ? f.preOrderSlotsTotal : 0,
    preOrderSlotsFilled: f.availabilityType === "pre_order" ? f.preOrderSlotsFilled : 0,
    materials: f.materials
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    careInstructions: f.careInstructions,
    isFeatured: f.isFeatured,
    isNew: f.isNew,
    isBestSeller: f.isBestSeller,
    isCustomPiece: f.isCustomPiece,
    tags: f.tags
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    sku: f.sku,
    weight: f.weight,
    currency: "DZD" as const,
    rating: 0,
    reviewCount: 0,
    salesCount: 0,
    updatedAt: serverTimestamp(),
  };
}

/* ── Page ─────────────────────────────────────────────────────────── */

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  /* ── Load data ──────────────────────────────────────────────────── */
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const db = getDb();
        const [prodSnap, catSnap] = await Promise.all([
          getDocs(query(collection(db, "products"), orderBy("createdAt", "desc"))),
          getDocs(query(collection(db, "categories"), orderBy("order", "asc"))),
        ]);
        if (!cancelled) {
          setProducts(
            prodSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Product))
          );
          setCategories(
            catSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Category))
          );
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

  /* ── Filtered list ──────────────────────────────────────────────── */
  const filtered = useMemo(() => {
    return products.filter((p) => {
      const matchSearch =
        !search ||
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.sku?.toLowerCase().includes(search.toLowerCase());
      const matchCat = !filterCat || p.categoryId === filterCat;
      return matchSearch && matchCat;
    });
  }, [products, search, filterCat]);

  /* ── Subcategories for selected category ────────────────────────── */
  const subcategories = useMemo(() => {
    return categories.filter((c) => c.parentId === form.categoryId);
  }, [categories, form.categoryId]);

  /* ── Handlers ───────────────────────────────────────────────────── */
  const openCreate = useCallback(() => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
  }, []);

  const openEdit = useCallback((p: Product) => {
    setEditingId(p.id);
    setForm(productToForm(p));
    setShowForm(true);
  }, []);

  const closeForm = useCallback(() => {
    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
  }, []);

  const handleSave = useCallback(async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      const db = getDb();
      const data = formToFirestore(form);
      if (editingId) {
        await updateDoc(doc(db, "products", editingId), data);
        setProducts((prev) =>
          prev.map((p) =>
            p.id === editingId ? { ...p, ...data } as Product : p
          )
        );
      } else {
        const ref = await addDoc(collection(db, "products"), {
          ...data,
          createdAt: serverTimestamp(),
        });
        setProducts((prev) => [
          { id: ref.id, ...data, createdAt: Timestamp.now() } as Product,
          ...prev,
        ]);
      }
      closeForm();
    } catch {
      // silent
    } finally {
      setSaving(false);
    }
  }, [form, editingId, closeForm]);

  const handleDelete = useCallback(async (id: string) => {
    setDeleting(id);
    try {
      const db = getDb();
      await deleteDoc(doc(db, "products", id));
      setProducts((prev) => prev.filter((p) => p.id !== id));
    } catch {
      // silent
    } finally {
      setDeleting(null);
    }
  }, []);

  const updateField = useCallback(
    <K extends keyof ProductForm>(key: K, value: ProductForm[K]) => {
      setForm((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  /* ── Render ──────────────────────────────────────────────────────── */
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-2xl font-bold">Products</h1>
        <button onClick={openCreate} className="btn-pill btn-pill--dark gap-2 text-sm">
          <Plus size={16} />
          Add Product
        </button>
      </div>

      {/* Search + filter */}
      <div className="mt-4 flex flex-wrap gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search products…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-md border border-border bg-background pl-9 pr-3 py-2 text-sm placeholder:text-muted-foreground focus:border-dusty-rose focus:outline-none focus:ring-1 focus:ring-dusty-rose"
          />
        </div>
        <div className="relative">
          <select
            value={filterCat}
            onChange={(e) => setFilterCat(e.target.value)}
            className="appearance-none rounded-md border border-border bg-background px-3 py-2 pr-8 text-sm focus:border-dusty-rose focus:outline-none focus:ring-1 focus:ring-dusty-rose"
          >
            <option value="">All Categories</option>
            {categories.filter((c) => !c.parentId).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <ChevronDown size={14} className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
        </div>
      </div>

      {/* Product list */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={24} className="animate-spin text-muted-foreground" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-4 py-20 text-center">
          <Package size={48} className="text-muted-foreground/30" />
          <p className="text-muted-foreground">No products found.</p>
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="mt-6 hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <th className="pb-3 pr-4">Product</th>
                  <th className="pb-3 pr-4">Category</th>
                  <th className="pb-3 pr-4">Price</th>
                  <th className="pb-3 pr-4">Availability</th>
                  <th className="pb-3 pr-4">Stock</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.id} className="border-b border-border last:border-0">
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 shrink-0 overflow-hidden rounded bg-muted">
                          {p.images?.[0] ? (
                            <img src={p.images[0]} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-muted-foreground/30">
                              <Package size={16} />
                            </div>
                          )}
                        </div>
                        <div>
                          <p className="font-medium">{p.name}</p>
                          <p className="text-xs text-muted-foreground">{p.sku}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-muted-foreground">{p.category}</td>
                    <td className="py-3 pr-4 font-medium">{p.price.toLocaleString()} DZD</td>
                    <td className="py-3 pr-4">
                      <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium capitalize">
                        {p.availabilityType.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-muted-foreground">
                      {p.availabilityType === "in_stock"
                        ? p.stock
                        : p.availabilityType === "pre_order"
                          ? `${p.preOrderSlotsFilled}/${p.preOrderSlotsTotal}`
                          : "—"}
                    </td>
                    <td className="py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openEdit(p)}
                          className="rounded p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => handleDelete(p.id)}
                          disabled={deleting === p.id}
                          className="rounded p-2 text-muted-foreground hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                        >
                          {deleting === p.id ? (
                            <Loader2 size={16} className="animate-spin" />
                          ) : (
                            <Trash2 size={16} />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="mt-6 space-y-3 md:hidden">
            {filtered.map((p) => (
              <div key={p.id} className="rounded-lg border border-border bg-background p-4">
                <div className="flex items-start gap-3">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded bg-muted">
                    {p.images?.[0] ? (
                      <img src={p.images[0]} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-muted-foreground/30">
                        <Package size={20} />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-sm">{p.name}</p>
                    <p className="text-xs text-muted-foreground">{p.sku || p.category}</p>
                    <p className="mt-1 font-semibold text-sm">{p.price.toLocaleString()} DZD</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium capitalize">
                        {p.availabilityType.replace(/_/g, " ")}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {p.availabilityType === "in_stock"
                          ? `Stock: ${p.stock}`
                          : p.availabilityType === "pre_order"
                            ? `${p.preOrderSlotsFilled}/${p.preOrderSlotsTotal} slots`
                            : "Made to order"}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={() => openEdit(p)}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-md border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-muted"
                  >
                    <Edit2 size={14} />
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(p.id)}
                    disabled={deleting === p.id}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-md border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    {deleting === p.id ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Trash2 size={14} />
                    )}
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* ── Create/Edit Modal ──────────────────────────────────────── */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 pt-0 pb-0 md:pt-10 md:pb-10">
          <div className="relative flex min-h-screen w-full flex-col rounded-none border-border bg-background shadow-xl md:min-h-0 md:max-w-3xl md:rounded-lg md:border md:mx-4">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-border px-4 py-3 md:px-6 md:py-4">
              <h2 className="font-serif text-lg font-semibold">
                {editingId ? "Edit Product" : "Create Product"}
              </h2>
              <button
                onClick={closeForm}
                className="rounded p-2 text-muted-foreground hover:bg-muted"
              >
                <X size={20} />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-4 py-4 md:max-h-[70vh] md:px-6 md:py-5">
              <div className="space-y-6">
                {/* Basic info */}
                <Section title="Basic Information">
                  <Field label="Product Name *">
                    <input
                      value={form.name}
                      onChange={(e) => updateField("name", e.target.value)}
                      placeholder="e.g. Cottage Collar"
                      className={inputCls}
                    />
                  </Field>
                  <Field label="Slug">
                    <input
                      value={form.slug}
                      onChange={(e) => updateField("slug", e.target.value)}
                      placeholder="auto-generated from name"
                      className={inputCls}
                    />
                  </Field>
                  <Field label="SKU">
                    <input
                      value={form.sku}
                      onChange={(e) => updateField("sku", e.target.value)}
                      placeholder="e.g. LC-001"
                      className={inputCls}
                    />
                  </Field>
                  <Field label="Short Description">
                    <input
                      value={form.shortDescription}
                      onChange={(e) => updateField("shortDescription", e.target.value)}
                      placeholder="Brief one-liner"
                      className={inputCls}
                    />
                  </Field>
                  <Field label="Description">
                    <textarea
                      rows={4}
                      value={form.description}
                      onChange={(e) => updateField("description", e.target.value)}
                      placeholder="Full product description…"
                      className={inputCls}
                    />
                  </Field>
                </Section>

                {/* Category */}
                <Section title="Category">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Category">
                      <select
                        value={form.categoryId}
                        onChange={(e) => {
                          const cat = categories.find((c) => c.id === e.target.value);
                          updateField("categoryId", e.target.value);
                          updateField("categoryName", cat?.name ?? "");
                          updateField("subcategoryId", "");
                          updateField("subcategoryName", "");
                        }}
                        className={inputCls}
                      >
                        <option value="">Select category</option>
                        {categories
                          .filter((c) => !c.parentId)
                          .map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                      </select>
                    </Field>
                    <Field label="Subcategory">
                      <select
                        value={form.subcategoryId}
                        onChange={(e) => {
                          const sub = subcategories.find((c) => c.id === e.target.value);
                          updateField("subcategoryId", e.target.value);
                          updateField("subcategoryName", sub?.name ?? "");
                        }}
                        className={inputCls}
                        disabled={!form.categoryId}
                      >
                        <option value="">Select subcategory</option>
                        {subcategories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </Field>
                  </div>
                </Section>

                {/* Images */}
                <Section title="Images">
                  <ImageUpload
                    value={form.images}
                    onChange={(urls) => updateField("images", urls)}
                    path="products"
                    max={8}
                  />
                </Section>

                {/* Materials & Care */}
                <Section title="Materials & Care">
                  <Field label="Materials (comma-separated)">
                    <input
                      value={form.materials}
                      onChange={(e) => updateField("materials", e.target.value)}
                      placeholder="e.g. Cotton, Lace, Silk"
                      className={inputCls}
                    />
                  </Field>
                  <Field label="Care Instructions">
                    <textarea
                      rows={3}
                      value={form.careInstructions}
                      onChange={(e) => updateField("careInstructions", e.target.value)}
                      placeholder="Hand wash cold, air dry…"
                      className={inputCls}
                    />
                  </Field>
                </Section>

                {/* Specifications */}
                <Section title="Specifications">
                  <SpecificationsEditor
                    value={form.specifications}
                    onChange={(specs) => updateField("specifications", specs)}
                  />
                </Section>

                {/* Colors */}
                <Section title="Colors">
                  <ColorEditor
                    value={form.colors}
                    onChange={(colors) => updateField("colors", colors)}
                  />
                </Section>

                {/* Availability */}
                <Section title="Availability">
                  <AvailabilityTypeEditor
                    availabilityType={form.availabilityType}
                    onTypeChange={(t) => updateField("availabilityType", t)}
                    stock={form.stock}
                    onStockChange={(v) => updateField("stock", v)}
                    productionTimeDays={form.productionTimeDays}
                    onProductionTimeChange={(v) => updateField("productionTimeDays", v)}
                    preOrderBatchDate={form.preOrderBatchDate}
                    onBatchDateChange={(v) => updateField("preOrderBatchDate", v)}
                    preOrderSlotsTotal={form.preOrderSlotsTotal}
                    onSlotsTotalChange={(v) => updateField("preOrderSlotsTotal", v)}
                    preOrderSlotsFilled={form.preOrderSlotsFilled}
                    onSlotsFilledChange={(v) => updateField("preOrderSlotsFilled", v)}
                  />
                </Section>

                {/* Pricing */}
                <Section title="Pricing">
                  <div className="grid gap-4 sm:grid-cols-3">
                    <Field label="Price (DZD) *">
                      <input
                        type="number"
                        min={0}
                        value={form.price}
                        onChange={(e) =>
                          updateField("price", Math.max(0, Number(e.target.value) || 0))
                        }
                        className={inputCls}
                      />
                    </Field>
                    <Field label="Deposit % (default 50)">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={form.depositPercentage}
                        onChange={(e) =>
                          updateField(
                            "depositPercentage",
                            Math.min(100, Math.max(0, Number(e.target.value) || 0))
                          )
                        }
                        className={inputCls}
                      />
                    </Field>
                    <Field label="Weight (g)">
                      <input
                        type="number"
                        min={0}
                        value={form.weight}
                        onChange={(e) =>
                          updateField("weight", Math.max(0, Number(e.target.value) || 0))
                        }
                        className={inputCls}
                      />
                    </Field>
                  </div>
                </Section>

                {/* Tags */}
                <Section title="Tags & Flags">
                  <Field label="Tags (comma-separated)">
                    <input
                      value={form.tags}
                      onChange={(e) => updateField("tags", e.target.value)}
                      placeholder="e.g. cottagecore, summer, bridal"
                      className={inputCls}
                    />
                  </Field>
                  <div className="flex flex-wrap gap-4">
                    <Checkbox
                      label="Featured"
                      checked={form.isFeatured}
                      onChange={(v) => updateField("isFeatured", v)}
                    />
                    <Checkbox
                      label="New"
                      checked={form.isNew}
                      onChange={(v) => updateField("isNew", v)}
                    />
                    <Checkbox
                      label="Best Seller"
                      checked={form.isBestSeller}
                      onChange={(v) => updateField("isBestSeller", v)}
                    />
                    <Checkbox
                      label="Custom Piece"
                      checked={form.isCustomPiece}
                      onChange={(v) => updateField("isCustomPiece", v)}
                    />
                  </div>
                </Section>
              </div>
            </div>

            {/* Footer */}
            <div className="sticky bottom-0 flex items-center justify-end gap-3 border-t border-border bg-background px-4 py-3 md:px-6 md:py-4">
              <button
                onClick={closeForm}
                className="btn-pill btn-pill--outline text-sm"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving || !form.name.trim()}
                className="btn-pill btn-pill--dark gap-2 text-sm disabled:opacity-40"
              >
                {saving && <Loader2 size={14} className="animate-spin" />}
                {editingId ? "Save Changes" : "Create Product"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Helpers ──────────────────────────────────────────────────────── */

const inputCls =
  "w-full rounded-md border border-border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:border-dusty-rose focus:outline-none focus:ring-1 focus:ring-dusty-rose";

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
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

function Checkbox({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="inline-flex items-center gap-2 text-sm">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 rounded border-border accent-dusty-rose"
      />
      {label}
    </label>
  );
}
