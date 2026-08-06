"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  collection,
  query,
  where,
  orderBy,
  getDocs,
  doc,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import { getDb } from "@/lib/firebase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useTranslation } from "@/contexts/I18nContext";
import { Card, CardContent } from "@/components/ui";
import { Bell, CheckCheck, Package, MessageCircle, Megaphone, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Notification, NotificationType } from "@/types";

const TYPE_ICON: Record<NotificationType, typeof Bell> = {
  order_update: Package,
  custom_order_update: MessageCircle,
  promotion: Megaphone,
  system: Info,
};

export default function NotificationsPage() {
  const { currentUser } = useAuth();
  const { t } = useTranslation();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    if (!currentUser) return;

    let cancelled = false;
    const load = async () => {
      try {
        const db = getDb();
        const snap = await getDocs(
          query(
            collection(db, "notifications"),
            where("userId", "==", currentUser.uid),
            orderBy("createdAt", "desc")
          )
        );
        if (!cancelled) {
          setNotifications(
            snap.docs.map((d) => ({ id: d.id, ...d.data() } as Notification))
          );
        }
      } catch {
        // silent
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
      mountedRef.current = false;
    };
  }, [currentUser]);

  const markRead = useCallback(async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    try {
      const db = getDb();
      await updateDoc(doc(db, "notifications", id), { read: true });
    } catch {
      // silent
    }
  }, []);

  const markAllRead = useCallback(async () => {
    const unread = notifications.filter((n) => !n.read);
    if (unread.length === 0) return;

    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));

    try {
      const db = getDb();
      const batch = writeBatch(db);
      for (const n of unread) {
        batch.update(doc(db, "notifications", n.id), { read: true });
      }
      await batch.commit();
    } catch {
      // silent
    }
  }, [notifications]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-20 animate-pulse rounded-lg bg-muted" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {unreadCount > 0
            ? t("account.notifications.unreadCount").replace("{count}", String(unreadCount))
            : t("account.notifications.allCaughtUp")}
        </p>
        {unreadCount > 0 && (
          <button
            onClick={markAllRead}
            className="flex items-center gap-1 text-xs text-dusty-rose-dark underline"
          >
            <CheckCheck size={14} />
            {t("account.notifications.markAllRead")}
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="flex flex-col items-center gap-4 py-16 text-center">
          <Bell size={48} className="text-muted-foreground/30" />
          <p className="text-muted-foreground">{t("account.notifications.noNotifications")}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => {
            const Icon = TYPE_ICON[n.type] ?? Bell;
            return (
              <Card
                key={n.id}
                className={cn(
                  "cursor-pointer transition-colors",
                  !n.read && "border-dusty-rose/30 bg-dusty-rose/5"
                )}
                onClick={() => !n.read && markRead(n.id)}
              >
                <CardContent className="flex items-start gap-3 p-4">
                  <div
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                      !n.read ? "bg-dusty-rose/10 text-dusty-rose-dark" : "bg-muted text-muted-foreground"
                    )}
                  >
                    <Icon size={16} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className={cn("text-sm", !n.read && "font-semibold")}>{n.title}</p>
                    <p className="text-xs text-muted-foreground">{n.body}</p>
                  </div>
                  {!n.read && (
                    <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-dusty-rose" />
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
