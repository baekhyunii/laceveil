"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { collection, getDocs, query, where, limit, doc, getDoc } from "firebase/firestore";
import { getDb } from "@/lib/firebase/client";
import { useTranslation } from "@/contexts/I18nContext";

interface ServiceCard {
  title: string;
  desc: string;
  href: string;
  linkText: string;
  img: string;
  availabilityType: "in_stock" | "made_to_order" | "pre_order";
}

function SkeletonCard() {
  return (
    <div className="animate-pulse">
      <div className="arch aspect-[3/4] bg-muted" />
      <div className="mt-4 space-y-2 px-2">
        <div className="h-5 w-2/3 rounded bg-muted" />
        <div className="h-3 w-full rounded bg-muted" />
        <div className="h-3 w-3/4 rounded bg-muted" />
      </div>
    </div>
  );
}

export default function ServicesSection() {
  const { t } = useTranslation();

  const FALLBACK_SERVICES: ServiceCard[] = [
    {
      title: t("services.readyToWearTitle"),
      desc: t("services.readyToWearDesc"),
      href: "/products",
      linkText: t("services.shopNow"),
      img: "https://images.unsplash.com/photo-1590736969955-71cc94901144?w=600&q=80",
      availabilityType: "in_stock",
    },
    {
      title: t("services.madeToOrderTitle"),
      desc: t("services.madeToOrderDesc"),
      href: "/products?availability=made_to_order",
      linkText: t("services.browseStyles"),
      img: "https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=600&q=80",
      availabilityType: "made_to_order",
    },
    {
      title: t("services.customPiecesTitle"),
      desc: t("services.customPiecesDesc"),
      href: "/custom-order",
      linkText: t("services.requestQuote"),
      img: "https://images.unsplash.com/photo-1606722590583-6951b5ea92ad?w=600&q=80",
      availabilityType: "pre_order",
    },
  ];

  const [services, setServices] = useState<ServiceCard[]>(FALLBACK_SERVICES);
  const [loading, setLoading] = useState(true);
  const [sectionTitle, setSectionTitle] = useState(t("services.title"));

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const db = getDb();
        const types: ServiceCard["availabilityType"][] = [
          "in_stock",
          "made_to_order",
          "pre_order",
        ];
        const results = await Promise.all(
          types.map(async (type) => {
            const snap = await getDocs(
              query(
                collection(db, "products"),
                where("availabilityType", "==", type),
                limit(1)
              )
            );
            return { type, product: snap.docs[0] ?? null };
          })
        );

        const imgs = Object.fromEntries(
          results.map((r) => [r.type, r.product?.data().images?.[0] ?? null])
        );

        if (!cancelled) {
          setServices((prev) =>
            prev.map((s) => ({
              ...s,
              img: imgs[s.availabilityType] || s.img,
            }))
          );
        }

        const homeSnap = await getDoc(doc(db, "settings", "homepage"));
        if (!cancelled && homeSnap.exists()) {
          const d = homeSnap.data();
          if (d.servicesTitle) setSectionTitle(d.servicesTitle);
          setServices((prev) =>
            prev.map((s) => {
              const key =
                s.availabilityType === "in_stock"
                  ? "servicesReadyToWearImage"
                  : s.availabilityType === "made_to_order"
                    ? "servicesMadeToOrderImage"
                    : "servicesCustomPiecesImage";
              return d[key] ? { ...s, img: d[key] } : s;
            })
          );
        }
      } catch {
        // Firestore not ready
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, []);

  return (
    <section className="bg-section-warm py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="text-center">
          <span className="overline">{t("services.subtitle")}</span>
          <h2 className="mt-2 font-serif text-2xl font-bold tracking-tight sm:text-3xl">
            {t(sectionTitle)}
          </h2>
        </div>

        <div className="mt-12 grid gap-8 sm:grid-cols-3">
          {loading
            ? Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)
            : services.map((s) => (
                <Link key={s.title} href={s.href} className="group block">
                  <div className="arch aspect-[3/4] overflow-hidden">
                    <img
                      src={s.img}
                      alt={s.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="mt-5 px-1">
                    <h3 className="font-serif text-lg font-bold">{t(s.title)}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {t(s.desc)}
                    </p>
                    <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold tracking-wider text-dusty-rose-dark uppercase transition-colors group-hover:text-dusty-rose">
                      {t(s.linkText)}
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
              ))}
        </div>
      </div>
    </section>
  );
}
