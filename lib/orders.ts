import {
  collection, addDoc, doc, updateDoc, getDocs,
  query, where, serverTimestamp, onSnapshot, Unsubscribe,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Order, OrderStatus, CartItem, DeliveryAddress } from "@/types";

// ─── Order ID ─────────────────────────────────────────────────────────────────

function generateOrderId(): string {
  const digits = Array.from({ length: 12 }, () => Math.floor(Math.random() * 10)).join("");
  return `SG-${digits.slice(0, 4)}-${digits.slice(4, 8)}-${digits.slice(8, 12)}`;
}

async function isOrderIdTaken(orderId: string): Promise<boolean> {
  const snap = await getDocs(query(collection(db, "orders"), where("orderId", "==", orderId)));
  return !snap.empty;
}

export async function generateUniqueOrderId(): Promise<string> {
  for (let i = 0; i < 10; i++) {
    const id = generateOrderId();
    if (!(await isOrderIdTaken(id))) return id;
  }
  throw new Error("Could not generate unique order ID");
}

// ─── Place order ──────────────────────────────────────────────────────────────

export interface PlaceOrderInput {
  customerName: string; phone: string; email: string;
  deliveryAddress: DeliveryAddress;
  items: CartItem[];
  subtotal: number; deliveryFee: number; taxes: number; totalAmount: number;
  notes?: string;
}

export async function placeOrder(input: PlaceOrderInput): Promise<string> {
  const orderId = await generateUniqueOrderId();
  await addDoc(collection(db, "orders"), {
    orderId,
    customerName:    input.customerName.trim(),
    phone:           input.phone.replace(/\D/g, ""),
    email:           input.email.trim().toLowerCase(),
    deliveryAddress: {
      lat: input.deliveryAddress.lat, lng: input.deliveryAddress.lng,
      mapAddress: input.deliveryAddress.mapAddress, mapsLink: input.deliveryAddress.mapsLink,
      distanceM: input.deliveryAddress.distanceM, addressLine: input.deliveryAddress.addressLine,
    },
    items: input.items.map((i) => ({ id: i.id, name: i.name, price: i.price, quantity: i.quantity, imageUrl: i.imageUrl || "" })),
    subtotal: input.subtotal, deliveryFee: input.deliveryFee, taxes: input.taxes, totalAmount: input.totalAmount,
    paymentMethod: "COD", status: "pending",
    estimatedDeliveryTimeMinutes: null, kitchenReadyTimeMinutes: null,
    otpCode: null, otpVerified: false,
    assignedAgentId: null, assignedAgentName: null, assignedAgentPhone: null, agentStatus: null,
    notes: input.notes?.trim() || null,
    createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  });
  return orderId;
}

// ─── Approve order with agent ─────────────────────────────────────────────────

export async function approveOrderWithAgent(
  docId: string, orderId: string,
  agentId: string, agentName: string, agentPhone: string,
  customerETA: number, kitchenReadyMins: number, otpCode: string
): Promise<void> {
  await updateDoc(doc(db, "orders", docId), {
    status:                       "agent_assigned",   // agent must accept first
    estimatedDeliveryTimeMinutes: customerETA,
    kitchenReadyTimeMinutes:      kitchenReadyMins,
    assignedAgentId:              agentId,
    assignedAgentName:            agentName,
    assignedAgentPhone:           agentPhone,
    agentStatus:                  "pending",
    otpCode,
    otpVerified: false,
    updatedAt:   serverTimestamp(),
  });
}

// ─── Agent: accept → status becomes "approved" ────────────────────────────────
// This is the key fix: after agent accepts, status = "approved"
// which is the customer-visible "approved" state.

export async function agentAcceptOrder(docId: string): Promise<void> {
  await updateDoc(doc(db, "orders", docId), {
    agentStatus: "accepted",
    status:      "approved",      // ← was "agent_accepted", now "approved"
    updatedAt:   serverTimestamp(),
  });
}

// ─── Agent: reject → back to pending for reassignment ────────────────────────

