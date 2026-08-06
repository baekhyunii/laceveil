"use client";

import { useEffect, useState } from "react";
import {
  collection,
  getDocs,
  updateDoc,
  doc,
  query,
  orderBy,
} from "firebase/firestore";
import { getDb } from "@/lib/firebase/client";
import { Card, CardContent } from "@/components/ui";
import {
  ShoppingCart,
  Search,
  Eye,
  X,
  Loader2,
  Clock,
  MessageSquare,
  CheckCircle,
} from "lucide-react";
import type { SurCommandeOrder, SurCommandeStatus, TimelineEvent } from "@/types";

const STATUS_STYLES: Record<string, string> = {
  new: "bg-amber-100 text-amber-700 border-amber-200",
  confirmed: "bg-blue-100 text-blue-700 border-blue-200",
  deposit_paid: "bg-indigo-100 text-indigo-700 border-indigo-200",
  in_production: "bg-orange-100 text-orange-700 border-orange-200",
  ready: "bg-emerald-100 text-emerald-700 border-emerald-200",
  shipped: "bg-purple-100 text-purple-700 border-purple-200",
  delivered: "bg-green-100 text-green-700 border-green-200",
  cancelled: "bg-red-100 text-red-700 border-red-200",
};

const STATUS_OPTIONS: SurCommandeStatus[] = [
  "new",
  "confirmed",
  "deposit_paid",
  "in_production",
  "ready",
  "shipped",
  "delivered",
  "cancelled",
];

