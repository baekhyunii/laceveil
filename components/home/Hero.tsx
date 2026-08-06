"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { doc, getDoc } from "firebase/firestore";
import { getDb } from "@/lib/firebase/client";
import { useTranslation } from "@/contexts/I18nContext";

/* ── Slides ──────────────────────────────────────────────────────── */

interface Slide {
  headline: string;
  sub: string;
  href: string;
  video: string;
  poster: string;
  caption: string;
  captionHref: string;
}

/* ── Typewriter ──────────────────────────────────────────────────── */

function TypewriterText({ text, speed = 40 }: { text: string; speed?: number }) {
  const [displayed, setDisplayed] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    let i = 0;
    const id = setInterval(() => {
      i++;
      setDisplayed(text.slice(0, i));
      if (i >= text.length) {
        clearInterval(id);
        setDone(true);
      }
    }, speed);
    return () => clearInterval(id);
  }, [text, speed]);

  return (
    <span>
      {displayed}
      {!done && (
        <span className="ml-0.5 inline-block h-[1.05em] w-[2px] animate-pulse bg-foreground/40 align-middle" />
      )}
    </span>
  );
}

export default function Hero() {
  const { t } = useTranslation();
  const SLIDES: Slide[] = [
    {
      headline: t("hero.slide1Headline"),
      sub: t("hero.slide1Sub"),
      href: "/products",
      video: "https://cdn.coverr.co/videos/coverr-close-up-of-hands-sewing-a-cushion-3683/1080p.mp4",
      poster: "https://images.unsplash.com/photo-1595408076683-5d0c437ff073?w=800&q=80",
      caption: t("hero.slide1Caption"),
      captionHref: "/products?category=dried-pampas",
    },
    {
      headline: t("hero.slide2Headline"),
      sub: t("hero.slide2Sub"),
      href: "/products?new=1",
      video: "https://cdn.coverr.co/videos/coverr-woman-sewing-a-dress-on-a-sewing-machine-2132/1080p.mp4",
      poster: "https://images.unsplash.com/photo-1606722590583-6951b5ea92ad?w=800&q=80",
      caption: t("hero.slide2Caption"),
      captionHref: "/products?new=1",
    },
    {
      headline: t("hero.slide3Headline"),
      sub: t("hero.slide3Sub"),
      href: "/custom-order",
      video: "https://cdn.coverr.co/videos/coverr-a-woman-is-doing-embroidery-at-home-3334/1080p.mp4",
      poster: "https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800&q=80",
      caption: t("hero.slide3Caption"),
      captionHref: "/products?category=bridal",
    },
  ];
  const [slides, setSlides] = useState<Slide[]>(SLIDES);
  const [slide, setSlide] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const db = getDb();
        const snap = await getDoc(doc(db, "settings", "homepage"));
        if (!cancelled && snap.exists()) {
          const d = snap.data();
          if (d.heroSlides && d.heroSlides.length > 0) {
            const mapped = d.heroSlides.map((s: any) => ({
              headline: s.headline || "",
              sub: s.sub || "",
              href: s.href || "/products",
              video: s.video || "",
              poster: s.poster || "",
              caption: s.caption || "",
              captionHref: s.captionHref || "/products",
            }));
            setSlides(mapped);
          }
        }
      } catch {
        // silent
      }
    };
    load();
    return () => { cancelled = true; };
  }, []);

  const s = slides[slide] ?? slides[0];

  const advance = useCallback(() => {
    setSlide((p) => (p + 1) % slides.length);
  }, [slides.length]);

  useEffect(() => {
    const id = setInterval(advance, 6000);
    return () => clearInterval(id);
  }, [advance]);

  // Re-play video on slide change
  useEffect(() => {
    videoRef.current?.load();
    videoRef.current?.play().catch(() => {});
  }, [slide]);

  return (
    <section className="relative bg-cream">
      {/* ── Top bar ──────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-5 py-4 sm:px-8">
        <Link
          href="/"
          className="font-serif text-xl font-semibold tracking-wide text-foreground sm:text-2xl"
        >
          Lace <span className="text-dusty-rose">&amp;</span> Veil
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-6 md:flex">
          {[
            { href: "/products", label: t("nav.shop") },
            { href: "/about", label: t("nav.about") },
            { href: "/contact", label: t("nav.contact") },
          ].map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="overline transition-colors hover:text-dusty-rose-dark"
            >
              {l.label}
            </Link>
          ))}
          <Link
            href="/products"
            className="btn-pill btn-pill--dark !text-xs"
          >
            {t("hero.shopNow")}
          </Link>
        </nav>

        {/* Mobile hamburger */}
        <button
          className="flex h-10 w-10 items-center justify-center rounded-full border border-border md:hidden"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* ── Mobile menu ─────────────────────────────────────────── */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden border-b border-border md:hidden"
          >
            <nav className="flex flex-col items-center gap-4 px-5 py-6">
              {[
                { href: "/products", label: t("nav.shop") },
                { href: "/about", label: t("nav.about") },
                { href: "/contact", label: t("nav.contact") },
              ].map((l) => (
                <Link
                  key={l.label + l.href}
                  href={l.href}
                  onClick={() => setMobileOpen(false)}
                  className="overline hover:text-dusty-rose-dark"
                >
                  {l.label}
                </Link>
              ))}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Split content ───────────────────────────────────────── */}
      <div className="mx-auto grid max-w-7xl items-center gap-8 px-5 pb-12 pt-6 sm:px-8 lg:grid-cols-2 lg:gap-12 lg:pb-16 lg:pt-10">
        {/* ── Left: Video in arch frame ─────────────────────────── */}
        <div className="relative mx-auto w-full max-w-md lg:mx-0 lg:max-w-none">
          <AnimatePresence mode="wait">
            <motion.div
              key={slide}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.5 }}
              className="relative"
            >
              <div className="arch aspect-[3/4] overflow-hidden bg-section-warm shadow-lg">
                <video
                  ref={videoRef}
                  src={s.video}
                  poster={s.poster}
                  muted
                  loop
                  playsInline
                  autoPlay
                  className="h-full w-full object-cover"
                />
              </div>

              {/* Collection caption card */}
              <div className="absolute -bottom-4 right-4 rounded-lg border border-border bg-background px-4 py-3 shadow-md sm:right-6">
                <Link
                  href={s.captionHref}
                  className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-foreground uppercase transition-colors hover:text-dusty-rose-dark"
                >
                  {t(s.caption)}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* ── Right: Text ───────────────────────────────────────── */}
        <div className="flex flex-col justify-center">
          <span className="overline text-dusty-rose-dark">Lace &amp; Veil</span>

          <AnimatePresence mode="wait">
            <motion.div
              key={slide}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.45 }}
            >
              <h1 className="mt-3 font-serif text-3xl font-bold leading-snug tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                <TypewriterText text={t(s.headline)} speed={30} />
              </h1>

              <p className="mt-5 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
                {t(s.sub)}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  href={s.href}
                  className="btn-pill btn-pill--dark"
                >
                  {t("hero.shopNow")}
                </Link>
                <Link
                  href="/about"
                  className="btn-pill btn-pill--outline"
                >
                  {t("nav.about")}
                </Link>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Slide dots */}
          <div className="mt-8 flex gap-2">
            {slides.map((_, i) => (
              <button
                key={i}
                onClick={() => setSlide(i)}
                className={`h-1.5 rounded-full transition-all ${
                  i === slide
                    ? "w-6 bg-dusty-rose"
                    : "w-1.5 bg-border hover:bg-muted-foreground/40"
                }`}
                aria-label={`Slide ${i + 1}`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
