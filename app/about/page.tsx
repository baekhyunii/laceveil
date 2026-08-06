"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { doc, getDoc } from "firebase/firestore";
import { getDb } from "@/lib/firebase/client";
import { Sparkles, Heart } from "lucide-react";
import { useTranslation } from "@/contexts/I18nContext";

interface Pillar {
  title: string;
  description: string;
}

interface AboutSettings {
  heroTagline: string;
  heroTitle: string;
  heroSubtitle: string;
  storyTitle: string;
  storyParagraph1: string;
  storyParagraph2: string;
  storyImage1: string;
  storyImage1Alt: string;
  storyImage2: string;
  storyImage2Alt: string;
  pillars: Pillar[];
  ctaTitle: string;
  ctaText: string;
  ctaButtonText: string;
  ctaButtonLink: string;
  ctaSecondaryText: string;
  ctaSecondaryLink: string;
}

function getDefaults(t: (key: string) => string): AboutSettings {
  return {
    heroTagline: t("about.tagline"),
    heroTitle: t("about.title"),
    heroSubtitle: t("about.subtitle"),
    storyTitle: t("about.storyTitle"),
    storyParagraph1: t("about.storyParagraph1"),
    storyParagraph2: t("about.storyParagraph2"),
    storyImage1: "https://images.unsplash.com/photo-1595408076683-5d0c437ff073?w=600&q=80",
    storyImage1Alt: t("about.storyImage1Alt"),
    storyImage2: "https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=600&q=80",
    storyImage2Alt: t("about.storyImage2Alt"),
    pillars: [
      { title: t("about.pillar1Title"), description: t("about.pillar1Desc") },
      { title: t("about.pillar2Title"), description: t("about.pillar2Desc") },
    ],
    ctaTitle: t("about.ctaTitle"),
    ctaText: t("about.ctaText"),
    ctaButtonText: t("about.shopCollections"),
    ctaButtonLink: "/products",
    ctaSecondaryText: t("about.getInTouch"),
    ctaSecondaryLink: "/contact",
  };
}

const PILLAR_ICONS = [Sparkles, Heart];

export default function AboutPage() {
  const { t } = useTranslation();
  const [settings, setSettings] = useState<AboutSettings>(getDefaults(t));

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const db = getDb();
        const snap = await getDoc(doc(db, "settings", "about"));
        if (!cancelled && snap.exists()) {
          setSettings((prev) => ({ ...prev, ...snap.data() } as AboutSettings));
        }
      } catch {
        // use defaults
      }
    };
    load();
    return () => { cancelled = true; };
  }, []);

  const s = settings;

  return (
    <div className="flex flex-col">
      {/* Hero Header */}
      <section className="relative bg-section-warm py-20 text-center">
        <div className="mx-auto max-w-3xl px-5 sm:px-8">
          <span className="overline text-dusty-rose-dark font-medium tracking-widest">{s.heroTagline}</span>
          <h1 className="mt-2 font-serif text-4xl font-bold tracking-tight sm:text-5xl">
            {s.heroTitle}
          </h1>
          <p className="mt-6 text-base text-muted-foreground leading-relaxed">
            {s.heroSubtitle}
          </p>
        </div>
      </section>

      {/* Story Details */}
      <section className="py-16 sm:py-24 bg-background">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
            {/* Image Grid */}
            <div className="relative grid grid-cols-2 gap-4">
              <div className="arch overflow-hidden aspect-[3/4]">
                <img
                  src={s.storyImage1}
                  alt={s.storyImage1Alt}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="arch overflow-hidden aspect-[3/4] translate-y-8">
                <img
                  src={s.storyImage2}
                  alt={s.storyImage2Alt}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>

            {/* Narrative Content */}
            <div className="space-y-6 lg:pl-6">
              <h2 className="font-serif text-3xl font-bold">
                {s.storyTitle}
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {s.storyParagraph1}
              </p>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {s.storyParagraph2}
              </p>

              {/* Pillars */}
              {s.pillars.length > 0 && (
                <div className="mt-8 space-y-4 pt-6 border-t border-border">
                  {s.pillars.map((pillar, idx) => {
                    const Icon = PILLAR_ICONS[idx % PILLAR_ICONS.length];
                    return (
                      <div key={idx} className="flex gap-3 items-start">
                        <div className="rounded-full bg-dusty-rose-light/40 p-2 text-dusty-rose-dark">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div>
                          <h3 className="font-serif font-bold text-sm">{pillar.title}</h3>
                          <p className="text-xs text-muted-foreground mt-1">{pillar.description}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Call to Action */}
      <section className="bg-section-warm py-16 text-center border-t border-border">
        <div className="mx-auto max-w-xl px-5">
          <h2 className="font-serif text-2xl font-bold">{s.ctaTitle}</h2>
          <p className="text-sm text-muted-foreground mt-3">
            {s.ctaText}
          </p>
          <div className="mt-8 flex justify-center gap-4">
            <Link href={s.ctaButtonLink} className="btn-pill btn-pill--dark">
              {s.ctaButtonText}
            </Link>
            <Link href={s.ctaSecondaryLink} className="btn-pill btn-pill--outline">
              {s.ctaSecondaryText}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
