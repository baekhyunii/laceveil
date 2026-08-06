"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Mail, Phone, MapPin, Lock, Sparkles, Truck } from "lucide-react";
import { collection, getDocs, query, orderBy, doc, getDoc } from "firebase/firestore";
import { getDb } from "@/lib/firebase/client";
import { useTranslation } from "@/contexts/I18nContext";
import type { Category } from "@/types";

interface SiteSettings {
  phone: string;
  email: string;
  address: string;
  instagram: string;
  facebook: string;
  tiktok: string;
}

export default function Footer() {
  const { t } = useTranslation();
  const [categories, setCategories] = useState<Category[]>([]);
  const [site, setSite] = useState<SiteSettings | null>(null);
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const QUICK_LINKS = [
    { href: "/products", label: t("footer.shopAll") },
    { href: "/products?new=1", label: t("footer.newArrivals") },
    { href: "/products?best=1", label: t("footer.bestSellers") },
    { href: "/custom-order", label: t("footer.customOrders") },
    { href: "/about", label: t("footer.ourStory") },
  ];

  const TRUST_BADGES = [
    { icon: Lock, label: t("footer.secureCheckout") },
    { icon: Sparkles, label: t("footer.handmadeQuality") },
    { icon: Truck, label: t("footer.nationwideDelivery") },
  ];

  useEffect(() => {
    const load = async () => {
      try {
        const db = getDb();
        const catSnap = await getDocs(
          query(collection(db, "categories"), orderBy("order"))
        );
        setCategories(
          catSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Category))
        );

        const siteSnap = await getDoc(doc(db, "settings", "site"));
        if (siteSnap.exists()) {
          setSite(siteSnap.data() as SiteSettings);
        }
      } catch {
        // Firestore not configured yet — silent fail
      }
    };
    load();
  }, []);

  const handleNewsletter = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!email) return;
      try {
        const { addDoc, collection: col } = await import("firebase/firestore");
        const db = getDb();
        await addDoc(col(db, "newsletter"), {
          email,
          name: "",
          subscribedAt: new Date(),
          isActive: true,
        });
        setSubscribed(true);
        setEmail("");
      } catch {
        // silent fail
      }
    },
    [email]
  );

  return (
    <footer className="mt-auto border-t border-border bg-cream-dark">
      {/* ── Trust badges ─────────────────────────────────────────── */}
      <div className="border-b border-border">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-8 px-4 py-6">
          {TRUST_BADGES.map((badge) => (
            <div key={badge.label} className="flex items-center gap-2 text-sm text-muted-foreground">
              <badge.icon className="h-5 w-5 text-dusty-rose" />
              <span>{badge.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Main footer ──────────────────────────────────────────── */}
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        {/* Brand & newsletter */}
        <div className="space-y-4">
          <h3 className="font-serif text-xl font-semibold">
            Lace <span className="text-dusty-rose">&</span> Veil
          </h3>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {t("footer.brandDesc")}
          </p>
          <form onSubmit={handleNewsletter} className="space-y-2">
            <p className="text-sm font-medium">{t("footer.joinNewsletter")}</p>
            {subscribed ? (
              <p className="text-sm text-sage-dark">{t("footer.subscribed")}</p>
            ) : (
              <div className="flex gap-2">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  required
                  className="flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <button
                  type="submit"
                  className="rounded-md bg-dusty-rose px-4 py-2 text-sm font-medium text-white hover:bg-dusty-rose-dark transition-colors"
                >
                  {t("footer.join")}
                </button>
              </div>
            )}
          </form>
        </div>

        {/* Quick links */}
        <div>
          <h4 className="mb-4 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            {t("footer.quickLinks")}
          </h4>
          <ul className="space-y-2">
            {QUICK_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-sm text-foreground/70 hover:text-dusty-rose-dark transition-colors"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Categories */}
        <div>
          <h4 className="mb-4 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            {t("nav.categories")}
          </h4>
          <ul className="space-y-2">
            {categories.length > 0 ? (
              categories.map((cat) => (
                <li key={cat.id}>
                  <Link
                    href={`/categories/${cat.slug}`}
                    className="text-sm text-foreground/70 hover:text-dusty-rose-dark transition-colors"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))
            ) : (
              <li className="text-sm text-foreground/40 italic">{t("footer.comingSoon")}</li>
            )}
          </ul>
        </div>

        {/* Contact */}
        <div>
          <h4 className="mb-4 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            {t("footer.contactUs")}
          </h4>
          <ul className="space-y-3">
            {site?.phone && (
              <li>
                <a
                  href={`tel:${site.phone}`}
                  className="flex items-center gap-2 text-sm text-foreground/70 hover:text-dusty-rose-dark transition-colors"
                >
                  <Phone className="h-4 w-4" /> {site.phone}
                </a>
              </li>
            )}
            {site?.email && (
              <li>
                <a
                  href={`mailto:${site.email}`}
                  className="flex items-center gap-2 text-sm text-foreground/70 hover:text-dusty-rose-dark transition-colors"
                >
                  <Mail className="h-4 w-4" /> {site.email}
                </a>
              </li>
            )}
            {site?.address && (
              <li className="flex items-start gap-2 text-sm text-foreground/70">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" /> {site.address}
              </li>
            )}
            {!site && (
              <li className="text-sm text-foreground/40 italic">
                {t("footer.configSite")}
              </li>
            )}
          </ul>

          {/* Social links */}
          <div className="mt-4 flex gap-3">
            {site?.instagram && (
              <a
                href={site.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-foreground/60 hover:border-dusty-rose hover:text-dusty-rose transition-colors"
                aria-label="Instagram"
              >
                <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                </svg>
              </a>
            )}
            {site?.facebook && (
              <a
                href={site.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-foreground/60 hover:border-dusty-rose hover:text-dusty-rose transition-colors"
                aria-label="Facebook"
              >
                <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                </svg>
              </a>
            )}
            {site?.tiktok && (
              <a
                href={site.tiktok}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-foreground/60 hover:border-dusty-rose hover:text-dusty-rose transition-colors"
                aria-label="TikTok"
              >
                <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15.2a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-.81-.07h-.38z" />
                </svg>
              </a>
            )}
          </div>
        </div>
      </div>

      {/* ── Bottom bar ───────────────────────────────────────────── */}
      <div className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-muted-foreground sm:flex-row">
          <p>&copy; {new Date().getFullYear()} Lace & Veil. {t("footer.allRights")}</p>
          <div className="flex gap-4">
            <Link href="/privacy" className="hover:text-foreground transition-colors">
              {t("footer.privacy")}
            </Link>
            <Link href="/terms" className="hover:text-foreground transition-colors">
              {t("footer.terms")}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
