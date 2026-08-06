"use client";

import { useState } from "react";
import Link from "next/link";
import {
  MessageCircle,
  Palette,
  Scissors,
  CreditCard,
  Truck,
  ChevronDown,
  Star,
  Users,
  Clock,
  Heart,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/contexts/I18nContext";
import PastCustomPieces from "@/components/home/PastCustomPieces";

/* ── Accordion ────────────────────────────────────────────────────── */

function AccordionItem({
  q,
  a,
  open,
  toggle,
}: {
  q: string;
  a: string;
  open: boolean;
  toggle: () => void;
}) {
  return (
    <div className="border-b border-border">
      <button
        onClick={toggle}
        className="flex w-full items-center justify-between py-4 text-left text-sm font-medium"
      >
        {q}
        <ChevronDown
          size={16}
          className={cn(
            "shrink-0 text-muted-foreground transition-transform",
            open && "rotate-180"
          )}
        />
      </button>
      {open && <p className="pb-4 text-sm text-muted-foreground">{a}</p>}
    </div>
  );
}

/* ── Page ─────────────────────────────────────────────────────────── */

export default function CustomOrderPage() {
  const { t } = useTranslation();
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-section-warm">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-28">
          <div className="mx-auto max-w-2xl text-center">
            <span className="overline">{t("customOrder.tagline")}</span>
            <h1 className="mt-3 font-serif text-3xl font-bold leading-tight sm:text-5xl">
              {t("customOrder.title")}
            </h1>
            <p className="mt-4 text-muted-foreground">
              {t("customOrder.subtitle")}
            </p>
            <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
              <Link
                href="/account/custom-order/new"
                className="btn-pill btn-pill--dark"
              >
                {t("customOrder.startOrder")}
              </Link>
              <a href="#process" className="btn-pill btn-pill--outline">
                {t("customOrder.howItWorks")}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="border-b border-border bg-background">
        <div className="mx-auto grid max-w-4xl grid-cols-2 gap-6 px-5 py-10 sm:grid-cols-4 sm:px-8">
          {[
            { icon: Users, value: "200+", label: t("customOrder.stats.piecesMade") },
            { icon: Star, value: "4.9", label: t("customOrder.stats.avgRating") },
            { icon: Clock, value: "14–21", label: t("customOrder.stats.avgDays") },
            { icon: Heart, value: "100%", label: t("customOrder.stats.handmade") },
          ].map(({ icon: Icon, value, label }) => (
            <div key={label} className="text-center">
              <Icon size={20} className="mx-auto text-dusty-rose" />
              <p className="mt-2 font-serif text-2xl font-bold">{value}</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5-Step Process */}
      <section id="process" className="bg-background py-16 sm:py-20">
        <div className="mx-auto max-w-5xl px-5 sm:px-8">
          <div className="text-center">
            <span className="overline">{t("customOrder.howItWorks")}</span>
            <h2 className="mt-3 font-serif text-2xl font-bold sm:text-3xl">
              {t("customOrder.stepsTitle")}
            </h2>
          </div>
          <div className="mt-12 grid gap-8 sm:grid-cols-5">
            {([
              { icon: MessageCircle, title: t("customOrder.steps.describe.title"), desc: t("customOrder.steps.describe.desc") },
              { icon: Palette, title: t("customOrder.steps.quote.title"), desc: t("customOrder.steps.quote.desc") },
              { icon: CreditCard, title: t("customOrder.steps.deposit.title"), desc: t("customOrder.steps.deposit.desc") },
              { icon: Scissors, title: t("customOrder.steps.make.title"), desc: t("customOrder.steps.make.desc") },
              { icon: Truck, title: t("customOrder.steps.delivery.title"), desc: t("customOrder.steps.delivery.desc") },
            ]).map(({ icon: Icon, title, desc }, i) => (
              <div key={title} className="text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-dusty-rose/10 text-dusty-rose-dark">
                  <Icon size={24} />
                </div>
                <span className="mt-3 inline-block rounded-full bg-muted px-2.5 py-0.5 text-xs font-bold text-muted-foreground">
                  {t("customOrder.step")} {i + 1}
                </span>
                <h3 className="mt-2 font-serif text-base font-semibold">{title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Past Custom Pieces — dynamic from Firestore */}
      <PastCustomPieces />

      {/* FAQ */}
      <section className="bg-background py-16 sm:py-20">
        <div className="mx-auto max-w-2xl px-5 sm:px-8">
          <div className="text-center">
            <span className="overline">{t("customOrder.faqOverline")}</span>
            <h2 className="mt-3 font-serif text-2xl font-bold sm:text-3xl">
              {t("customOrder.faqTitle")}
            </h2>
          </div>
          <div className="mt-10">
            {[
              { q: t("customOrder.faq.q1"), a: t("customOrder.faq.a1") },
              { q: t("customOrder.faq.q2"), a: t("customOrder.faq.a2") },
              { q: t("customOrder.faq.q3"), a: t("customOrder.faq.a3") },
              { q: t("customOrder.faq.q4"), a: t("customOrder.faq.a4") },
              { q: t("customOrder.faq.q5"), a: t("customOrder.faq.a5") },
            ].map((item, i) => (
              <AccordionItem
                key={i}
                q={item.q}
                a={item.a}
                open={openFaq === i}
                toggle={() => setOpenFaq(openFaq === i ? null : i)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-section-warm py-16 sm:py-20">
        <div className="mx-auto max-w-2xl px-5 text-center sm:px-8">
          <h2 className="font-serif text-2xl font-bold sm:text-3xl">
            {t("customOrder.ctaTitle")}
          </h2>
          <p className="mt-3 text-muted-foreground">
            {t("customOrder.ctaText")}
          </p>
          <Link
            href="/account/custom-order/new"
            className="btn-pill btn-pill--dark mt-8 inline-block"
          >
            {t("customOrder.startOrder")}
          </Link>
        </div>
      </section>
    </div>
  );
}
