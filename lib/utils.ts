import { collection, query, where, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";

// ─── Order ID Generation ──────────────────────────────────────────────────────

export async function generateUniqueOrderId(): Promise<string> {
  const maxAttempts = 5;

  for (let i = 0; i < maxAttempts; i++) {
    const id = generateOrderId();
    const exists = await checkOrderIdExists(id);
    if (!exists) return id;
  }

  throw new Error("Failed to generate unique order ID after multiple attempts");
}

function generateOrderId(): string {
  // Generate 16 random digits as SG-XXXX-XXXX-XXXX format
  const digits = Array.from({ length: 12 }, () =>
    Math.floor(Math.random() * 10)
  ).join("");

  return `SG-${digits.slice(0, 4)}-${digits.slice(4, 8)}-${digits.slice(8, 12)}`;
}

async function checkOrderIdExists(orderId: string): Promise<boolean> {
  const q = query(collection(db, "orders"), where("orderId", "==", orderId));
  const snapshot = await getDocs(q);
  return !snapshot.empty;
}

// ─── Currency Formatter ───────────────────────────────────────────────────────

export function formatCurrency(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

// ─── Date Formatter ───────────────────────────────────────────────────────────

export function formatDate(timestamp: { toDate: () => Date } | Date): string {
  const date = "toDate" in timestamp ? timestamp.toDate() : timestamp;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

export function formatTimeAgo(timestamp: { toDate: () => Date } | Date): string {
  const date = "toDate" in timestamp ? timestamp.toDate() : timestamp;
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins} min${diffMins > 1 ? "s" : ""} ago`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24)
    return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;

  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} day${diffDays > 1 ? "s" : ""} ago`;
}

// ─── Phone Validator ─────────────────────────────────────────────────────────

export function isValidIndianPhone(phone: string): boolean {
  const cleaned = phone.replace(/\D/g, "");
  return /^[6-9]\d{9}$/.test(cleaned) || /^91[6-9]\d{9}$/.test(cleaned);
}

export function normalizePhone(phone: string): string {
  const cleaned = phone.replace(/\D/g, "");
  if (cleaned.startsWith("91") && cleaned.length === 12) {
    return cleaned.slice(2);
  }
  return cleaned;
}

// ─── Order Status Helpers ────────────────────────────────────────────────────

export function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    pending: "text-yellow-400",
    approved: "text-blue-400",
    out_for_delivery: "text-purple-400",
    delivered: "text-green-400",
    rejected: "text-red-400",
    cancelled: "text-gray-400",
  };
  return colors[status] || "text-gray-400";
}

export function getStatusBg(status: string): string {
  const bgs: Record<string, string> = {
    pending: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
    approved: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    out_for_delivery: "bg-purple-500/10 text-purple-400 border-purple-500/20",
    delivered: "bg-green-500/10 text-green-400 border-green-500/20",
    rejected: "bg-red-500/10 text-red-400 border-red-500/20",
    cancelled: "bg-gray-500/10 text-gray-400 border-gray-500/20",
  };
  return bgs[status] || "bg-gray-500/10 text-gray-400 border-gray-500/20";
}

// ─── Rate Limiting (client-side basic) ────────────────────────────────────────

const RATE_LIMIT_KEY = "sgg_checkout_attempts";
const RATE_LIMIT_WINDOW = 10 * 60 * 1000; // 10 minutes
const RATE_LIMIT_MAX = 3;

export function checkRateLimit(phone: string): {
  allowed: boolean;
  waitMinutes?: number;
} {
  if (typeof window === "undefined") return { allowed: true };

  const stored = localStorage.getItem(RATE_LIMIT_KEY);
  const data: Record<string, { count: number; firstAttempt: number }> = stored
    ? JSON.parse(stored)
    : {};

  const now = Date.now();
  const entry = data[phone];

  if (!entry || now - entry.firstAttempt > RATE_LIMIT_WINDOW) {
    data[phone] = { count: 1, firstAttempt: now };
    localStorage.setItem(RATE_LIMIT_KEY, JSON.stringify(data));
    return { allowed: true };
  }

  if (entry.count >= RATE_LIMIT_MAX) {
    const waitMs = RATE_LIMIT_WINDOW - (now - entry.firstAttempt);
    const waitMinutes = Math.ceil(waitMs / 60000);
    return { allowed: false, waitMinutes };
  }

  entry.count++;
  localStorage.setItem(RATE_LIMIT_KEY, JSON.stringify(data));
  return { allowed: true };
}

export function recordOrderAttempt(phone: string): void {
  checkRateLimit(phone); // Incrementing is done in checkRateLimit
}
