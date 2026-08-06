"use client";

import { useEffect, useState } from "react";
import {
  collection,
  getDocs,
  updateDoc,
  doc,
} from "firebase/firestore";
import { getDb } from "@/lib/firebase/client";
import { normalizeOrder, orderCreatedAtMs } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui";
import {
  ShoppingBag,
  Search,
  Eye,
  Check,
  X,
  Loader2,
  DollarSign,
  Calendar,
  User as UserIcon,
} from "lucide-react";

interface Order {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  items: Array<{
    productId: string;
    productName: string;
    productImage: string;
    price: number;
    quantity: number;
    selectedOptions?: Record<string, string>;
  }>;
  subtotal: number;
  discount: number;
  total: number;
  status: string;
  paymentMethod: string;
  shippingAddress: {
    fullName: string;
    line1: string;
    city: string;
    phone: string;
    wilaya: string;
  };
  depositPaid: boolean;
  depositAmount?: number;
  balancePaid: boolean;
  balanceAmount?: number;
  createdAt: any;
  updatedAt: any;
}

const STAT_STYLES: Record<string, string> = {
  pending: "bg-amber-100 text-amber-700 border-amber-200",
  confirmed: "bg-blue-100 text-blue-700 border-blue-200",
  in_production: "bg-orange-100 text-orange-700 border-orange-200",
  ready: "bg-indigo-100 text-indigo-700 border-indigo-200",
  shipped: "bg-purple-100 text-purple-700 border-purple-200",
  delivered: "bg-green-100 text-green-700 border-green-200",
  cancelled: "bg-red-100 text-red-700 border-red-200",
  refunded: "bg-gray-100 text-gray-700 border-gray-200",
};

