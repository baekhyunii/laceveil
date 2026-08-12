"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useTranslation } from "@/contexts/I18nContext";
import AccountSidebar from "@/components/account/AccountSidebar";

const HIDE_SIDEBAR = ["/account/login", "/account/register"];

export default function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { loading, currentUser } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useTranslation();

  const isPublic = HIDE_SIDEBAR.some((p) => pathname.startsWith(p));

  useEffect(() => {
    if (!loading && !currentUser && !isPublic) {
      router.replace(`/account/login?redirect=${encodeURIComponent(pathname)}`);
    }
  }, [loading, currentUser, isPublic, pathname, router]);

  if (loading || (!currentUser && !isPublic)) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-foreground/20 border-t-foreground" />
      </div>
    );
  }

  if (!currentUser || isPublic) {
    return <>{children}</>;
  }

  return (
    <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-12">
      <h1 className="mb-6 font-serif text-2xl font-semibold sm:text-3xl">
        {t("account.myAccount")}
      </h1>
      <div className="flex flex-col gap-8 lg:flex-row">
        <AccountSidebar />
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
