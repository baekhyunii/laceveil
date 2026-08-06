"use client";

import { useEffect, useState } from "react";
import {
  collection,
  getDocs,
  updateDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
} from "firebase/firestore";
import { getDb } from "@/lib/firebase/client";
import { Card, CardContent } from "@/components/ui";
import { Trash2, Loader2, Star, StarOff, Check, X } from "lucide-react";
import type { Testimonial } from "@/types";

export default function AdminTestimonialsPage() {
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = async () => {
    try {
      const db = getDb();
      const snap = await getDocs(
        query(collection(db, "testimonials"), orderBy("createdAt", "desc"))
      );
      setTestimonials(
        snap.docs.map((d) => ({ id: d.id, ...d.data() } as Testimonial))
      );
    } catch (err) {
      console.error("Error fetching testimonials:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const toggleApproved = async (t: Testimonial) => {
    try {
      const db = getDb();
      await updateDoc(doc(db, "testimonials", t.id), {
        isApproved: !t.isApproved,
        updatedAt: new Date(),
      });
      setTestimonials((prev) =>
        prev.map((item) =>
          item.id === t.id ? { ...item, isApproved: !item.isApproved } : item
        )
      );
    } catch (err) {
      console.error("Failed to toggle approval:", err);
    }
  };

  const toggleFeatured = async (t: Testimonial) => {
    try {
      const db = getDb();
      await updateDoc(doc(db, "testimonials", t.id), {
        isFeatured: !t.isFeatured,
        updatedAt: new Date(),
      });
      setTestimonials((prev) =>
        prev.map((item) =>
          item.id === t.id ? { ...item, isFeatured: !item.isFeatured } : item
        )
      );
    } catch (err) {
      console.error("Failed to toggle featured:", err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this testimonial?")) return;
    setDeletingId(id);
    try {
      const db = getDb();
      await deleteDoc(doc(db, "testimonials", id));
      setTestimonials((prev) => prev.filter((t) => t.id !== id));
    } catch (err) {
      console.error("Failed to delete testimonial:", err);
    } finally {
      setDeletingId(null);
    }
  };

  const renderStars = (rating: number) =>
    Array.from({ length: 5 }, (_, i) =>
      i < rating ? (
        <Star key={i} size={14} className="fill-gold-accent text-gold-accent" />
      ) : (
        <StarOff key={i} size={14} className="text-muted-foreground/30" />
      )
    );

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={32} className="animate-spin text-dusty-rose-dark" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-foreground">Testimonials</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage customer reviews and featured testimonials
        </p>
      </div>

      <Card className="border-border">
        <CardContent className="p-0">
          {/* Desktop table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/20 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="p-4">Author</th>
                  <th className="p-4">Rating</th>
                  <th className="p-4">Review</th>
                  <th className="p-4">Product</th>
                  <th className="p-4">Approved</th>
                  <th className="p-4">Featured</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {testimonials.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-muted-foreground">
                      No testimonials yet.
                    </td>
                  </tr>
                ) : (
                  testimonials.map((t) => (
                    <tr key={t.id} className="border-b border-border/50 hover:bg-muted/10">
                      <td className="p-4 font-medium text-foreground">
                        <div className="flex items-center gap-2">
                          {t.authorImage ? (
                            <img
                              src={t.authorImage}
                              alt=""
                              className="h-7 w-7 rounded-full object-cover"
                            />
                          ) : (
                            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-muted text-xs font-bold">
                              {t.authorName?.charAt(0) || "?"}
                            </div>
                          )}
                          {t.authorName}
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-0.5">{renderStars(t.rating)}</div>
                      </td>
                      <td className="p-4 text-muted-foreground max-w-xs truncate">
                        {t.body}
                      </td>
                      <td className="p-4 text-xs text-muted-foreground">
                        {t.productSlug || "—"}
                      </td>
                      <td className="p-4">
                        <button
                          onClick={() => toggleApproved(t)}
                          className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold uppercase tracking-wider border ${
                            t.isApproved
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-red-50 text-red-700 border-red-200"
                          }`}
                        >
                          {t.isApproved ? <Check size={10} className="mr-0.5" /> : <X size={10} className="mr-0.5" />}
                          {t.isApproved ? "Yes" : "No"}
                        </button>
                      </td>
                      <td className="p-4">
                        <button
                          onClick={() => toggleFeatured(t)}
                          className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold uppercase tracking-wider border ${
                            t.isFeatured
                              ? "bg-gold-accent/10 text-gold-accent border-gold-accent/30"
                              : "bg-muted text-muted-foreground border-border"
                          }`}
                        >
                          <Star size={10} className="mr-0.5" />
                          {t.isFeatured ? "Yes" : "No"}
                        </button>
                      </td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => handleDelete(t.id)}
                          disabled={deletingId === t.id}
                          className="inline-flex rounded bg-red-50 border border-red-200 px-2.5 py-1 text-xs font-semibold hover:bg-red-100 text-red-600 disabled:opacity-50"
                        >
                          {deletingId === t.id ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="space-y-3 p-4 md:hidden">
            {testimonials.length === 0 ? (
              <p className="py-8 text-center text-muted-foreground">No testimonials yet.</p>
            ) : (
              testimonials.map((t) => (
                <div key={t.id} className="rounded-lg border border-border bg-background p-4">
                  <div className="flex items-start gap-3 mb-2">
                    {t.authorImage ? (
                      <img src={t.authorImage} alt="" className="h-10 w-10 rounded-full object-cover" />
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-sm font-bold">
                        {t.authorName?.charAt(0) || "?"}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-sm">{t.authorName}</p>
                      <div className="flex items-center gap-0.5 mt-0.5">{renderStars(t.rating)}</div>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground line-clamp-3 mb-3">{t.body}</p>
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    <button
                      onClick={() => toggleApproved(t)}
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold uppercase tracking-wider border ${
                        t.isApproved
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-red-50 text-red-700 border-red-200"
                      }`}
                    >
                      {t.isApproved ? <Check size={10} className="mr-0.5" /> : <X size={10} className="mr-0.5" />}
                      {t.isApproved ? "Approved" : "Unapproved"}
                    </button>
                    <button
                      onClick={() => toggleFeatured(t)}
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold uppercase tracking-wider border ${
                        t.isFeatured
                          ? "bg-gold-accent/10 text-gold-accent border-gold-accent/30"
                          : "bg-muted text-muted-foreground border-border"
                      }`}
                    >
                      <Star size={10} className="mr-0.5" />
                      {t.isFeatured ? "Featured" : "Not Featured"}
                    </button>
                    {t.productSlug && (
                      <span className="text-xs text-muted-foreground">Product: {t.productSlug}</span>
                    )}
                  </div>
                  <button
                    onClick={() => handleDelete(t.id)}
                    disabled={deletingId === t.id}
                    className="flex w-full items-center justify-center gap-1.5 rounded-md bg-red-50 border border-red-200 px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-100 disabled:opacity-50"
                  >
                    {deletingId === t.id ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                    Delete
                  </button>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
