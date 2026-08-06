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
  Scissors,
  Search,
  Eye,
  Check,
  X,
  Loader2,
  DollarSign,
  Calendar,
  MessageSquare,
  FileText,
  Clock,
} from "lucide-react";

interface TimelineEvent {
  title: string;
  description: string;
  date: string;
}

interface CustomOrderRequest {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  phone: string;
  itemType: string;
  description: string;
  inspirationImages: string[];
  dimensions: string;
  materialPreference: string;
  budgetRange: string;
  neededBy: string;
  status: string; // pending_review, quoted, deposit_paid, in_production, completed, declined
  quotedPrice?: number;
  depositAmount?: number;
  productionNotes?: string;
  timeline?: TimelineEvent[];
  createdAt: any;
  updatedAt: any;
}

const STATUS_STYLES: Record<string, string> = {
  pending_review: "bg-amber-100 text-amber-700 border-amber-200",
  quoted: "bg-blue-100 text-blue-700 border-blue-200",
  awaiting_deposit: "bg-cyan-100 text-cyan-700 border-cyan-200",
  deposit_paid: "bg-indigo-100 text-indigo-700 border-indigo-200",
  in_production: "bg-orange-100 text-orange-700 border-orange-200",
  ready: "bg-emerald-100 text-emerald-700 border-emerald-200",
  shipped: "bg-purple-100 text-purple-700 border-purple-200",
  delivered: "bg-green-100 text-green-700 border-green-200",
  declined: "bg-red-100 text-red-700 border-red-200",
};