export default function AdminSurCommandePage() {
  const [orders, setOrders] = useState<SurCommandeOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<SurCommandeOrder | null>(null);

  const [prodNotes, setProdNotes] = useState("");
  const [prodStatus, setProdStatus] = useState<SurCommandeStatus | "">("");
  const [depositToggle, setDepositToggle] = useState(false);

  const [timelineEventTitle, setTimelineEventTitle] = useState("");
  const [timelineEventDesc, setTimelineEventDesc] = useState("");

  const fetchOrders = async () => {
    try {
      const db = getDb();
      const snap = await getDocs(
        query(collection(db, "surCommandeOrders"), orderBy("createdAt", "desc"))
      );
      setOrders(snap.docs.map((d) => ({ id: d.id, ...d.data() } as SurCommandeOrder)));
    } catch (err) {
      console.error("Error loading sur commande orders:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const openDetail = (order: SurCommandeOrder) => {
    setSelectedOrder(order);
    setProdNotes(order.adminNotes || "");
    setProdStatus("");
    setDepositToggle(order.depositPaid);
    setTimelineEventTitle("");
    setTimelineEventDesc("");
  };

  const saveUpdate = async () => {
    if (!selectedOrder) return;
    try {
      const db = getDb();
      const updates: Record<string, any> = {
        adminNotes: prodNotes,
        depositPaid: depositToggle,
        updatedAt: new Date(),
      };

      let updatedTimeline = [...(selectedOrder.timeline || [])];

      if (prodStatus && prodStatus !== selectedOrder.status) {
        updates.status = prodStatus;
        updatedTimeline.push({
          title: `Status: ${prodStatus.replace(/_/g, " ")}`,
          description: `Status changed from ${selectedOrder.status.replace(/_/g, " ")} to ${prodStatus.replace(/_/g, " ")}`,
          date: new Date().toLocaleDateString(),
        });
        updates.timeline = updatedTimeline;
      }

      const depositChanged = depositToggle !== selectedOrder.depositPaid;
      if (depositChanged) {
        updatedTimeline.push({
          title: depositToggle ? "Deposit Paid" : "Deposit Marked Unpaid",
          description: depositToggle ? "Customer deposit confirmed" : "Deposit status reset",
          date: new Date().toLocaleDateString(),
        });
        updates.timeline = updatedTimeline;
      }

      await updateDoc(doc(db, "surCommandeOrders", selectedOrder.id), updates);

      setOrders((prev) =>
        prev.map((o) => (o.id === selectedOrder.id ? { ...o, ...updates } : o))
      );
      setSelectedOrder((prev) => (prev ? { ...prev, ...updates } : null));
      setProdStatus("");
    } catch (err) {
      console.error("Failed to update:", err);
    }
  };

  const addTimelineEvent = async () => {
    if (!selectedOrder || !timelineEventTitle.trim()) return;
    try {
      const db = getDb();
      const newEvent: TimelineEvent = {
        title: timelineEventTitle.trim(),
        description: timelineEventDesc.trim(),
        date: new Date().toLocaleDateString(),
      };
      const updatedTimeline = [...(selectedOrder.timeline || []), newEvent];

      await updateDoc(doc(db, "surCommandeOrders", selectedOrder.id), {
        timeline: updatedTimeline,
        updatedAt: new Date(),
      });

      setOrders((prev) =>
        prev.map((o) => (o.id === selectedOrder.id ? { ...o, timeline: updatedTimeline } : o))
      );
      setSelectedOrder((prev) => (prev ? { ...prev, timeline: updatedTimeline } : null));
      setTimelineEventTitle("");
      setTimelineEventDesc("");
    } catch (err) {
      console.error("Failed to add timeline event:", err);
    }
  };

  const filteredOrders = orders.filter((o) => {
    const s = searchTerm.toLowerCase();
    return (
      o.orderNumber.toLowerCase().includes(s) ||
      o.userName.toLowerCase().includes(s) ||
      o.productName.toLowerCase().includes(s) ||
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
        <h1 className="font-serif text-2xl font-bold text-foreground">Sur Commande Orders</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage made-to-order requests placed via WhatsApp
        </p>
      </div>

      {/* Search */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            placeholder="Search by order, customer, product..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-md border border-border bg-background px-3 py-2 pl-9 text-sm focus:outline-none focus:ring-1 focus:ring-dusty-rose-dark"
          />
        </div>
      </div>

      {/* Orders list */}
      <Card className="border-border">
        <CardContent className="p-0">
          {/* Desktop table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/20 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="p-4">Order</th>
                  <th className="p-4">Date</th>
                  <th className="p-4">Customer</th>
                  <th className="p-4">Product</th>
                  <th className="p-4">Deposit</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-muted-foreground">
                      No orders found.
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((o) => (
                    <tr key={o.id} className="border-b border-border/50 hover:bg-muted/10">
                      <td className="p-4 font-mono text-xs font-bold text-foreground">
                        {o.orderNumber}
                      </td>
                      <td className="p-4 text-xs text-muted-foreground">
                        {o.createdAt?.toDate ? o.createdAt.toDate().toLocaleDateString() : "Just now"}
                      </td>
                      <td className="p-4">
                        <div className="font-medium text-foreground">{o.userName}</div>
                        <div className="text-xs text-muted-foreground">{o.userPhone}</div>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          {o.productImage && (
                            <img src={o.productImage} alt="" className="h-8 w-8 rounded object-cover bg-muted" />
                          )}
                          <span className="font-medium text-foreground truncate max-w-[160px]">{o.productName}</span>
                        </div>
                      </td>
                      <td className="p-4">
                        <span className={o.depositPaid ? "text-sage-dark font-medium" : "text-amber-600 font-medium"}>
                          {o.depositPaid ? "Paid" : "Pending"}
                        </span>
                      </td>
                      <td className="p-4">
                        <span
                          className={
                            "inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider border " +
                            (STATUS_STYLES[o.status] ?? "bg-muted text-muted-foreground")
                          }
                        >
                          {o.status.replace("_", " ")}
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => openDetail(o)}
                          className="inline-flex items-center gap-1 rounded border border-border px-2.5 py-1 text-xs font-semibold text-foreground hover:bg-muted"
                        >
                          <Eye size={12} /> View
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
              <p className="py-8 text-center text-muted-foreground">No orders found.</p>
            ) : (
              filteredOrders.map((o) => (
                <div key={o.id} className="rounded-lg border border-border bg-background p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-foreground">
                      {o.orderNumber}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {o.createdAt?.toDate ? o.createdAt.toDate().toLocaleDateString() : "Just now"}
                    </span>
                  </div>
                  <div className="mb-2 flex items-center gap-2">
                    {o.productImage && (
                      <img src={o.productImage} alt="" className="h-8 w-8 rounded object-cover bg-muted" />
                    )}
                    <div>
                      <p className="text-sm font-medium text-foreground">{o.productName}</p>
                      <p className="text-xs text-muted-foreground">{o.userName}</p>
                    </div>
                  </div>
                  <div className="mb-2 flex items-center gap-2 text-xs">
                    <span
                      className={
                        "inline-flex rounded-full px-2.5 py-0.5 font-semibold border " +
                        (STATUS_STYLES[o.status] ?? "bg-muted text-muted-foreground")
                      }
                    >
                      {o.status.replace("_", " ")}
                    </span>
                    <span className={o.depositPaid ? "text-sage-dark font-medium" : "text-amber-600 font-medium"}>
                      {o.depositPaid ? "Deposit Paid" : "Deposit Pending"}
                    </span>
                  </div>
                  <button
                    onClick={() => openDetail(o)}
                    className="flex w-full items-center justify-center gap-1.5 rounded-md border border-border px-3 py-2.5 text-sm font-medium text-foreground hover:bg-muted"
                  >
                    <Eye size={14} /> View Details
                  </button>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 pt-0 pb-0 md:pt-10 md:pb-10">
          <div className="relative flex min-h-screen w-full flex-col rounded-none border-border bg-background shadow-xl md:min-h-0 md:max-w-4xl md:rounded-lg md:border md:p-6 md:mx-4">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-border px-4 py-3 md:px-0 md:border-b md:pb-4">
              <div>
                <h2 className="font-serif text-lg font-bold text-foreground">
                  Sur Commande Details
                </h2>
                <p className="mt-1 font-mono text-xs text-muted-foreground">
                  {selectedOrder.orderNumber} — {selectedOrder.productName}
                </p>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="rounded p-2 text-muted-foreground hover:bg-muted"
              >
                <X size={20} />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-4 py-4 md:mt-4 grid gap-6 md:grid-cols-12 md:max-h-[70vh] md:pr-2">
              {/* Left: Order info */}
              <div className="space-y-4 md:col-span-5 md:border-r md:border-border/50 md:pr-4">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Customer Info
                  </h3>
                  <div className="mt-1 space-y-1.5 text-sm">
                    <p><span className="font-medium text-muted-foreground">Name:</span> {selectedOrder.userName}</p>
                    <p><span className="font-medium text-muted-foreground">Phone:</span> {selectedOrder.userPhone}</p>
                    <p><span className="font-medium text-muted-foreground">Email:</span> {selectedOrder.userEmail}</p>
                  </div>
                </div>

                <div className="border-t border-border/40 pt-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Product Details
                  </h3>
                  <div className="mt-1 space-y-1.5 text-sm">
                    <p><span className="font-medium text-muted-foreground">Product:</span> {selectedOrder.productName}</p>
                    <p><span className="font-medium text-muted-foreground">Price:</span> {selectedOrder.productPrice.toLocaleString()} DZD</p>
                    <p><span className="font-medium text-muted-foreground">Deposit ({selectedOrder.depositPercentage}%):</span> {selectedOrder.depositAmount.toLocaleString()} DZD</p>
                    <p><span className="font-medium text-muted-foreground">Balance:</span> {selectedOrder.remainingBalance.toLocaleString()} DZD</p>
                  </div>
                </div>

                {Object.keys(selectedOrder.selectedOptions).length > 0 && (
                  <div className="border-t border-border/40 pt-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Selected Options
                    </h3>
                    <div className="mt-1 space-y-1.5 text-sm">
                      {Object.entries(selectedOrder.selectedOptions).map(([k, v]) => (
                        v && <p key={k}><span className="font-medium text-muted-foreground">{k}:</span> {v}</p>
                      ))}
                    </div>
                  </div>
                )}

                {selectedOrder.specialInstructions && (
                  <div className="border-t border-border/40 pt-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Special Instructions
                    </h3>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-foreground/80">
                      {selectedOrder.specialInstructions}
                    </p>
                  </div>
                )}
              </div>

              {/* Middle: Management */}
              <div className="space-y-4 md:col-span-4 md:border-r md:border-border/50 md:pr-4">
                <h3 className="flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  <ShoppingCart size={12} /> Order Management
                </h3>

                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-semibold text-muted-foreground">Update Status</label>
                    <select
                      value={prodStatus || selectedOrder.status}
                      onChange={(e) => setProdStatus(e.target.value as SurCommandeStatus)}
                      className="mt-1 w-full rounded border border-border bg-background px-3 py-2 text-sm focus:outline-none"
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                          {s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="depositPaid"
                      checked={depositToggle}
                      onChange={(e) => setDepositToggle(e.target.checked)}
                      className="rounded border-border"
                    />
                    <label htmlFor="depositPaid" className="text-sm">
                      Deposit Paid ({selectedOrder.depositAmount.toLocaleString()} DZD)
                    </label>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-muted-foreground">Admin Notes</label>
                    <textarea
                      rows={4}
                      value={prodNotes}
                      onChange={(e) => setProdNotes(e.target.value)}
                      placeholder="Private notes about this order..."
                      className="mt-1 w-full rounded border border-border bg-background px-3 py-2 text-sm focus:outline-none"
                    />
                  </div>

                  <button
                    onClick={saveUpdate}
                    className="btn-pill btn-pill--dark w-full text-sm"
                  >
                    Save Changes
                  </button>
                </div>
              </div>

              {/* Right: Timeline */}
              <div className="space-y-4 md:col-span-3">
                <h3 className="flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  <Clock size={12} /> Timeline Log
                </h3>

                <div className="max-h-[160px] space-y-3 overflow-y-auto pr-1">
                  {selectedOrder.timeline && selectedOrder.timeline.length > 0 ? (
                    selectedOrder.timeline.map((event, idx) => (
                      <div key={idx} className="border-l-2 border-dusty-rose pb-2 pl-3">
                        <p className="text-xs font-bold text-foreground">{event.title}</p>
                        {event.description && (
                          <p className="text-[10px] leading-tight text-muted-foreground">{event.description}</p>
                        )}
                        <p className="text-[9px] italic text-muted-foreground/60">{event.date}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs italic text-muted-foreground">No events logged.</p>
                  )}
                </div>

                <div className="space-y-2 border-t border-border/40 pt-3">
                  <p className="text-xs font-bold uppercase text-muted-foreground">Add Event</p>
                  <input
                    placeholder="Event title"
                    value={timelineEventTitle}
                    onChange={(e) => setTimelineEventTitle(e.target.value)}
                    className="w-full rounded border border-border bg-background px-2 py-1.5 text-xs focus:outline-none"
                  />
                  <textarea
                    rows={2}
                    placeholder="Event description..."
                    value={timelineEventDesc}
                    onChange={(e) => setTimelineEventDesc(e.target.value)}
                    className="w-full rounded border border-border bg-background px-2 py-1.5 text-xs focus:outline-none"
                  />
                  <button
                    onClick={addTimelineEvent}
                    disabled={!timelineEventTitle.trim()}
                    className="w-full rounded bg-muted-foreground/10 py-1.5 text-xs font-semibold hover:bg-dusty-rose-light hover:text-dusty-rose-dark disabled:opacity-55"
                  >
                    Add to Timeline
                  </button>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="sticky bottom-0 flex justify-end gap-3 border-t border-border bg-background px-4 py-3 md:static md:mt-6 md:pt-4">
              <button
                onClick={() => setSelectedOrder(null)}
                className="btn-pill btn-pill--outline text-sm"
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
