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
import { Card, CardContent } from "@/components/ui";
import { ImageUpload } from "@/components/admin";
import {
  Plus,
  Edit2,
  Trash2,
  X,
  Loader2,
  FolderTree,
  GripVertical,
  ChevronRight,
} from "lucide-react";
import type { Category } from "@/types";

/* ── Form state ───────────────────────────────────────────────────── */

interface CategoryForm {
  name: string;
  slug: string;
  description: string;
  image: string[];
  parentId: string;
  order: number;
  isActive: boolean;
}

const EMPTY_FORM: CategoryForm = {
  name: "",
  slug: "",
  description: "",
  image: [],
  parentId: "",
  order: 0,
  isActive: true,
};

function catToForm(c: Category): CategoryForm {
  return {
    name: c.name,
    slug: c.slug,
    description: c.description ?? "",
    image: c.image ? [c.image] : [],
    parentId: c.parentId ?? "",
    order: c.order ?? 0,
    isActive: c.isActive ?? true,
  };
}

/* ── Page ─────────────────────────────────────────────────────────── */

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CategoryForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  /* ── Load ─────────────────────────────────────────────────────── */
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const db = getDb();
        const snap = await getDocs(
          query(collection(db, "categories"), orderBy("order", "asc"))
        );
        if (!cancelled) {
          setCategories(
            snap.docs.map((d) => ({ id: d.id, ...d.data() } as Category))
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

  /* ── Derived hierarchy ─────────────────────────────────────────── */
  const parentCategories = useMemo(
    () => categories.filter((c) => !c.parentId),
    [categories]
  );

  const childrenMap = useMemo(() => {
    const map: Record<string, Category[]> = {};
    for (const c of categories) {
      if (c.parentId) {
        if (!map[c.parentId]) map[c.parentId] = [];
        map[c.parentId].push(c);
      }
    }
    return map;
  }, [categories]);

  /* ── Handlers ─────────────────────────────────────────────────── */
  const openCreate = useCallback((parentId?: string) => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, parentId: parentId ?? "" });
    setShowForm(true);
  }, []);

  const openEdit = useCallback((c: Category) => {
    setEditingId(c.id);
    setForm(catToForm(c));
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
      const data = {
        name: form.name,
        slug: form.slug || form.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        description: form.description,
        image: form.image[0] ?? "",
        parentId: form.parentId || null,
        order: form.order,
        isActive: form.isActive,
        updatedAt: serverTimestamp(),
      };

      if (editingId) {
        await updateDoc(doc(db, "categories", editingId), data);
        setCategories((prev) =>
          prev.map((c) => (c.id === editingId ? { ...c, ...data } as Category : c))
        );
      } else {
        const ref = await addDoc(collection(db, "categories"), {
          ...data,
          createdAt: serverTimestamp(),
        });
        setCategories((prev) => [
          ...prev,
          { id: ref.id, ...data, createdAt: Timestamp.now() } as Category,
        ]);
      }
      closeForm();
    } catch {
      // silent
    } finally {
      setSaving(false);
    }
  }, [form, editingId, closeForm]);

  const handleDelete = useCallback(
    async (id: string) => {
      const children = childrenMap[id] ?? [];
      if (children.length > 0) {
        alert("Cannot delete a category that has subcategories. Remove them first.");
        return;
      }
      setDeleting(id);
      try {
        const db = getDb();
        await deleteDoc(doc(db, "categories", id));
        setCategories((prev) => prev.filter((c) => c.id !== id));
      } catch {
        // silent
      } finally {
        setDeleting(null);
      }
    },
    [childrenMap]
  );

  const updateField = useCallback(
    <K extends keyof CategoryForm>(key: K, value: CategoryForm[K]) => {
      setForm((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  /* ── Render ──────────────────────────────────────────────────────── */
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-2xl font-bold">Categories</h1>
        <button
          onClick={() => openCreate()}
          className="btn-pill btn-pill--dark gap-2 text-sm"
        >
          <Plus size={16} />
          Add Category
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={24} className="animate-spin text-muted-foreground" />
        </div>
      ) : parentCategories.length === 0 ? (
        <div className="flex flex-col items-center gap-4 py-20 text-center">
          <FolderTree size={48} className="text-muted-foreground/30" />
          <p className="text-muted-foreground">No categories yet.</p>
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {parentCategories.map((parent) => {
            const children = childrenMap[parent.id] ?? [];
            return (
              <div key={parent.id}>
                {/* Parent row */}
                <Card>
                  <CardContent className="flex items-center gap-3 p-4">
                    <GripVertical size={16} className="shrink-0 text-muted-foreground/30" />
                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded bg-muted">
                      {parent.image ? (
                        <img src={parent.image} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-muted-foreground/30">
                          <FolderTree size={16} />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{parent.name}</span>
                        <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                          #{parent.order}
                        </span>
                        {!parent.isActive && (
                          <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-medium text-red-600">
                            Inactive
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {children.length} subcategories
                        {parent.description && ` · ${parent.description}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openCreate(parent.id)}
                        className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                        title="Add subcategory"
                      >
                        <Plus size={14} />
                      </button>
                      <button
                        onClick={() => openEdit(parent)}
                        className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        onClick={() => handleDelete(parent.id)}
                        disabled={deleting === parent.id}
                        className="rounded p-1.5 text-muted-foreground hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                      >
                        {deleting === parent.id ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <Trash2 size={14} />
                        )}
                      </button>
                    </div>
                  </CardContent>
                </Card>

                {/* Children */}
                {children.length > 0 && (
                  <div className="ml-8 mt-2 space-y-2">
                    {children.map((child) => (
                      <Card key={child.id}>
                        <CardContent className="flex items-center gap-3 p-3">
                          <ChevronRight size={14} className="shrink-0 text-muted-foreground/30" />
                          <div className="h-8 w-8 shrink-0 overflow-hidden rounded bg-muted">
                            {child.image ? (
                              <img src={child.image} alt="" className="h-full w-full object-cover" />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-muted-foreground/30">
                                <FolderTree size={12} />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium">{child.name}</span>
                              <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                                #{child.order}
                              </span>
                              {!child.isActive && (
                                <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-medium text-red-600">
                                  Inactive
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => openEdit(child)}
                              className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                            >
                              <Edit2 size={14} />
                            </button>
                            <button
                              onClick={() => handleDelete(child.id)}
                              disabled={deleting === child.id}
                              className="rounded p-1.5 text-muted-foreground hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                            >
                              {deleting === child.id ? (
                                <Loader2 size={14} className="animate-spin" />
                              ) : (
                                <Trash2 size={14} />
                              )}
                            </button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ── Create/Edit Modal ───────────────────────────────────────── */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 pt-0 pb-0 md:pt-10 md:pb-10">
          <div className="relative flex min-h-screen w-full flex-col rounded-none border-border bg-background shadow-xl md:min-h-0 md:max-w-lg md:rounded-lg md:border md:mx-4">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-border px-4 py-3 md:px-6 md:py-4">
              <h2 className="font-serif text-lg font-semibold">
                {editingId ? "Edit Category" : "Create Category"}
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
              <div className="space-y-4">
                <Field label="Category Name *">
                  <input
                    value={form.name}
                    onChange={(e) => updateField("name", e.target.value)}
                    placeholder="e.g. Accessories"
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

                <Field label="Description">
                  <textarea
                    rows={2}
                    value={form.description}
                    onChange={(e) => updateField("description", e.target.value)}
                    placeholder="Brief description…"
                    className={inputCls}
                  />
                </Field>

                <ImageUpload
                  value={form.image}
                  onChange={(urls) => updateField("image", urls.slice(0, 1))}
                  path="categories"
                  max={1}
                  label="Category Image"
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Parent Category">
                    <select
                      value={form.parentId}
                      onChange={(e) => updateField("parentId", e.target.value)}
                      className={inputCls}
                    >
                      <option value="">None (top-level)</option>
                      {parentCategories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </Field>

                  <Field label="Sort Order">
                    <input
                      type="number"
                      min={0}
                      value={form.order}
                      onChange={(e) =>
                        updateField("order", Math.max(0, Number(e.target.value) || 0))
                      }
                      className={inputCls}
                    />
                  </Field>
                </div>

                <label className="inline-flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => updateField("isActive", e.target.checked)}
                    className="h-4 w-4 rounded border-border accent-dusty-rose"
                  />
                  Active
                </label>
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
                {editingId ? "Save Changes" : "Create Category"}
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

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium">{label}</label>
      {children}
    </div>
  );
}