const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "in_production",
  "ready",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const fetchOrders = async () => {
    try {
      const db = getDb();
      const snap = await getDocs(collection(db, "orders"));
      setOrders(
        snap.docs
          .map((d) =>
            normalizeOrder({ id: d.id, ...d.data() }) as unknown as Order
          )
          .sort((a, b) => orderCreatedAtMs(b) - orderCreatedAtMs(a))
      );
    } catch (err) {
      console.error("Error fetching orders:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    setUpdatingId(orderId);
    try {
      const db = getDb();
      await updateDoc(doc(db, "orders", orderId), {
        status: newStatus,
        updatedAt: new Date(),
      });
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
      );
      if (selectedOrder?.id === orderId) {
        setSelectedOrder((prev) => (prev ? { ...prev, status: newStatus } : null));
      }
    } catch (err) {
      console.error("Failed to update status:", err);
    } finally {
      setUpdatingId(null);
    }
  };

  const togglePaymentField = async (orderId: string, field: "depositPaid" | "balancePaid", currentVal: boolean) => {
    try {
      const db = getDb();
      await updateDoc(doc(db, "orders", orderId), {
        [field]: !currentVal,
        updatedAt: new Date(),
      });
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, [field]: !currentVal } : o))
      );
      if (selectedOrder?.id === orderId) {
        setSelectedOrder((prev) => (prev ? { ...prev, [field]: !currentVal } : null));
      }
    } catch (err) {
      console.error(`Failed to update payment status:`, err);
    }
  };

  const filteredOrders = orders.filter((o) => {
    const s = searchTerm.toLowerCase();
    return (
      o.id.toLowerCase().includes(s) ||
      o.userName.toLowerCase().includes(s) ||
      (o.userEmail && o.userEmail.toLowerCase().includes(s)) ||
      o.status.toLowerCase().includes(s)
    );
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={32} className="animate-spin text-dusty-rose-dark" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-foreground">Orders</h1>
        <p className="text-sm text-muted-foreground mt-1">Manage customer purchases, update production states, and log payments</p>
      </div>

      {/* Controls */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            placeholder="Search by ID, name, email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-dusty-rose-dark"
          />
        </div>
      </div>

      {/* Orders List */}
      <Card className="border-border">
        <CardContent className="p-0">
          {/* Desktop table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/20 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="p-4">Order ID</th>
                  <th className="p-4">Date</th>
                  <th className="p-4">Customer</th>
                  <th className="p-4">Payment Tracking</th>
                  <th className="p-4">Total</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-muted-foreground">
                      No orders found matching the filter.
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((o) => (
                    <tr key={o.id} className="border-b border-border/50 hover:bg-muted/10">
                      <td className="p-4 font-mono text-xs font-bold text-foreground">
                        #{o.id.slice(0, 8).toUpperCase()}
                      </td>
                      <td className="p-4 text-muted-foreground text-xs">
                        {o.createdAt?.toDate ? o.createdAt.toDate().toLocaleDateString() : "Just now"}
                      </td>
                      <td className="p-4">
                        <div className="font-medium text-foreground">{o.userName}</div>
                        <div className="text-xs text-muted-foreground">{o.userEmail}</div>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => togglePaymentField(o.id, "depositPaid", o.depositPaid)}
                            className={`flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium border ${
                              o.depositPaid
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-red-50 text-red-700 border-red-200"
                            }`}
                          >
                            Deposit: {o.depositPaid ? "Paid" : "Unpaid"}
                          </button>
                          <button
                            onClick={() => togglePaymentField(o.id, "balancePaid", o.balancePaid)}
                            className={`flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium border ${
                              o.balancePaid
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-red-50 text-red-700 border-red-200"
                            }`}
                          >
                            Balance: {o.balancePaid ? "Paid" : "Unpaid"}
                          </button>
                        </div>
                      </td>
                      <td className="p-4 font-semibold text-foreground">
                        {o.total.toLocaleString()} DZD
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <select
                            value={o.status}
                            disabled={updatingId === o.id}
                            onChange={(e) => handleStatusChange(o.id, e.target.value)}
                            className="rounded border border-border bg-background px-2.5 py-1 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-dusty-rose-dark"
                          >
                            {ORDER_STATUSES.map((status) => (
                              <option key={status} value={status}>
                                {status.charAt(0).toUpperCase() + status.slice(1).replace("_", " ")}
                              </option>
                            ))}
                          </select>
                          {updatingId === o.id && <Loader2 size={12} className="animate-spin text-muted-foreground" />}
                        </div>
                      </td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => setSelectedOrder(o)}
                          className="inline-flex items-center gap-1 rounded border border-border px-2.5 py-1 text-xs font-semibold hover:bg-muted text-foreground"
                        >
                          <Eye size={12} />
                          Details
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="space-y-3 p-4 md:hidden">
            {filteredOrders.length === 0 ? (
              <p className="py-8 text-center text-muted-foreground">No orders found matching the filter.</p>
            ) : (
              filteredOrders.map((o) => (
                <div key={o.id} className="rounded-lg border border-border bg-background p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono text-xs font-bold text-foreground">
                      #{o.id.slice(0, 8).toUpperCase()}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {o.createdAt?.toDate ? o.createdAt.toDate().toLocaleDateString() : "Just now"}
                    </span>
                  </div>
                  <div className="mb-2">
                    <p className="text-sm font-medium text-foreground">{o.userName}</p>
                    <p className="text-xs text-muted-foreground">{o.userEmail}</p>
                  </div>
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => togglePaymentField(o.id, "depositPaid", o.depositPaid)}
                      className={`rounded px-2.5 py-1 text-xs font-medium border ${
                        o.depositPaid
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-red-50 text-red-700 border-red-200"
                      }`}
                    >
                      Deposit: {o.depositPaid ? "Paid" : "Unpaid"}
                    </button>
                    <button
                      onClick={() => togglePaymentField(o.id, "balancePaid", o.balancePaid)}
                      className={`rounded px-2.5 py-1 text-xs font-medium border ${
                        o.balancePaid
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-red-50 text-red-700 border-red-200"
                      }`}
                    >
                      Balance: {o.balancePaid ? "Paid" : "Unpaid"}
                    </button>
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-sm font-semibold text-foreground">{o.total.toLocaleString()} DZD</span>
                    </div>
                    <select
                      value={o.status}
                      disabled={updatingId === o.id}
                      onChange={(e) => handleStatusChange(o.id, e.target.value)}
                      className="rounded border border-border bg-background px-2 py-1 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-dusty-rose-dark"
                    >
                      {ORDER_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {status.charAt(0).toUpperCase() + status.slice(1).replace("_", " ")}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    onClick={() => setSelectedOrder(o)}
                    className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-md border border-border px-3 py-2.5 text-sm font-medium text-foreground hover:bg-muted"
                  >
                    <Eye size={14} />
                    View Details
                  </button>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Details Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 pt-0 pb-0 md:pt-10 md:pb-10">
          <div className="relative flex min-h-screen w-full flex-col rounded-none border-border bg-background shadow-xl md:min-h-0 md:max-w-2xl md:rounded-lg md:border md:p-6 md:mx-4">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-border px-4 py-3 md:px-0 md:pb-4 md:border-b">
              <div>
                <h2 className="font-serif text-lg font-bold text-foreground">
                  Order Details
                </h2>
                <p className="text-xs text-muted-foreground mt-1 font-mono">
                  #{selectedOrder.id.toUpperCase()}
                </p>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="rounded p-2 text-muted-foreground hover:bg-muted"
              >
                <X size={20} />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto px-4 py-4 md:px-0 md:mt-4 grid gap-6 md:grid-cols-2">
              <div className="space-y-4">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                    <UserIcon size={12} /> Customer
                  </h3>
                  <p className="text-sm font-medium mt-1">{selectedOrder.userName}</p>
                  <p className="text-xs text-muted-foreground">{selectedOrder.userEmail}</p>
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                    <Calendar size={12} /> Shipping Address
                  </h3>
                  <div className="text-sm mt-1 space-y-0.5 text-foreground/80">
                    <p className="font-semibold text-foreground">{selectedOrder.shippingAddress.fullName}</p>
                    <p>{selectedOrder.shippingAddress.line1}</p>
                    <p>{selectedOrder.shippingAddress.city}, {selectedOrder.shippingAddress.wilaya}</p>
                    <p className="text-xs text-muted-foreground font-mono">Phone: {selectedOrder.shippingAddress.phone}</p>
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                    <DollarSign size={12} /> Payment Info
                  </h3>
                  <div className="text-sm mt-1 space-y-1">
                    <p className="text-xs text-muted-foreground">Method: <span className="font-semibold text-foreground">{selectedOrder.paymentMethod}</span></p>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium border ${
                        selectedOrder.depositPaid ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-red-50 text-red-700 border-red-200"
                      }`}>
                        Deposit: {selectedOrder.depositPaid ? "Paid" : "Unpaid"}
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium border ${
                        selectedOrder.balancePaid ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-red-50 text-red-700 border-red-200"
                      }`}>
                        Balance: {selectedOrder.balancePaid ? "Paid" : "Unpaid"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
                  Items
                </h3>
                <div className="space-y-3 max-h-[220px] overflow-y-auto border border-border rounded-md p-3 bg-muted/10">
                  {selectedOrder.items.map((item, idx) => (
                    <div key={idx} className="flex gap-3 items-center border-b border-border/40 pb-2 last:border-0 last:pb-0">
                      <img src={item.productImage || "https://images.unsplash.com/photo-1590736969955-71cc94901144?w=100"} alt="" className="h-10 w-10 rounded object-cover" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold truncate">{item.productName}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {item.quantity} x {item.price.toLocaleString()} DZD
                        </p>
                        {item.selectedOptions && Object.keys(item.selectedOptions).length > 0 && (
                          <p className="text-[9px] text-dusty-rose-dark truncate">
                            {Object.entries(item.selectedOptions).map(([k, v]) => `${k}: ${v}`).join(", ")}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 pt-3 border-t border-border space-y-1.5 text-xs">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Subtotal</span>
                    <span>{selectedOrder.subtotal.toLocaleString()} DZD</span>
                  </div>
                  {selectedOrder.discount > 0 && (
                    <div className="flex justify-between text-red-600 font-medium">
                      <span>Discount</span>
                      <span>-{selectedOrder.discount.toLocaleString()} DZD</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-sm text-foreground pt-1 border-t border-dashed border-border">
                    <span>Total Paid/Due</span>
                    <span>{selectedOrder.total.toLocaleString()} DZD</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="sticky bottom-0 flex justify-end gap-3 border-t border-border bg-background px-4 py-3 md:static md:mt-6 md:pt-4">
              <button
                onClick={() => setSelectedOrder(null)}
                className="btn-pill btn-pill--dark text-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
