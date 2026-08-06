import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Order } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const toNumber = (v: unknown): number =>
  typeof v === "number" && Number.isFinite(v) ? v : 0;

const toDateMs = (v: unknown): number => {
  const t = v as { toDate?: () => Date } | Date | null | undefined;
  if (t instanceof Date) return t.getTime();
  if (t && typeof t.toDate === "function") return t.toDate().getTime();
  return 0;
};

const EMPTY_ADDRESS = {
  id: "",
  label: "",
  fullName: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  postalCode: "",
  country: "",
  phone: "",
  isDefault: false,
};

export function orderCreatedAtMs(order: { createdAt?: unknown }): number {
  return toDateMs(order?.createdAt);
}

export function normalizeOrder(data: Record<string, unknown>): Order {
  const subtotal = toNumber(data.subtotal);
  const shippingCost = toNumber(data.shippingCost);
  const discount = toNumber(data.discount);
  return {
    id: typeof data.id === "string" ? data.id : "",
    userId: typeof data.userId === "string" ? data.userId : "",
    userName: typeof data.userName === "string" ? data.userName : "",
    userEmail: typeof data.userEmail === "string" ? data.userEmail : "",
    items: Array.isArray(data.items) ? (data.items as Order["items"]) : [],
    status: (data.status as Order["status"]) ?? "pending",
    paymentStatus: (data.paymentStatus as Order["paymentStatus"]) ?? "pending",
    paymentMethod:
      typeof data.paymentMethod === "string" ? data.paymentMethod : "bank_transfer",
    depositPaid: Boolean(data.depositPaid),
    balancePaid: Boolean(data.balancePaid),
    subtotal,
    discount,
    depositAmount: toNumber(data.depositAmount),
    remainingBalance: toNumber(data.remainingBalance),
    shippingCost,
    shippingMethod: data.shippingMethod === "bureau" ? "bureau" : "domicil",
    shippingDays: toNumber(data.shippingDays),
    total: toNumber(data.total) || subtotal + shippingCost - discount,
    currency: (data.currency as Order["currency"]) ?? "DZD",
    shippingAddress:
      (data.shippingAddress as Order["shippingAddress"]) ?? EMPTY_ADDRESS,
    billingAddress:
      (data.billingAddress as Order["billingAddress"]) ?? EMPTY_ADDRESS,
    couponCode: typeof data.couponCode === "string" ? data.couponCode : null,
    trackingNumber:
      typeof data.trackingNumber === "string" ? data.trackingNumber : "",
    notes: typeof data.notes === "string" ? data.notes : "",
    createdAt: data.createdAt as Order["createdAt"],
    updatedAt: data.updatedAt as Order["updatedAt"],
  };
}
