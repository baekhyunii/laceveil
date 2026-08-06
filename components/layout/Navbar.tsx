"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Search,
  ShoppingBag,
  Heart,
  User,
  Menu,
  X,
  LogOut,
  Package,
  ChevronDown,
  Globe,
  LayoutDashboard,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import { useTranslation } from "@/contexts/I18nContext";
import { LOCALES } from "@/lib/i18n-config";
import { cn } from "@/lib/utils";

export default function Navbar() {
  const { currentUser, userProfile, signOut } = useAuth();
  const { totals } = useCart();
  const { t, locale, setLocale } = useTranslation();
  const pathname = usePathname();
  const router = useRouter();

  const NAV_LINKS = [
    { href: "/products", label: t("nav.shop") },
    { href: "/categories", label: t("nav.categories") },
    { href: "/custom-order", label: t("nav.customOrder") },
    { href: "/about", label: t("nav.about") },
    { href: "/contact", label: t("nav.contact") },
  ];

  const [scrolled, setScrolled] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);

  // ── Menu state (single object to avoid setState-in-effect lint) ───
  const [menuState, setMenuState] = useState({ mobile: false, user: false, lang: false, path: pathname });

  useEffect(() => {
    setMenuState((prev) => {
      if (prev.path !== pathname) {
        return { mobile: false, user: false, lang: false, path: pathname };
      }
      return prev;
    });
  }, [pathname]);

  const mobileOpen = menuState.mobile;
  const userMenuOpen = menuState.user;
  const langOpen = menuState.lang;
  const setMobileOpen = useCallback((v: boolean) => setMenuState((s) => ({ ...s, mobile: v })), []);
  const setUserMenuOpen = useCallback((v: boolean) => setMenuState((s) => ({ ...s, user: v })), []);
  const setLangOpen = useCallback((v: boolean) => setMenuState((s) => ({ ...s, lang: v })), []);

  const userMenuRef = useRef<HTMLDivElement>(null);
  const langMenuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  // ── Scroll detection ──────────────────────────────────────────────
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // ── Close dropdowns on outside click ──────────────────────────────
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node))
        setUserMenuOpen(false);
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node))
        setLangOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [setLangOpen, setUserMenuOpen]);

  const handleSearch = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (searchQuery.trim()) {
        router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
        setSearchQuery("");
        setSearchOpen(false);
      }
    },
    [searchQuery, router]
  );

  const handleSignOut = useCallback(async () => {
    await signOut();
    setUserMenuOpen(false);
    router.push("/");
  }, [signOut, router, setUserMenuOpen]);

  const handleLocaleChange = useCallback(
    (code: typeof LOCALES[number]["code"]) => {
      setLocale(code);
      setLangOpen(false);
    },
    [setLocale, setLangOpen]
  );

  const currentLangLabel = LOCALES.find((l) => l.code === locale)?.label ?? "EN";

  return (
    <>
      <nav
        className={cn(
          "sticky top-0 z-50 w-full transition-all duration-300",
          scrolled
            ? "border-b border-border bg-nav-bg backdrop-blur-xl shadow-sm"
            : "bg-nav-bg backdrop-blur-md"
        )}
      >


        {/* ── Main bar ─────────────────────────────────────────────── */}
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
          {/* Mobile hamburger */}
          <button
            className="ltr:mr-3 rtl:ml-3 flex h-10 w-10 items-center justify-center rounded-md lg:hidden hover:bg-muted"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          {/* Logo */}
          <Link href="/" className="flex items-center gap-2">
            <span className="font-serif text-xl font-semibold tracking-wide text-foreground md:text-2xl">
              Lace <span className="text-dusty-rose">&</span> Veil
            </span>
          </Link>

          {/* Desktop links */}
          <div className="hidden items-center gap-1 lg:flex">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  pathname.startsWith(link.href)
                    ? "text-dusty-rose-dark bg-dusty-rose-light/30"
                    : "text-foreground/70 hover:text-foreground hover:bg-muted"
                )}
              >
                {link.label}
              </Link>
            ))}
          </div>

          {/* Right actions */}
          <div className="flex items-center gap-1">
            {/* Search */}
            <div className="relative" ref={searchRef}>
              <button
                onClick={() => {
                  setSearchOpen(!searchOpen);
                  setTimeout(() => {
                    document.getElementById("nav-search-input")?.focus();
                  }, 100);
                }}
                className="flex h-10 w-10 items-center justify-center rounded-md hover:bg-muted"
                aria-label="Search"
              >
                <Search className="h-5 w-5" />
              </button>
              {searchOpen && (
                <form
                  onSubmit={handleSearch}
                  className="absolute ltr:right-0 rtl:left-0 top-full mt-2 w-72 rounded-lg border border-border bg-background p-2 shadow-lg"
                >
                  <input
                    id="nav-search-input"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t("common.searchProducts")}
                    className="w-full rounded-md border border-border bg-muted px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </form>
              )}
            </div>

            {/* Language switcher */}
            <div className="relative hidden sm:block" ref={langMenuRef}>
              <button
                onClick={() => setLangOpen(!langOpen)}
                className="flex h-10 items-center gap-1 rounded-md px-2 text-sm font-medium hover:bg-muted"
                aria-label="Language"
              >
                <Globe className="h-4 w-4" />
                <span className="text-xs">{locale.toUpperCase()}</span>
              </button>
              {langOpen && (
                <div className="absolute ltr:right-0 rtl:left-0 top-full mt-2 w-36 rounded-lg border border-border bg-background py-1 shadow-lg">
                  {LOCALES.map((lang) => (
                    <button
                      key={lang.code}
                      className={cn(
                        "flex w-full items-center px-3 py-2 text-sm hover:bg-muted",
                        locale === lang.code && "font-semibold text-dusty-rose-dark"
                      )}
                      onClick={() => handleLocaleChange(lang.code)}
                    >
                      {lang.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Wishlist */}
            <Link
              href={currentUser ? "/account/wishlist" : "/account/login?redirect=/account/wishlist"}
              className="flex h-10 w-10 items-center justify-center rounded-md hover:bg-muted"
              aria-label="Wishlist"
            >
              <Heart className="h-5 w-5" />
            </Link>

            {/* Cart */}
            <Link
              href="/cart"
              className="relative flex h-10 w-10 items-center justify-center rounded-md hover:bg-muted"
              aria-label="Cart"
            >
              <ShoppingBag className="h-5 w-5" />
              {totals.itemCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-dusty-rose text-[10px] font-bold text-white">
                  {totals.itemCount}
                </span>
              )}
            </Link>

            {/* User menu */}
            <div className="relative" ref={userMenuRef}>
              {currentUser ? (
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex h-10 items-center gap-2 rounded-md px-2 hover:bg-muted"
                >
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-dusty-rose-light text-xs font-medium text-dusty-rose-dark">
                    {userProfile?.displayName?.[0]?.toUpperCase() || "U"}
                  </div>
                  <ChevronDown className="hidden h-4 w-4 sm:block" />
                </button>
              ) : (
                <Link
                  href="/account/login"
                  className="flex h-10 w-10 items-center justify-center rounded-md hover:bg-muted"
                  aria-label="Account"
                >
                  <User className="h-5 w-5" />
                </Link>
              )}
              {userMenuOpen && currentUser && (
                <div className="absolute ltr:right-0 rtl:left-0 top-full mt-2 w-52 rounded-lg border border-border bg-background py-1 shadow-lg">
                  <div className="border-b border-border px-3 py-2">
                    <p className="text-sm font-medium">{userProfile?.displayName}</p>
                    <p className="text-xs text-muted-foreground">{currentUser.email}</p>
                  </div>
                  {userProfile?.admin === true && (
                    <Link
                      href="/secure-admin-panel"
                      className="flex items-center gap-2 px-3 py-2 text-sm text-dusty-rose-dark hover:bg-muted font-medium"
                    >
                      <LayoutDashboard className="h-4 w-4" /> {t("nav.adminPanel")}
                    </Link>
                  )}
                  <Link
                    href="/account/profile"
                    className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-muted"
                  >
                    <User className="h-4 w-4" /> {t("nav.profile")}
                  </Link>
                  <Link
                    href="/account/orders"
                    className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-muted"
                  >
                    <Package className="h-4 w-4" /> {t("nav.orders")}
                  </Link>
                  <Link
                    href="/account/wishlist"
                    className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-muted"
                  >
                    <Heart className="h-4 w-4" /> {t("nav.wishlist")}
                  </Link>
                  <div className="my-1 border-t border-border" />
                  <button
                    onClick={handleSignOut}
                    className="flex w-full items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-muted"
                  >
                    <LogOut className="h-4 w-4" /> {t("nav.signOut")}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* ── Mobile slide-out panel ───────────────────────────────── */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />
          <div className="absolute inset-y-0 ltr:left-0 rtl:right-0 w-72 overflow-y-auto bg-background shadow-xl">
            <div className="flex items-center justify-between border-b border-border p-4">
              <span className="font-serif text-lg font-semibold">Lace & Veil</span>
              <button
                onClick={() => setMobileOpen(false)}
                className="rounded-md p-1 hover:bg-muted"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-4">
              <form onSubmit={handleSearch}>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t("common.searchProducts")}
                  className="w-full rounded-md border border-border bg-muted px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </form>
            </div>

            <div className="space-y-1 px-2">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "block rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                    pathname.startsWith(link.href)
                      ? "bg-dusty-rose-light/30 text-dusty-rose-dark"
                      : "text-foreground/70 hover:bg-muted hover:text-foreground"
                  )}
                >
                  {link.label}
                </Link>
              ))}
              {userProfile?.admin === true && (
                <Link
                  href="/secure-admin-panel"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-md px-3 py-2.5 text-sm font-medium text-dusty-rose-dark bg-dusty-rose-light/10 hover:bg-muted"
                >
                  <LayoutDashboard className="h-4 w-4" /> {t("nav.adminPanel")}
                </Link>
              )}
            </div>

            <div className="mt-4 border-t border-border px-4 pt-4">
              <p className="mb-2 text-xs font-medium uppercase text-muted-foreground">
                {t("common.language")}
              </p>
              <div className="flex gap-2">
                {LOCALES.map((lang) => (
                  <button
                    key={lang.code}
                    onClick={() => handleLocaleChange(lang.code)}
                    className={cn(
                      "rounded-md border px-3 py-1 text-xs hover:bg-muted",
                      locale === lang.code
                        ? "border-dusty-rose bg-dusty-rose/10 font-semibold text-dusty-rose-dark"
                        : "border-border"
                    )}
                  >
                    {lang.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
