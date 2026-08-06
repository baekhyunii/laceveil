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
import { Loader2, Shield, ShieldOff, Search } from "lucide-react";
import type { Timestamp } from "firebase/firestore";

interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  phone: string;
  admin: boolean;
  createdAt: Timestamp;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  const load = async () => {
    try {
      const db = getDb();
      const snap = await getDocs(
        query(collection(db, "users"), orderBy("createdAt", "desc"))
      );
      setUsers(
        snap.docs.map((d) => ({ uid: d.id, ...d.data() } as UserProfile))
      );
    } catch (err) {
      console.error("Error fetching users:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const toggleAdmin = async (u: UserProfile) => {
    try {
      const db = getDb();
      await updateDoc(doc(db, "users", u.uid), { admin: !u.admin });
      setUsers((prev) =>
        prev.map((item) =>
          item.uid === u.uid ? { ...item, admin: !item.admin } : item
        )
      );
    } catch (err) {
      console.error("Failed to toggle admin:", err);
    }
  };

  const filtered = users.filter(
    (u) =>
      u.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.displayName?.toLowerCase().includes(searchTerm.toLowerCase())
  );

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
        <h1 className="font-serif text-2xl font-bold text-foreground">Users</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage registered users and admin permissions
        </p>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
        <input
          placeholder="Search by name or email..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-9 rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-dusty-rose-dark"
        />
      </div>

      <Card className="border-border">
        <CardContent className="p-0">
          {/* Desktop table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/20 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="p-4">User</th>
                  <th className="p-4">Email</th>
                  <th className="p-4">Phone</th>
                  <th className="p-4">Role</th>
                  <th className="p-4">Joined</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-muted-foreground">
                      No users found.
                    </td>
                  </tr>
                ) : (
                  filtered.map((u) => (
                    <tr key={u.uid} className="border-b border-border/50 hover:bg-muted/10">
                      <td className="p-4 font-medium text-foreground">
                        {u.displayName || "—"}
                      </td>
                      <td className="p-4 text-muted-foreground">{u.email || "—"}</td>
                      <td className="p-4 text-muted-foreground">{u.phone || "—"}</td>
                      <td className="p-4">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold uppercase tracking-wider border ${
                            u.admin
                              ? "bg-dusty-rose/10 text-dusty-rose-dark border-dusty-rose/30"
                              : "bg-muted text-muted-foreground border-border"
                          }`}
                        >
                          {u.admin ? "Admin" : "Customer"}
                        </span>
                      </td>
                      <td className="p-4 text-xs text-muted-foreground">
                        {u.createdAt?.toDate?.()
                          ? u.createdAt.toDate().toLocaleDateString()
                          : "—"}
                      </td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => toggleAdmin(u)}
                          className={`inline-flex items-center gap-1 rounded border px-2.5 py-1 text-xs font-semibold ${
                            u.admin
                              ? "border-red-200 bg-red-50 text-red-600 hover:bg-red-100"
                              : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          }`}
                        >
                          {u.admin ? (
                            <>
                              <ShieldOff size={12} /> Remove Admin
                            </>
                          ) : (
                            <>
                              <Shield size={12} /> Make Admin
                            </>
                          )}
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
            {filtered.length === 0 ? (
              <p className="py-8 text-center text-muted-foreground">No users found.</p>
            ) : (
              filtered.map((u) => (
                <div key={u.uid} className="rounded-lg border border-border bg-background p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="font-medium text-foreground">{u.displayName || "—"}</p>
                      <p className="text-xs text-muted-foreground">{u.email || "—"}</p>
                    </div>
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold uppercase tracking-wider border ${
                        u.admin
                          ? "bg-dusty-rose/10 text-dusty-rose-dark border-dusty-rose/30"
                          : "bg-muted text-muted-foreground border-border"
                      }`}
                    >
                      {u.admin ? "Admin" : "Customer"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">
                      {u.phone || "No phone"} &middot; {u.createdAt?.toDate?.()
                        ? u.createdAt.toDate().toLocaleDateString()
                        : "—"}
                    </span>
                  </div>
                  <button
                    onClick={() => toggleAdmin(u)}
                    className={`mt-3 flex w-full items-center justify-center gap-1.5 rounded-md border px-3 py-2.5 text-sm font-semibold ${
                      u.admin
                        ? "border-red-200 bg-red-50 text-red-600 hover:bg-red-100"
                        : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                    }`}
                  >
                    {u.admin ? <ShieldOff size={14} /> : <Shield size={14} />}
                    {u.admin ? "Remove Admin" : "Make Admin"}
                  </button>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
