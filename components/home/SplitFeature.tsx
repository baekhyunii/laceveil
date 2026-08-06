"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { doc, getDoc } from "firebase/firestore";
import { getDb } from "@/lib/firebase/client";
import { useTranslation } from "@/contexts/I18nContext";
import { MessageCircle, ExternalLink } from "lucide-react";

interface SocialSettings {
  whatsapp: string;
  instagram: string;
  tiktok: string;
}

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z" />
    </svg>
  );
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
    </svg>
  );
}

function TikTokIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 00-.79-.05A6.34 6.34 0 003.15 15.2a6.34 6.34 0 0010.86 4.48V13a8.28 8.28 0 005.58 2.17V11.7a4.83 4.83 0 01-3.59-1.45V6.69h3.59z" />
    </svg>
  );
}

export default function SplitFeature() {
  const { t } = useTranslation();
  const FALLBACK = {
    image: "https://images.unsplash.com/photo-1513884923967-4b182ef167ab?w=800&q=80",
    title: t("splitFeature.title"),
    text: t("splitFeature.text"),
    linkText: t("splitFeature.cta"),
    linkHref: "/custom-order",
    caption: t("splitFeature.caption"),
  };
  const [data, setData] = useState(FALLBACK);
  const [social, setSocial] = useState<SocialSettings>({ whatsapp: "", instagram: "", tiktok: "" });

  const formatUrl = (url: string) => {
    if (!url) return "";
    if (url.startsWith("http://") || url.startsWith("https://")) return url;
    return `https://${url}`;
  };

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const db = getDb();
        const snap = await getDoc(doc(db, "settings", "homepage"));
        if (!cancelled && snap.exists()) {
          const d = snap.data();
          setData({
            image: d.splitFeatureImage || FALLBACK.image,
            title: d.splitFeatureTitle || FALLBACK.title,
            text: d.splitFeatureText || FALLBACK.text,
            linkText: d.splitFeatureLinkText || FALLBACK.linkText,
            linkHref: d.splitFeatureLinkHref || FALLBACK.linkHref,
            caption: d.splitFeatureCaption || FALLBACK.caption,
          });
        }
        const siteSnap = await getDoc(doc(db, "settings", "site"));
        if (!cancelled && siteSnap.exists()) {
          const d = siteSnap.data();
          setSocial({
            whatsapp: d.whatsapp || "",
            instagram: d.instagram || "",
            tiktok: d.tiktok || "",
          });
        }
      } catch {
        // silent
      }
    };
    load();
    return () => { cancelled = true; };
  }, []);

  let whatsappLink = "";
  if (social.whatsapp) {
    let clean = social.whatsapp.replace(/[^0-9]/g, "");
    if (clean.startsWith("0")) {
      clean = "213" + clean.slice(1);
    }
    whatsappLink = `https://wa.me/${clean}`;
  }
  const instagramLink = formatUrl(social.instagram);
  const tiktokLink = formatUrl(social.tiktok);

  return (
    <section className="py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="grid items-center gap-10 sm:grid-cols-2 lg:gap-16">
          {/* Text side */}
          <div className="order-2 sm:order-1">
            <span className="overline">{t("splitFeature.caption")}</span>
            <h2 className="mt-2 font-serif text-2xl font-bold leading-snug tracking-tight sm:text-3xl lg:text-4xl whitespace-pre-line">
              {t(data.title)}
            </h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
              {t(data.text)}
            </p>
            <Link
              href={data.linkHref}
              className="btn-pill btn-pill--dark mt-8 inline-flex"
            >
              {t(data.linkText)}
            </Link>
            <div className="mt-6 flex flex-wrap gap-3">
              {whatsappLink && (
                <a
                  href={whatsappLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-pill btn-pill--rose inline-flex gap-2"
                >
                  <WhatsAppIcon className="h-4 w-4" />
                  WhatsApp
                </a>
              )}
              {instagramLink && (
                <a
                  href={instagramLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-pill btn-pill--outline inline-flex gap-2"
                >
                  <InstagramIcon className="h-4 w-4" />
                  Instagram
                </a>
              )}
              {tiktokLink && (
                <a
                  href={tiktokLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-pill btn-pill--outline inline-flex gap-2"
                >
                  <TikTokIcon className="h-4 w-4" />
                  TikTok
                </a>
              )}
            </div>
          </div>

          {/* Arch photo side */}
          <div className="order-1 flex justify-center sm:order-2">
            <div className="w-full max-w-sm">
              <div className="arch aspect-[3/4] overflow-hidden bg-section-warm">
                <img
                   src={data.image}
                  alt={t("splitFeature.imageAlt")}
                  className="h-full w-full object-cover"
                />
              </div>
              <p className="mt-4 text-center text-xs tracking-wider text-muted-foreground uppercase">
                {t(data.caption)}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
