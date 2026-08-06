"use client";

import { useEffect, useState } from "react";
import {
  collection,
  getDocs,
  query,
  where,
  orderBy,
  limit,
} from "firebase/firestore";
import { getDb } from "@/lib/firebase/client";
import { Card, CardContent } from "@/components/ui";
import {
  Package,
  ShoppingBag,
  Users,
  Scissors,
  DollarSign,
  ClipboardList,
  Loader2,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";

interface Stat {
  label: string;
  value: string;
  icon: any;
  color: string;
}

interface RecentOrder {
  id: string;
  total: number;
  status: string;
  userName: string;
  createdAt: Date | null;
}

interface RecentCustomOrder {
  id: string;
  userName: string;
  itemType: string;
  status: string;
  createdAt: Date | null;
}

const STAT_STYLES: Record<string, string> = {
  pending: "bg-amber-100 text-amber-700",
  confirmed: "bg-blue-100 text-blue-700",
  processing: "bg-blue-100 text-blue-700",
  shipped: "bg-purple-100 text-purple-700",
  delivered: "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-700",
  refunded: "bg-gray-100 text-gray-700",
};

const CUSTOM_STATUS_STYLES: Record<string, string> = {
  pending_review: "bg-amber-100 text-amber-700",
  quoted: "bg-blue-100 text-blue-700",
  deposit_paid: "bg-indigo-100 text-indigo-700",
  in_production: "bg-orange-100 text-orange-700",
  completed: "bg-green-100 text-green-700",
  declined: "bg-red-100 text-red-700",
};

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stat[]>([]);
  const [recentOrders, setRecentOrders] = useState<RecentOrder[]>([]);
  const [recentCustomOrders, setRecentCustomOrders] = useState<RecentCustomOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const db = getDb();

        // Fetch collections for counts and revenue
        const [productsSnap, ordersSnap, usersSnap, customSnap] =
          await Promise.all([
            getDocs(collection(db, "products")),
            getDocs(collection(db, "orders")),
            getDocs(collection(db, "users")),
            getDocs(collection(db, "customOrderRequests")),
          ]);

        if (cancelled) return;

        // Calculate Revenue (sum of totals of non-cancelled/non-refunded orders)
        let totalRevenue = 0;
        ordersSnap.docs.forEach((d) => {
          const data = d.data();
          if (data.status !== "cancelled" && data.status !== "refunded") {
            totalRevenue += data.total ?? 0;
          }
        });

        // Calculate custom stats
        let pendingQuotes = 0;
        let inProduction = 0;
        customSnap.docs.forEach((d) => {
          const status = d.data().status;
          if (status === "pending_review") pendingQuotes++;
          if (status === "in_production") inProduction++;
        });

        setStats([
          {
            label: "Total Revenue",
            value: `${totalRevenue.toLocaleString()} DZD`,
            icon: DollarSign,
            color: "text-emerald-600 bg-emerald-50",
          },
          {
            label: "Store Orders",
            value: String(ordersSnap.size),
            icon: ShoppingBag,
            color: "text-blue-600 bg-blue-50",
          },
          {
            label: "Active Products",
            value: String(productsSnap.size),
            icon: Package,
            color: "text-rose-600 bg-rose-50",
          },
          {
            label: "Registered Users",
            value: String(usersSnap.size),
            icon: Users,
            color: "text-violet-600 bg-violet-50",
          },
          {
            label: "Pending Custom Quotes",
            value: String(pendingQuotes),
            icon: ClipboardList,
            color: "text-amber-600 bg-amber-50",
          },
          {
            label: "In Production (Custom)",
            value: String(inProduction),
            icon: Scissors,
            color: "text-orange-600 bg-orange-50",
          },
        ]);

        // Fetch Recent Orders (last 5)
        const ordersQ = query(
          collection(db, "orders"),
          orderBy("createdAt", "desc"),
          limit(5)
        );
        const ordersDocs = await getDocs(ordersQ);
        if (!cancelled) {
          setRecentOrders(
            ordersDocs.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                total: data.total ?? 0,
                status: data.status ?? "pending",
                userName: data.userName ?? "Customer",
                createdAt: data.createdAt?.toDate?.() ?? null,
              };
            })
          );
        }

        // Fetch Recent Custom Orders (last 5)
        const customQ = query(
          collection(db, "customOrderRequests"),
          orderBy("createdAt", "desc"),
          limit(5)
        );
        const customDocs = await getDocs(customQ);
        if (!cancelled) {
          setRecentCustomOrders(
            customDocs.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                userName: data.userName ?? "Guest User",
                itemType: data.itemType ?? "Custom Design",
                status: data.status ?? "pending_review",
                createdAt: data.createdAt?.toDate?.() ?? null,
              };
            })
          );
        }
      } catch (err) {
        console.error("Dashboard data load error:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={32} className="animate-spin text-dusty-rose-dark" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-2xl font-bold text-foreground">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">Real-time overview of your boutique store performance</p>
      </div>

      {/* Stats grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <Card key={label} className="border-border">
            <CardContent className="flex flex-col gap-3 p-5 justify-between h-full">
              <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${color}`}>
                <Icon size={20} />
              </div>
              <div>
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">{label}</p>
                <p className="text-xl font-bold mt-1 text-foreground">{value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Dashboard Tables */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Orders */}
        <Card className="border-border">
          <CardContent className="p-5">
            <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <TrendingUp size={18} className="text-muted-foreground" />
                <h2 className="font-serif text-lg font-semibold text-foreground">Recent Store Orders</h2>
              </div>
              <Link href="/secure-admin-panel/orders" className="text-xs font-semibold text-dusty-rose-dark hover:underline uppercase tracking-wider">
                View All
              </Link>
            </div>

            {recentOrders.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No orders yet.
              </p>
            ) : (
              <>
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border/50 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        <th className="pb-3 pr-4">Order ID</th>
                        <th className="pb-3 pr-4">Customer</th>
                        <th className="pb-3 pr-4">Total</th>
                        <th className="pb-3">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentOrders.map((o) => (
                        <tr key={o.id} className="border-b border-border/40 last:border-0 hover:bg-muted/10">
                          <td className="py-3 pr-4 font-mono text-xs font-bold text-foreground">
                            #{o.id.slice(0, 8).toUpperCase()}
                          </td>
                          <td className="py-3 pr-4 text-muted-foreground">{o.userName}</td>
                          <td className="py-3 pr-4 font-medium text-foreground">
                            {o.total.toLocaleString()} DZD
                          </td>
                          <td className="py-3">
                            <span
                              className={
                                "inline-flex rounded-full px-2 py-0.5 text-xs font-semibold uppercase tracking-wider " +
                                (STAT_STYLES[o.status] ?? "bg-muted text-muted-foreground")
                              }
                            >
                              {o.status.replace("_", " ")}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="space-y-2 md:hidden">
                  {recentOrders.map((o) => (
                    <div key={o.id} className="flex items-center justify-between rounded-lg border border-border/50 p-3">
                      <div>
                        <p className="font-mono text-xs font-bold text-foreground">#{o.id.slice(0, 8).toUpperCase()}</p>
                        <p className="text-xs text-muted-foreground">{o.userName}</p>
                        <p className="text-sm font-medium mt-0.5">{o.total.toLocaleString()} DZD</p>
                      </div>
                      <span
                        className={
                          "inline-flex rounded-full px-2 py-0.5 text-xs font-semibold uppercase tracking-wider " +
                          (STAT_STYLES[o.status] ?? "bg-muted text-muted-foreground")
                        }
                      >
                        {o.status.replace("_", " ")}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Recent Custom Order Requests */}
        <Card className="border-border">
          <CardContent className="p-5">
            <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Scissors size={18} className="text-muted-foreground" />
                <h2 className="font-serif text-lg font-semibold text-foreground">Recent Custom Requests</h2>
              </div>
              <Link href="/secure-admin-panel/custom-orders" className="text-xs font-semibold text-dusty-rose-dark hover:underline uppercase tracking-wider">
                View All
              </Link>
            </div>

            {recentCustomOrders.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No custom order requests yet.
              </p>
            ) : (
              <>
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border/50 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        <th className="pb-3 pr-4">Request ID</th>
                        <th className="pb-3 pr-4">Customer</th>
                        <th className="pb-3 pr-4">Item Type</th>
                        <th className="pb-3">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentCustomOrders.map((o) => (
                        <tr key={o.id} className="border-b border-border/40 last:border-0 hover:bg-muted/10">
                          <td className="py-3 pr-4 font-mono text-xs font-bold text-foreground">
                            #{o.id.slice(0, 8).toUpperCase()}
                          </td>
                          <td className="py-3 pr-4 text-muted-foreground">{o.userName}</td>
                          <td className="py-3 pr-4 text-muted-foreground">{o.itemType}</td>
                          <td className="py-3">
                            <span
                              className={
                                "inline-flex rounded-full px-2 py-0.5 text-xs font-semibold uppercase tracking-wider " +
                                (CUSTOM_STATUS_STYLES[o.status] ?? "bg-muted text-muted-foreground")
                              }
                            >
                              {o.status.replace("_", " ")}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="space-y-2 md:hidden">
                  {recentCustomOrders.map((o) => (
                    <div key={o.id} className="flex items-center justify-between rounded-lg border border-border/50 p-3">
                      <div>
                        <p className="font-mono text-xs font-bold text-foreground">#{o.id.slice(0, 8).toUpperCase()}</p>
                        <p className="text-xs text-muted-foreground">{o.userName}</p>
                        <p className="text-xs text-muted-foreground">{o.itemType}</p>
                      </div>
                      <span
                        className={
                          "inline-flex rounded-full px-2 py-0.5 text-xs font-semibold uppercase tracking-wider " +
                          (CUSTOM_STATUS_STYLES[o.status] ?? "bg-muted text-muted-foreground")
                        }
                      >
                        {o.status.replace("_", " ")}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