export default function AdminCustomOrdersPage() {
  const [requests, setRequests] = useState<CustomOrderRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedReq, setSelectedReq] = useState<CustomOrderRequest | null>(null);

  // Quote Form state
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [quotedPrice, setQuotedPrice] = useState("");
  const [depositAmount, setDepositAmount] = useState("");

  // Production Notes & Status state
  const [prodNotes, setProdNotes] = useState("");
  const [prodStatus, setProdStatus] = useState("");

  // Timeline Event Form state
  const [timelineEventTitle, setTimelineEventTitle] = useState("");
  const [timelineEventDesc, setTimelineEventDesc] = useState("");

  const fetchRequests = async () => {
    try {
      const db = getDb();
      const snap = await getDocs(
        query(collection(db, "customOrderRequests"), orderBy("createdAt", "desc"))
      );
      setRequests(
        snap.docs.map((d) => ({ id: d.id, ...d.data() } as CustomOrderRequest))
      );
    } catch (err) {
      console.error("Error loading custom orders:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleOpenQuote = (req: CustomOrderRequest) => {
    setSelectedReq(req);
    setQuotedPrice(req.quotedPrice ? String(req.quotedPrice) : "");
    setDepositAmount(req.depositAmount ? String(req.depositAmount) : "");
    setQuoteOpen(true);
  };

  const submitQuote = async () => {
    if (!selectedReq) return;
    const priceNum = Number(quotedPrice) || 0;
    const depNum = Number(depositAmount) || 0;

    try {
      const db = getDb();
      const newTimelineEvent: TimelineEvent = {
        title: "Quote Sent",
        description: `Quoted price: ${priceNum.toLocaleString()} DZD with ${depNum.toLocaleString()} DZD deposit required.`,
        date: new Date().toLocaleDateString(),
      };

      const updatedTimeline = [...(selectedReq.timeline || []), newTimelineEvent];

      await updateDoc(doc(db, "customOrderRequests", selectedReq.id), {
        quotedPrice: priceNum,
        depositAmount: depNum,
        status: "quoted",
        timeline: updatedTimeline,
        updatedAt: new Date(),
      });

      setRequests((prev) =>
        prev.map((r) =>
          r.id === selectedReq.id
            ? { ...r, quotedPrice: priceNum, depositAmount: depNum, status: "quoted", timeline: updatedTimeline }
            : r
        )
      );

      // Keep detail modal updated
      setSelectedReq((prev) =>
        prev
          ? { ...prev, quotedPrice: priceNum, depositAmount: depNum, status: "quoted", timeline: updatedTimeline }
          : null
      );

      setQuoteOpen(false);
    } catch (err) {
      console.error("Failed to submit quote:", err);
    }
  };

  const updateProduction = async () => {
    if (!selectedReq) return;
    try {
      const db = getDb();
      const updates: any = {
        productionNotes: prodNotes,
        updatedAt: new Date(),
      };

      let updatedTimeline = [...(selectedReq.timeline || [])];

      if (prodStatus && prodStatus !== selectedReq.status) {
        updates.status = prodStatus;
        const newTimelineEvent: TimelineEvent = {
          title: `Status Updated`,
          description: `Custom request status updated to: ${prodStatus.charAt(0).toUpperCase() + prodStatus.slice(1).replace("_", " ")}`,
          date: new Date().toLocaleDateString(),
        };
        updatedTimeline.push(newTimelineEvent);
        updates.timeline = updatedTimeline;
      }

      await updateDoc(doc(db, "customOrderRequests", selectedReq.id), updates);

      setRequests((prev) =>
        prev.map((r) =>
          r.id === selectedReq.id
            ? { ...r, ...updates }
            : r
        )
      );

      setSelectedReq((prev) =>
        prev ? { ...prev, ...updates } : null
      );

      setProdStatus("");
      setProdNotes("");
    } catch (err) {
      console.error("Failed to update production:", err);
    }
  };

  const addTimelineEvent = async () => {
    if (!selectedReq || !timelineEventTitle.trim()) return;
    try {
      const db = getDb();
      const newEvent: TimelineEvent = {
        title: timelineEventTitle.trim(),
        description: timelineEventDesc.trim(),
        date: new Date().toLocaleDateString(),
      };

      const updatedTimeline = [...(selectedReq.timeline || []), newEvent];

      await updateDoc(doc(db, "customOrderRequests", selectedReq.id), {
        timeline: updatedTimeline,
        updatedAt: new Date(),
      });

      setRequests((prev) =>
        prev.map((r) => (r.id === selectedReq.id ? { ...r, timeline: updatedTimeline } : r))
      );

      setSelectedReq((prev) => (prev ? { ...prev, timeline: updatedTimeline } : null));

      setTimelineEventTitle("");
      setTimelineEventDesc("");
    } catch (err) {
      console.error("Failed to add timeline event:", err);
    }
  };

  const filteredRequests = requests.filter((r) => {
    const s = searchTerm.toLowerCase();
    return (
      r.id.toLowerCase().includes(s) ||
      r.userName.toLowerCase().includes(s) ||
      r.itemType.toLowerCase().includes(s) ||
      r.status.toLowerCase().includes(s)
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
        <h1 className="font-serif text-2xl font-bold text-foreground">Custom Order Requests</h1>
        <p className="text-sm text-muted-foreground mt-1">Review custom designer briefs, draft quotes, and update order timelines</p>
      </div>

      {/* Controls */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            placeholder="Search by ID, name, status, item..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-dusty-rose-dark"
          />
        </div>
      </div>

      {/* Requests list */}
      <Card className="border-border">
        <CardContent className="p-0">
          {/* Desktop table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/20 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="p-4">Request ID</th>
                  <th className="p-4">Date</th>
                  <th className="p-4">Customer</th>
                  <th className="p-4">Item Type</th>
                  <th className="p-4">Budget Range</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredRequests.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-muted-foreground">
                      No custom requests found.
                    </td>
                  </tr>
                ) : (
                  filteredRequests.map((r) => (
                    <tr key={r.id} className="border-b border-border/50 hover:bg-muted/10">
                      <td className="p-4 font-mono text-xs font-bold text-foreground">
                        #{r.id.slice(0, 8).toUpperCase()}
                      </td>
                      <td className="p-4 text-muted-foreground text-xs">
                        {r.createdAt?.toDate ? r.createdAt.toDate().toLocaleDateString() : "Just now"}
                      </td>
                      <td className="p-4">
                        <div className="font-medium text-foreground">{r.userName}</div>
                        <div className="text-xs text-muted-foreground">{r.userEmail}</div>
                      </td>
                      <td className="p-4 font-medium text-foreground">{r.itemType}</td>
                      <td className="p-4 text-muted-foreground">{r.budgetRange}</td>
                      <td className="p-4">
                        <span
                          className={
                            "inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider border " +
                            (STATUS_STYLES[r.status] ?? "bg-muted text-muted-foreground")
                          }
                        >
                          {r.status.replace("_", " ")}
                        </span>
                      </td>
                      <td className="p-4 text-right space-x-2">
                        <button
                          onClick={() => {
                            setSelectedReq(r);
                            setProdNotes(r.productionNotes || "");
                          }}
                          className="inline-flex items-center gap-1 rounded border border-border px-2.5 py-1 text-xs font-semibold hover:bg-muted text-foreground"
                        >
                          <Eye size={12} /> View
                        </button>
                        <button
                          onClick={() => handleOpenQuote(r)}
                          className="inline-flex items-center gap-1 rounded bg-dusty-rose-dark px-2.5 py-1 text-xs font-semibold text-white hover:bg-dusty-rose transition-colors"
                        >
                          <DollarSign size={12} /> Quote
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
            {filteredRequests.length === 0 ? (
              <p className="py-8 text-center text-muted-foreground">No custom requests found.</p>
            ) : (
              filteredRequests.map((r) => (
                <div key={r.id} className="rounded-lg border border-border bg-background p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono text-xs font-bold text-foreground">
                      #{r.id.slice(0, 8).toUpperCase()}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {r.createdAt?.toDate ? r.createdAt.toDate().toLocaleDateString() : "Just now"}
                    </span>
                  </div>
                  <div className="mb-2">
                    <p className="text-sm font-medium text-foreground">{r.userName}</p>
                    <p className="text-xs text-muted-foreground">{r.userEmail}</p>
                  </div>
                  <div className="mb-2 flex flex-wrap gap-2 text-xs">
                    <span className="rounded bg-muted px-2 py-0.5 font-medium">{r.itemType}</span>
                    <span className="rounded bg-muted px-2 py-0.5 text-muted-foreground">{r.budgetRange}</span>
                  </div>
                  <div className="mb-3">
                    <span
                      className={
                        "inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider border " +
                        (STATUS_STYLES[r.status] ?? "bg-muted text-muted-foreground")
                      }
                    >
                      {r.status.replace("_", " ")}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setSelectedReq(r);
                        setProdNotes(r.productionNotes || "");
                      }}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-md border border-border px-3 py-2.5 text-sm font-medium text-foreground hover:bg-muted"
                    >
                      <Eye size={14} /> View
                    </button>
                    <button
                      onClick={() => handleOpenQuote(r)}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-md bg-dusty-rose-dark px-3 py-2.5 text-sm font-medium text-white hover:bg-dusty-rose"
                    >
                      <DollarSign size={14} /> Quote
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Details & Production Notes Modal */}
      {selectedReq && !quoteOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 pt-0 pb-0 md:pt-10 md:pb-10">
          <div className="relative flex min-h-screen w-full flex-col rounded-none border-border bg-background shadow-xl md:min-h-0 md:max-w-4xl md:rounded-lg md:border md:p-6 md:mx-4">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-border px-4 py-3 md:px-0 md:pb-4 md:border-b">
              <div>
                <h2 className="font-serif text-lg font-bold text-foreground">
                  Custom Request Details
                </h2>
                <p className="text-xs text-muted-foreground mt-1 font-mono">
                  #{selectedReq.id.toUpperCase()} — {selectedReq.itemType}
                </p>
              </div>
              <button
                onClick={() => setSelectedReq(null)}
                className="rounded p-2 text-muted-foreground hover:bg-muted"
              >
                <X size={20} />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-4 py-4 md:px-0 md:mt-4 grid gap-6 md:grid-cols-12 md:max-h-[70vh] md:pr-2">
              {/* Left Column: Brief details */}
              <div className="space-y-4 md:col-span-5 md:border-r md:border-border/50 md:pr-4">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Customer Brief</h3>
                  <div className="text-sm mt-1 space-y-1.5">
                    <p><span className="font-medium text-muted-foreground">Name:</span> {selectedReq.userName}</p>
                    <p><span className="font-medium text-muted-foreground">Phone:</span> {selectedReq.phone}</p>
                    <p><span className="font-medium text-muted-foreground">Needed By:</span> {selectedReq.neededBy}</p>
                    <p><span className="font-medium text-muted-foreground">Dimensions:</span> {selectedReq.dimensions}</p>
                    <p><span className="font-medium text-muted-foreground">Material:</span> {selectedReq.materialPreference}</p>
                    <p><span className="font-medium text-muted-foreground">Budget:</span> {selectedReq.budgetRange}</p>
                  </div>
                </div>

                <div className="pt-3 border-t border-border/40">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Description</h3>
                  <p className="text-sm text-foreground/80 mt-1 leading-relaxed whitespace-pre-wrap">{selectedReq.description}</p>
                </div>

                {selectedReq.inspirationImages && selectedReq.inspirationImages.length > 0 && (
                  <div className="pt-3 border-t border-border/40">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Inspiration Images</h3>
                    <div className="flex flex-wrap gap-2">
                      {selectedReq.inspirationImages.map((img, i) => (
                        <a key={i} href={img} target="_blank" rel="noopener noreferrer" className="h-16 w-16 overflow-hidden rounded border border-border block hover:opacity-85 transition-opacity">
                          <img src={img} alt="" className="h-full w-full object-cover" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Middle Column: Production & Notes */}
              <div className="space-y-4 md:col-span-4 md:pr-4 md:border-r md:border-border/50">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                  <Scissors size={12} /> Production Management
                </h3>
                
                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-semibold text-muted-foreground">Update Status</label>
                    <select
                      value={prodStatus || selectedReq.status}
                      onChange={(e) => setProdStatus(e.target.value)}
                      className="w-full mt-1 rounded border border-border bg-background px-3 py-2 text-sm focus:outline-none"
                    >
                      <option value="pending_review">Pending Review</option>
                      <option value="quoted">Quoted</option>
                      <option value="awaiting_deposit">Awaiting Deposit</option>
                      <option value="deposit_paid">Deposit Paid</option>
                      <option value="in_production">In Production</option>
                      <option value="ready">Ready</option>
                      <option value="shipped">Shipped</option>
                      <option value="delivered">Delivered</option>
                      <option value="declined">Declined</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-muted-foreground">Production Notes</label>
                    <textarea
                      rows={4}
                      value={prodNotes}
                      onChange={(e) => setProdNotes(e.target.value)}
                      placeholder="Add private designer/artisan notes here..."
                      className="w-full mt-1 rounded border border-border bg-background px-3 py-2 text-sm focus:outline-none"
                    />
                  </div>

                  <button
                    onClick={updateProduction}
                    className="w-full btn-pill btn-pill--dark text-sm"
                  >
                    Save Notes & Status
                  </button>
                </div>
              </div>

              {/* Right Column: Timeline Events */}
              <div className="space-y-4 md:col-span-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                  <Clock size={12} /> Timeline & Timeline Log
                </h3>

                {/* Event timeline log */}
                <div className="space-y-3 max-h-[160px] overflow-y-auto pr-1">
                  {selectedReq.timeline && selectedReq.timeline.length > 0 ? (
                    selectedReq.timeline.map((event, idx) => (
                      <div key={idx} className="border-l-2 border-dusty-rose pl-3 space-y-0.5 pb-2">
                        <p className="text-xs font-bold text-foreground">{event.title}</p>
                        <p className="text-[10px] text-muted-foreground leading-tight">{event.description}</p>
                        <p className="text-[9px] text-muted-foreground/60 italic">{event.date}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-muted-foreground italic">No events logged.</p>
                  )}
                </div>

                {/* Add timeline event form */}
                <div className="border-t border-border/40 pt-3 space-y-2">
                  <p className="text-xs font-bold uppercase text-muted-foreground">Add Custom Event</p>
                  <input
                    placeholder="Event title (e.g. Fitting scheduled)"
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
                    Add Timeline Log
                  </button>
                </div>
              </div>
            </div>

            <div className="sticky bottom-0 flex justify-end gap-3 border-t border-border bg-background px-4 py-3 md:static md:mt-6 md:pt-4">
              <button
                onClick={() => setSelectedReq(null)}
                className="btn-pill btn-pill--outline text-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quote Dialog Modal */}
      {quoteOpen && selectedReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-lg border border-border bg-background p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="font-serif text-lg font-bold">Send Quote Proposal</h2>
              <button onClick={() => setQuoteOpen(false)} className="rounded p-2 hover:bg-muted text-muted-foreground">
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
                  Quoted Total Price (DZD) *
                </label>
                <input
                  type="number"
                  placeholder="e.g. 45000"
                  value={quotedPrice}
                  onChange={(e) => setQuotedPrice(e.target.value)}
                  className="w-full mt-1 rounded border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-dusty-rose-dark"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
                  Required Deposit Amount (DZD) *
                </label>
                <input
                  type="number"
                  placeholder="e.g. 22500"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  className="w-full mt-1 rounded border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-dusty-rose-dark"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3 border-t border-border pt-4">
              <button
                onClick={() => setQuoteOpen(false)}
                className="btn-pill btn-pill--outline text-sm"
              >
                Cancel
              </button>
              <button
                onClick={submitQuote}
                disabled={!quotedPrice || !depositAmount}
                className="btn-pill btn-pill--dark text-sm"
              >
                Submit Proposal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
