import { Timestamp } from "firebase/firestore";

// ── Core Types ───────────────────────────────────────────────────────

export type AvailabilityType = "in_stock" | "made_to_order" | "pre_order";

export type Currency = "DZD" | "USD" | "EUR" | "GBP";

// ── Product ──────────────────────────────────────────────────────────

export interface ProductSpecification {
  label: string;
  value: string;
}

export interface ProductColor {
  name: string;
  hex: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  description: string;
  materials: string[];
  careInstructions: string;
  category: string;
  categoryId: string;
  subcategory: string;
  subcategoryId: string;
  images: string[];
  specifications: ProductSpecification[];
  colors: ProductColor[];
  price: number;
  depositPercentage: number;
  currency: Currency;
  availabilityType: AvailabilityType;
  stock: number;
  productionTimeDays: number;
  preOrderBatchDate: Timestamp | null;
  preOrderSlotsTotal: number;
  preOrderSlotsFilled: number;
  rating: number;
  reviewCount: number;
  salesCount: number;
  isFeatured: boolean;
  isNew: boolean;
  isBestSeller: boolean;
  isCustomPiece: boolean;
  tags: string[];
  sku: string;
  weight: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ── Category ─────────────────────────────────────────────────────────

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  parentId: string | null;
  order: number;
  isActive: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ── User ─────────────────────────────────────────────────────────────

export interface Address {
  id: string;
  label: string;
  fullName: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone: string;
  isDefault: boolean;
}

export interface User {
  id: string;
  email: string;
  displayName: string;
  photoURL: string;
  phone: string;
  admin: boolean;
  wishlist: string[];
  recentlyViewed: string[];
  addresses: Address[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ── Cart ─────────────────────────────────────────────────────────────

export interface CartItem {
  id: string;
  productId: string;
  productName: string;
  productSlug: string;
  productImage: string;
  price: number;
  quantity: number;
  selectedOptions: Record<string, string>;
  availabilityType: AvailabilityType;
  depositPercentage: number;
  savedForLater: boolean;
  addedAt: Timestamp;
}

export interface Coupon {
  id: string;
  code: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  minOrderAmount: number;
  maxUses: number;
  usedCount: number;
  expiresAt: Timestamp | null;
  isActive: boolean;
}

export interface Cart {
  id: string;
  userId: string;
  items: CartItem[];
  updatedAt: Timestamp;
}

// ── Order ────────────────────────────────────────────────────────────

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";

export type PaymentStatus =
  | "pending"
  | "paid"
  | "partially_paid"
  | "refunded"
  | "failed";

export interface OrderItem {
  productId: string;
  productName: string;
  productSlug: string;
  productImage: string;
  price: number;
  quantity: number;
  selectedOptions: Record<string, string>;
}

export interface Order {
  id: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  items: OrderItem[];
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod?: string;
  depositPaid?: boolean;
  balancePaid?: boolean;
  subtotal: number;
  discount: number;
  depositAmount: number;
  remainingBalance: number;
  shippingCost: number;
  shippingMethod: "domicil" | "bureau";
  shippingDays: number;
  total: number;
  currency: Currency;
  shippingAddress: Address;
  billingAddress: Address;
  couponCode: string | null;
  trackingNumber: string;
  notes: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ── Custom Order Request ─────────────────────────────────────────────

export type CustomOrderStatus =
  | "pending_review"
  | "quoted"
  | "awaiting_deposit"
  | "deposit_paid"
  | "in_production"
  | "ready"
  | "shipped"
  | "delivered"
  | "declined";

export interface CustomOrderRequest {
  id: string;
  requestNumber: string;
  userId: string;
  userName: string;
  userEmail: string;
  itemType: string;
  color: string;
  size: string;
  embroideryText: string;
  description: string;
  referenceImages: string[];
  contactMethod: "phone" | "email" | "whatsapp";
  contactPhone: string;
  status: CustomOrderStatus;
  quotedPrice: number | null;
  depositPercentage: number;
  depositPaid: boolean;
  adminNotes: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ── Notification ─────────────────────────────────────────────────────

export type NotificationType =
  | "order_update"
  | "custom_order_update"
  | "promotion"
  | "system";

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  link: string;
  read: boolean;
  createdAt: Timestamp;
}

// ── Newsletter ───────────────────────────────────────────────────────

export interface NewsletterSubscriber {
  id: string;
  email: string;
  name: string;
  subscribedAt: Timestamp;
  isActive: boolean;
}

// ── Delivery Price ───────────────────────────────────────────────────

export interface DeliveryPrice {
  id: string;
  country: string;
  countryCode: string;
  method: string;
  price: number;
  freeShippingMin: number;
  estimatedDays: { min: number; max: number };
  isActive: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ── Testimonial ──────────────────────────────────────────────────────

export interface WilayaDelivery {
  id: string;
  wilayaNumber: number;
  wilayaName: string;
  domicilPrice: number;
  domicilDays: number;
  bureauPrice: number;
  bureauDays: number;
  isActive: boolean;
}

// ── Sur Commande Order ─────────────────────────────────────────────

export type SurCommandeStatus =
  | "new"
  | "confirmed"
  | "deposit_paid"
  | "in_production"
  | "ready"
  | "shipped"
  | "delivered"
  | "cancelled";

export interface TimelineEvent {
  title: string;
  description: string;
  date: string;
}

export interface SurCommandeOrder {
  id: string;
  orderNumber: string;
  userId: string;
  userName: string;
  userEmail: string;
  userPhone: string;
  productId: string;
  productName: string;
  productSlug: string;
  productImage: string;
  productPrice: number;
  depositPercentage: number;
  depositAmount: number;
  remainingBalance: number;
  selectedOptions: Record<string, string>;
  specialInstructions: string;
  status: SurCommandeStatus;
  depositPaid: boolean;
  balancePaid: boolean;
  adminNotes: string;
  timeline: TimelineEvent[];
  createdAt: any;
  updatedAt: any;
}

export interface Testimonial {
  id: string;
  authorName: string;
  authorImage: string;
  rating: number;
  body: string;
  productSlug: string | null;
  isApproved: boolean;
  isFeatured: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
