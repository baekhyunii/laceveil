"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useTranslation } from "@/contexts/I18nContext";
import {
  User,
  Package,
  Heart,
  MapPin,
  Bell,
  Star,
  LogOut,
  Scissors,
  ShoppingBag,
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function AccountSidebar() {
  const pathname = usePathname();
  const { userProfile, signOut } = useAuth();
  const { t } = useTranslation();

  const LINKS = [
    { href: "/account/profile", label: t("nav.profile"), icon: User },
    { href: "/account/orders", label: t("nav.orders"), icon: Package },
    { href: "/account/sur-commande", label: t("nav.surCommands"), icon: ShoppingBag },
    { href: "/account/custom-order", label: t("nav.customOrders"), icon: Scissors },
    { href: "/account/wishlist", label: t("nav.wishlist"), icon: Heart },
    { href: "/account/addresses", label: t("account.addresses.title"), icon: MapPin },
    { href: "/account/notifications", label: t("account.notifications.title"), icon: Bell },
    { href: "/account/reviews", label: t("account.reviews.title"), icon: Star },
  ];

  return (
    <aside className="w-full shrink-0 lg:w-56">
      {/* User info */}
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-dusty-rose-light text-lg font-bold text-dusty-rose-dark">
          {userProfile?.displayName?.[0]?.toUpperCase() ?? "U"}
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">
            {userProfile?.displayName ?? ""}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {userProfile?.email ?? ""}
          </p>
        </div>
      </div>

      {/* Nav */}
      <nav className="space-y-1">
        {LINKS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-dusty-rose/10 text-dusty-rose-dark"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <Icon size={18} />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Sign out */}
      <button
        onClick={() => signOut()}
        className="mt-6 flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-red-500"
      >
        <LogOut size={18} />
        {t("nav.signOut")}
      </button>
    </aside>
  );
}
