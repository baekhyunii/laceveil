"use client";

import { useRouter, usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import {
  LayoutDashboard,
  Package,
  FolderTree,
  ShoppingBag,
  Scissors,
  Ticket,
  Truck,
  Star,
  Users,
  Settings,
  Loader2,
  LogOut,
  ChevronLeft,
  Menu,
  ShieldAlert,
  Home,
  Info,
  ShoppingCart,
} from "lucide-react";
import { cn } from "@/lib/utils";

/* ── Nav items ────────────────────────────────────────────────────── */

const NAV_ITEMS = [
  { href: "/secure-admin-panel", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/secure-admin-panel/products", label: "Products", icon: Package },
  { href: "/secure-admin-panel/categories", label: "Categories", icon: FolderTree },
  { href: "/secure-admin-panel/orders", label: "Orders", icon: ShoppingBag },
  { href: "/secure-admin-panel/sur-commande", label: "Sur Commande", icon: ShoppingCart },
  { href: "/secure-admin-panel/custom-orders", label: "Custom Orders", icon: Scissors },
  { href: "/secure-admin-panel/coupons", label: "Coupons", icon: Ticket },
  { href: "/secure-admin-panel/delivery-prices", label: "Delivery Prices", icon: Truck },
  { href: "/secure-admin-panel/testimonials", label: "Testimonials", icon: Star },
  { href: "/secure-admin-panel/homepage", label: "Homepage", icon: Home },
  { href: "/secure-admin-panel/about", label: "About Page", icon: Info },
  { href: "/secure-admin-panel/users", label: "Users", icon: Users },
  { href: "/secure-admin-panel/settings", label: "Settings", icon: Settings },
];

/* ── Component ────────────────────────────────────────────────────── */

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { currentUser, userProfile, loading: authLoading, signOut } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  /* ── Admin guard ──────────────────────────────────────────────── */
  useEffect(() => {
    if (authLoading) return;
    console.log("[AdminLayout] authLoading:", authLoading);
    console.log("[AdminLayout] currentUser:", currentUser?.uid);
    console.log("[AdminLayout] userProfile:", userProfile);
    console.log("[AdminLayout] userProfile.admin:", userProfile?.admin);
  }, [userProfile, authLoading, currentUser]);

  /* ── Loading state ────────────────────────────────────────────── */
  if (authLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 size={32} className="animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!userProfile) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-4 text-center">
        <ShieldAlert size={48} className="text-red-400" />
        <h1 className="font-serif text-2xl font-bold">Please Log In</h1>
        <p className="text-sm text-muted-foreground">
          You need to be logged in to access the admin panel.
        </p>
        <Link href="/account/login" className="btn-pill btn-pill--dark text-sm">
          Log In
        </Link>
      </div>
    );
  }

  if (userProfile.admin !== true) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-4 text-center">
        <ShieldAlert size={48} className="text-red-400" />
        <h1 className="font-serif text-2xl font-bold">Access Denied</h1>
        <p className="text-sm text-muted-foreground">
          Your account ({userProfile.email}) does not have admin access.
        </p>
        <Link href="/" className="btn-pill btn-pill--dark text-sm">
          Return Home
        </Link>
      </div>
    );
  }

  const handleSignOut = async () => {
    await signOut();
    router.push("/");
  };

  /* ── Render ────────────────────────────────────────────────────── */
  return (
    <div className="flex h-screen overflow-hidden bg-muted/30">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-foreground/10 bg-background transition-transform lg:static lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Logo */}
        <div className="flex h-14 items-center justify-between border-b border-foreground/10 px-4">
          <Link href="/secure-admin-panel" className="font-serif text-lg font-bold">
            Lace & Veil
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded p-1 text-muted-foreground hover:bg-muted lg:hidden"
          >
            <ChevronLeft size={18} />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-3 py-4" key={pathname}>
          <ul className="space-y-1">
            {NAV_ITEMS.map(({ href, label, icon: Icon, exact }) => {
              const active = exact ? pathname === href : pathname === href || (pathname.startsWith(href) && pathname.charAt(href.length) === "/");
              return (
                <li key={href}>
                    <Link
                      href={href}
                      onClick={() => setSidebarOpen(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors md:py-2",
                        active
                          ? "bg-dusty-rose/10 text-dusty-rose-dark"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      )}
                    >
                      <Icon size={18} />
                      {label}
                    </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Footer */}
        <div className="border-t border-foreground/10 p-3">
          <div className="mb-3 truncate px-3 text-xs text-muted-foreground">
            {userProfile.email}
          </div>
          <div className="flex gap-2">
            <Link
              href="/"
              className="flex flex-1 items-center justify-center gap-2 rounded-md border border-foreground/10 px-3 py-2 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              View Store
            </Link>
            <button
              onClick={handleSignOut}
              className="flex items-center justify-center rounded-md border border-foreground/10 px-3 py-2 text-xs text-muted-foreground hover:bg-red-50 hover:text-red-600"
            >
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top bar */}
        <header className="flex h-14 items-center gap-4 border-b border-foreground/10 bg-background px-4 lg:px-6">
          <button
            onClick={() => setSidebarOpen(true)}
            className="rounded p-1 text-muted-foreground hover:bg-muted lg:hidden"
          >
            <Menu size={20} />
          </button>
          <h2 className="text-sm font-medium text-muted-foreground">Admin Panel</h2>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
