import { Timestamp } from "firebase/firestore";

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  isVeg: boolean;
  isAvailable: boolean;
  imageUrl: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  imageUrl: string;
  isVeg: boolean;
}

export interface DeliveryAddress {
  lat: number;
  lng: number;
  mapAddress: string;
  mapsLink: string;
  distanceM: number;
  addressLine: string;
}

export interface DeliveryAgent {
  id: string;
  name: string;
  phone: string;
  secretKey: string;
  isActive: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ─── Order Status Pipeline ────────────────────────────────────────────────────
// pending          → customer placed, waiting for admin
// agent_assigned   → admin approved + assigned agent, agent hasn't accepted yet
// approved         → agent accepted (customer-visible "approved" state)
// food_prepared    → admin marks food is ready for pickup
// out_for_delivery → admin marks agent has picked up and is on the way
// delivered        → OTP verified by agent
// rejected         → admin rejected
// cancelled        → admin cancelled

export type OrderStatus =
  | "pending"
  | "agent_assigned"
  | "approved"
  | "food_prepared"
  | "out_for_delivery"
  | "delivered"
  | "rejected"
  | "cancelled";

export interface OrderItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  imageUrl: string;
}

export interface Order {
  orderId: string;
  customerName: string;
  phone: string;
  email: string;
  deliveryAddress: DeliveryAddress;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  taxes: number;
  totalAmount: number;
  paymentMethod: "COD";
  status: OrderStatus;
  estimatedDeliveryTimeMinutes: number | null;
  kitchenReadyTimeMinutes: number | null;
  otpCode: string | null;
  otpVerified: boolean;
  assignedAgentId: string | null;
  assignedAgentName: string | null;
  assignedAgentPhone: string | null;
  agentStatus: "pending" | "accepted" | "rejected" | null;
  notes: string | null;
  rejectionReason?: string;
  cancellationReason?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface AuditLog {
  id?: string;
  action: string;
  actor: "owner" | "system" | "agent";
  orderId: string | null;
  menuItemId: string | null;
  agentId: string | null;
  details: string;
  createdAt: Timestamp;
}
