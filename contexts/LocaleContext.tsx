"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { en } from "@/lib/translations/en";
import { fr } from "@/lib/translations/fr";
import { ar } from "@/lib/translations/ar";

export type Locale = "en" | "fr" | "ar";

const translations: Record<Locale, any> = { en, fr, ar };

interface LocaleContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

function getNestedValue(obj: any, path: string): any {
  return path.split(".").reduce((acc, part) => acc?.[part], obj);
}

const ENGLISH_TO_KEY_MAP: Record<string, string> = {
  // Hero
  "Handmade Cottagecore Accessories": "hero.slide1Headline",
  "Every stitch tells a story. Discover pieces crafted with love, patience, and attention to the smallest detail.": "hero.slide1Sub",
  "Dried Pampas Collection": "hero.slide1Caption",
  "Stitched With Intention": "hero.slide2Headline",
  "From raw thread to finished treasure — watch our artisans bring beauty to life, one piece at a time.": "hero.slide2Sub",
  "New Arrivals": "hero.slide2Caption",
  "Your Vision, Our Craft": "hero.slide3Headline",
  "Custom orders welcome — describe your dream piece and we'll handcraft it from scratch, just for you.": "hero.slide3Sub",
  "Bridal Collection": "hero.slide3Caption",

  // Services
  "Crafted Your Way": "services.title",
  "From custom orders to curated collections — every piece is made with intention.": "services.subtitle",
  "Ready to Wear": "services.readyToWearTitle",
  "In-stock pieces crafted and waiting for you. Ships within 2-3 business days.": "services.readyToWearDesc",
  "Shop Now": "services.shopNow",
  "Made to Order": "services.madeToOrderTitle",
  "Choose your style and we'll handcraft it just for you in 7-14 days.": "services.madeToOrderDesc",
  "Browse Styles": "services.browseStyles",
  "Custom Pieces": "services.customPiecesTitle",
  "Dream it, describe it, and we'll bring your vision to life by hand.": "services.customPiecesDesc",
  "Request a Quote": "services.requestQuote",

  // Split Feature
  "Gifting Made Personal": "splitFeature.title",
  "Gifting Made\nPersonal": "splitFeature.title",
  "هدايا شخصية": "splitFeature.title",
  "Un Cadeau Tout Personnel": "splitFeature.title",
  "Whether it's a birthday, wedding, or a simple \"thinking of you\" — nothing says love like something handmade. Let us craft a one-of-a-kind piece for the person who matters most.": "splitFeature.text",
  "Whether it's a birthday, wedding, or a simple \"thinking of you\" — nothing says love like something handmade.": "splitFeature.text",
  "سواء كان عيد ميلاد أو زفاف أو مجرد « أفكر فيك » — لا شيء يعبر عن الحب مثل الشيء المصنوع يدوياً.": "splitFeature.text",
  "سواء كان عيد ميلاد أو زفاف أو مجرد « أفكر فيك » — لا شيء يعبر عن الحب مثل الشيء المصنوع يدوياً. دعنا نصنع قطعة فريدة من نوعها للشخص الأكثر أهمية بالنسبة لك.": "splitFeature.text",
  "Que ce soit pour un anniversaire, un mariage, ou un simple « je pense à toi » — rien ne dit l'amour comme un objet fait main.": "splitFeature.text",
  "Que ce soit pour un anniversaire, un mariage, ou un simple « je pense à toi » — rien ne dit l'amour comme un objet fait main. Laissez-nous fabriquer une pièce unique pour la personne qui compte le plus.": "splitFeature.text",
  "Start a Custom Order": "splitFeature.cta",
  "ابدأ طلباً مخصصاً": "splitFeature.cta",
  "Lancer une Commande Sur Mesure": "splitFeature.cta",
  "Handmade with love, delivered with care": "splitFeature.caption",
  "مصنوع يدوياً بالحب، يتم تسليمه بعناية": "splitFeature.caption",
  "Fait main avec amour, livré avec soin": "splitFeature.caption",

  // Past Custom Pieces
  "Past Custom Pieces": "pastCustom.title",
  "A selection of pieces we've crafted for our clients.": "pastCustom.description",
};

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  // Use a lazy initializer or mount effect to avoid hydration mismatches
  const [locale, setLocaleState] = useState<Locale>("en");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("locale") as Locale | null;
    if (stored && ["ar", "fr", "en"].includes(stored)) {
      setLocaleState(stored);
    } else {
      // Auto-detect browser locale on first visit
      const browserLang = navigator.language || (navigator.languages && navigator.languages[0]) || "";
      if (browserLang.startsWith("ar")) {
        setLocaleState("ar");
      } else if (browserLang.startsWith("fr")) {
        setLocaleState("fr");
      } else {
        setLocaleState("en");
      }
    }
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const dir = locale === "ar" ? "rtl" : "ltr";
    document.documentElement.dir = dir;
    document.documentElement.lang = locale;
    localStorage.setItem("locale", locale);
  }, [locale, mounted]);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
  }, []);

  const t = useCallback(
    (key: string, params?: Record<string, string | number>): string => {
      const localeTranslations = translations[locale] || translations.en;
      
      // Map raw English strings to keys if they match default settings
      let resolvedKey = key;
      if (key && typeof key === "string" && ENGLISH_TO_KEY_MAP[key.trim()]) {
        resolvedKey = ENGLISH_TO_KEY_MAP[key.trim()];
      }

      // Attempt to resolve key normally
      let val = getNestedValue(localeTranslations, resolvedKey);

      // Backward compatibility mapping for old structure paths
      if (val === undefined) {
        let mappedKey = resolvedKey;
        if (resolvedKey.startsWith("hero.") || resolvedKey.startsWith("services.") || resolvedKey.startsWith("splitFeature.") || resolvedKey.startsWith("pastCustom.") || resolvedKey.startsWith("popularProducts.") || resolvedKey.startsWith("contactCTA.") || resolvedKey.startsWith("about.") || resolvedKey.startsWith("contact.")) {
          mappedKey = `home.${resolvedKey}`;
        } else if (resolvedKey.startsWith("products.") || resolvedKey.startsWith("product.") || resolvedKey.startsWith("categories.")) {
          mappedKey = `product.${resolvedKey}`;
        } else if (resolvedKey.startsWith("confirmation.")) {
          mappedKey = `checkout.${resolvedKey}`;
        } else if (resolvedKey.startsWith("customOrder.")) {
          mappedKey = `custom-order.${resolvedKey.slice("customOrder.".length)}`;
        }
        val = getNestedValue(localeTranslations, mappedKey);
      }

      // Fallback to English if translation is missing in the chosen language
      if (val === undefined && locale !== "en") {
        val = getNestedValue(translations.en, resolvedKey);
        if (val === undefined) {
          let mappedKey = resolvedKey;
          if (resolvedKey.startsWith("hero.") || resolvedKey.startsWith("services.") || resolvedKey.startsWith("splitFeature.") || resolvedKey.startsWith("pastCustom.") || resolvedKey.startsWith("popularProducts.") || resolvedKey.startsWith("contactCTA.") || resolvedKey.startsWith("about.") || resolvedKey.startsWith("contact.")) {
            mappedKey = `home.${resolvedKey}`;
          } else if (resolvedKey.startsWith("products.") || resolvedKey.startsWith("product.") || resolvedKey.startsWith("categories.")) {
            mappedKey = `product.${resolvedKey}`;
          } else if (resolvedKey.startsWith("confirmation.")) {
            mappedKey = `checkout.${resolvedKey}`;
          } else if (resolvedKey.startsWith("customOrder.")) {
            mappedKey = `custom-order.${resolvedKey.slice("customOrder.".length)}`;
          }
          val = getNestedValue(translations.en, mappedKey);
        }
      }

      if (val === undefined) {
        return key;
      }

      let result = String(val);
      if (params) {
        Object.entries(params).forEach(([k, v]) => {
          result = result.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
        });
      }
      return result;
    },
    [locale]
  );

  const contextValue = useMemo(() => ({ locale, setLocale, t }), [locale, setLocale, t]);

  return <LocaleContext.Provider value={contextValue}>{children}</LocaleContext.Provider>;
}

export function useTranslation() {
  const context = useContext(LocaleContext);
  if (!context) {
    throw new Error("useTranslation must be used within a LocaleProvider");
  }
  return context;
}
