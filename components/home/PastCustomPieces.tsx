"use client";

import { useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { getDb } from "@/lib/firebase/client";
import { useTranslation } from "@/contexts/I18nContext";

interface CustomPiece {
  image: string;
  title: string;
}

interface HomepageData {
  customPiecesTitle: string;
  customPiecesText: string;
  customPiecesImages: CustomPiece[];
}

function SkeletonCard() {
  return (
    <div className="animate-pulse">
      <div className="aspect-[3/4] rounded-xl bg-muted" />
      <div className="mt-3 space-y-2">
        <div className="h-4 w-3/4 rounded bg-muted" />
      </div>
    </div>
  );
}

export default function PastCustomPieces() {
  const { t } = useTranslation();
  const [data, setData] = useState<HomepageData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const db = getDb();
        const snap = await getDoc(doc(db, "settings", "homepage"));
        if (!cancelled && snap.exists()) {
          const d = snap.data();
          setData({
            customPiecesTitle: d.customPiecesTitle || t("pastCustom.title"),
            customPiecesText: d.customPiecesText || t("pastCustom.description"),
            customPiecesImages: d.customPiecesImages || [],
          });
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

  if (loading || !data || data.customPiecesImages.length === 0) return null;

  return (
    <section className="py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="text-center">
          <span className="overline">{t("pastCustom.overline")}</span>
          <h2 className="mt-2 font-serif text-2xl font-bold tracking-tight sm:text-3xl">
            {t(data.customPiecesTitle)}
          </h2>
          <p className="mt-3 text-sm text-muted-foreground sm:text-base">
            {t(data.customPiecesText)}
          </p>
        </div>

        <div className="mt-12 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-3">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)
            : data.customPiecesImages.map((piece, i) => (
                <div key={i} className="group block">
                  <div className="relative aspect-[3/4] overflow-hidden rounded-xl bg-muted">
                    <img
                      src={piece.image}
                      alt={t(piece.title) || "Custom piece"}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  {piece.title && (
                    <div className="mt-3">
                      <h3 className="font-serif text-sm font-semibold line-clamp-1">
                        {t(piece.title)}
                      </h3>
                    </div>
                  )}
                </div>
              ))}
        </div>
      </div>
    </section>
  );
}
