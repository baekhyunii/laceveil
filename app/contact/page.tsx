"use client";

import { useEffect, useState } from "react";
import { Mail, Phone, MapPin, Clock, Send, CheckCircle2 } from "lucide-react";
import { useTranslation } from "@/contexts/I18nContext";
import { doc, getDoc } from "firebase/firestore";
import { getDb } from "@/lib/firebase/client";

export default function ContactPage() {
  const { t } = useTranslation();
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [submitted, setSubmitted] = useState(false);
  const [social, setSocial] = useState({ whatsapp: "", instagram: "", tiktok: "" });

  useEffect(() => {
    const load = async () => {
      try {
        const db = getDb();
        const snap = await getDoc(doc(db, "settings", "site"));
        if (snap.exists()) {
          const d = snap.data();
          setSocial({
            whatsapp: d.storePhone || d.whatsapp || "",
            instagram: d.instagram || "",
            tiktok: d.tiktok || "",
          });
        }
      } catch { /* silent */ }
    };
    load();
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.name && form.email && form.message) {
      setSubmitted(true);
      setForm({ name: "", email: "", subject: "", message: "" });
    }
  };

  const WHATSAPP = social.whatsapp ? `https://wa.me/${social.whatsapp.replace(/[^0-9]/g, "")}` : "";

  return (
    <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
        <span className="overline text-dusty-rose-dark font-medium tracking-widest">{t("contact.tagline")}</span>
        <h1 className="mt-2 font-serif text-3xl font-bold tracking-tight sm:text-4xl">
          {t("contact.title")}
        </h1>
        <p className="mt-4 text-sm text-muted-foreground sm:text-base leading-relaxed">
          {t("contact.subtitle")}
        </p>
      </div>

      <div className="grid gap-12 lg:grid-cols-12">
        {/* Info Column */}
        <div className="space-y-8 lg:col-span-5">
          <div className="rounded-lg border border-border bg-card p-6 sm:p-8 space-y-6">
            <h2 className="font-serif text-xl font-bold">{t("contact.infoTitle")}</h2>
            
            <div className="space-y-4">
              <div className="flex gap-4 items-start">
                <div className="rounded bg-muted p-2 text-dusty-rose-dark">
                  <Mail className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t("contact.emailUs")}</h3>
                  <a href="mailto:support@laceandveil.com" className="text-sm font-medium hover:text-dusty-rose-dark transition-colors">
                    support@laceandveil.com
                  </a>
                </div>
              </div>

              <div className="flex gap-4 items-start">
                <div className="rounded bg-muted p-2 text-dusty-rose-dark">
                  <Phone className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t("contact.callWhatsapp")}</h3>
                  <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className="text-sm font-medium hover:text-dusty-rose-dark transition-colors block">
                    +213 (0) 00 00 00 00
                  </a>
                </div>
              </div>

              <div className="flex gap-4 items-start">
                <div className="rounded bg-muted p-2 text-dusty-rose-dark">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t("contact.studioAddress")}</h3>
                  <p className="text-sm font-medium text-foreground">
                    Rue Didouche Mourad, Algiers, Algeria
                  </p>
                </div>
              </div>

              <div className="flex gap-4 items-start">
                <div className="rounded bg-muted p-2 text-dusty-rose-dark">
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t("contact.studioHours")}</h3>
                  <p className="text-sm font-medium text-foreground">
                    Mon - Fri: 9:00 AM - 6:00 PM
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Saturday: 10:00 AM - 4:00 PM (GMT+1)
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Form Column */}
        <div className="lg:col-span-7">
          <div className="rounded-lg border border-border bg-card p-6 sm:p-8">
            <h2 className="font-serif text-xl font-bold mb-6">{t("contact.sendMessage")}</h2>
            
            {submitted ? (
              <div className="rounded-lg bg-sage-light/20 border border-sage/30 p-6 text-center space-y-3">
                <CheckCircle2 className="h-10 w-10 text-sage mx-auto" />
                <h3 className="font-serif text-lg font-bold text-sage-dark">{t("contact.messageSent")}</h3>
                <p className="text-sm text-muted-foreground max-w-sm mx-auto leading-relaxed">
                  {t("contact.messageSentText")}
                </p>
                <button
                  onClick={() => setSubmitted(false)}
                  className="btn-pill btn-pill--dark !text-xs mt-4"
                >
                  {t("contact.sendAnother")}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <label htmlFor="name" className="text-xs font-semibold tracking-wider uppercase text-muted-foreground">
                      {t("contact.fullName")}
                    </label>
                    <input
                      id="name"
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder={t("contact.namePlaceholder")}
                      className="w-full rounded-md border border-border bg-muted/50 px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-dusty-rose-dark"
                    />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="email" className="text-xs font-semibold tracking-wider uppercase text-muted-foreground">
                      {t("contact.email")}
                    </label>
                    <input
                      id="email"
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder={t("contact.emailPlaceholder")}
                      className="w-full rounded-md border border-border bg-muted/50 px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-dusty-rose-dark"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label htmlFor="subject" className="text-xs font-semibold tracking-wider uppercase text-muted-foreground">
                    {t("contact.subject")}
                  </label>
                  <input
                    id="subject"
                    type="text"
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    placeholder={t("contact.subjectPlaceholder")}
                    className="w-full rounded-md border border-border bg-muted/50 px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-dusty-rose-dark"
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="message" className="text-xs font-semibold tracking-wider uppercase text-muted-foreground">
                    {t("contact.message")}
                  </label>
                  <textarea
                    id="message"
                    required
                    rows={5}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder={t("contact.messagePlaceholder")}
                    className="w-full rounded-md border border-border bg-muted/50 px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-dusty-rose-dark"
                  />
                </div>

                <button
                  type="submit"
                  className="btn-pill btn-pill--dark inline-flex items-center gap-2 mt-4"
                >
                  <Send className="h-4 w-4" /> {t("contact.send")}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