export async function agentRejectOrder(docId: string, reason?: string): Promise<void> {
  await updateDoc(doc(db, "orders", docId), {
    agentStatus:        null,
    status:             "pending",
    assignedAgentId:    null,
    assignedAgentName:  null,
    assignedAgentPhone: null,
    otpCode:            null,
    ...(reason ? { agentRejectionReason: reason } : {}),
    updatedAt: serverTimestamp(),
  });
}

// ─── Agent: verify OTP + deliver ─────────────────────────────────────────────

export async function verifyOTPAndDeliver(
  docId: string, enteredOTP: string, storedOTP: string
): Promise<{ success: boolean; message: string }> {
  const cleaned = enteredOTP.replace(/\s/g, "").trim();
  if (cleaned !== storedOTP) {
    return { success: false, message: "Incorrect OTP. Ask the customer to check their email." };
  }
  await updateDoc(doc(db, "orders", docId), {
    status:      "delivered",
    otpVerified: true,
    updatedAt:   serverTimestamp(),
  });
  return { success: true, message: "OTP verified! Order marked as delivered." };
}

// ─── Real-time subscriptions ──────────────────────────────────────────────────

export function subscribeToOrder(orderId: string, onUpdate: (o: Order) => void): Unsubscribe {
  return onSnapshot(
    query(collection(db, "orders"), where("orderId", "==", orderId)),
    (snap) => { if (!snap.empty) onUpdate({ id: snap.docs[0].id, ...snap.docs[0].data() } as Order); }
  );
}

export function subscribeToAgentOrders(
  agentId: string,
  onUpdate: (orders: (Order & { docId: string })[]) => void
): Unsubscribe {
  return onSnapshot(
    query(collection(db, "orders"), where("assignedAgentId", "==", agentId)),
    (snap) => {
      const statusOrder = ["agent_assigned","approved","food_prepared","out_for_delivery","delivered","cancelled","rejected"];
      const orders = snap.docs
        .map((d) => ({ docId: d.id, ...d.data() })) as (Order & { docId: string })[];
      orders.sort((a, b) => (statusOrder.indexOf(a.status) ?? 9) - (statusOrder.indexOf(b.status) ?? 9));
      onUpdate(orders);
    }
  );
}

// ─── Track by ID + contact ────────────────────────────────────────────────────

export async function fetchOrderByIdAndContact(
  orderId: string, phoneOrEmail: string
): Promise<Order | null> {
  const cleaned = phoneOrEmail.trim().toLowerCase();
  const snap    = await getDocs(query(collection(db, "orders"), where("orderId", "==", orderId)));
  if (snap.empty) return null;
  const order = { id: snap.docs[0].id, ...snap.docs[0].data() } as Order & { id: string };
  const phoneMatch = order.phone === cleaned.replace(/\D/g,"") || order.phone.endsWith(cleaned.replace(/\D/g,"").slice(-10));
  const emailMatch = order.email === cleaned;
  if (!phoneMatch && !emailMatch) return null;
  return order;
}

// ─── Admin helpers ────────────────────────────────────────────────────────────

export async function updateOrderStatus(
  docId: string, status: OrderStatus, extra?: Record<string, unknown>
): Promise<void> {
  await updateDoc(doc(db, "orders", docId), { status, updatedAt: serverTimestamp(), ...(extra ?? {}) });
}

export async function fetchAllOrders(): Promise<(Order & { docId: string })[]> {
  const snap = await getDocs(collection(db, "orders"));
  return snap.docs.map((d) => ({ docId: d.id, ...d.data() })) as (Order & { docId: string })[];
}

// ─── Audit log ────────────────────────────────────────────────────────────────

export async function addAuditLog(entry: {
  action: string; actor: "owner" | "system" | "agent";
  orderId?: string; menuItemId?: string; agentId?: string; details: string;
}): Promise<void> {
  await addDoc(collection(db, "auditLogs"), {
    ...entry,
    orderId: entry.orderId || null, menuItemId: entry.menuItemId || null, agentId: entry.agentId || null,
    createdAt: serverTimestamp(),
  });
}
