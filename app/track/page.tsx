"use client";

import { Suspense, useEffect, useState, useRef } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Search, Phone, Clock, CheckCircle, ChefHat, Bike,
  PackageCheck, XCircle, Loader2, ChevronLeft, Copy,
  CheckCheck, MapPin, Wallet, AlertCircle, UtensilsCrossed,
} from "lucide-react";
import { fetchOrderByIdAndContact, subscribeToOrder } from "@/lib/orders";
import { Order, OrderStatus } from "@/types";
import { RESTAURANT } from "@/constants/restaurant";

// ─── Full status pipeline for customer ────────────────────────────────────────

const STATUS_STEPS: { key: OrderStatus; label: string; icon: React.ElementType; color: string }[] = [
  { key: "pending",          label: "Pending",          icon: Clock,           color: "#facc15" },
  { key: "approved",         label: "Approved",         icon: CheckCircle,     color: "#60a5fa" },
  { key: "food_prepared",    label: "Food Ready",       icon: ChefHat,         color: "#a78bfa" },
  { key: "out_for_delivery", label: "Out for Delivery", icon: Bike,            color: "#c084fc" },
  { key: "delivered",        label: "Delivered",        icon: PackageCheck,    color: "#39ff14" },
];

// Map agent_assigned → show as "approved" step on customer-facing timeline
const STATUS_DISPLAY_MAP: Record<string, number> = {
  pending:          0,
  agent_assigned:   1,   // show as "approved" stage to customer
  approved:         1,
  food_prepared:    2,
  out_for_delivery: 3,
  delivered:        4,
};

const STATUS_CUSTOMER_LABELS: Record<string, string> = {
  pending:          "Order Received — Waiting for confirmation",
  agent_assigned:   "Approved — Delivery agent assigned",
  approved:         "Approved — Your order is being prepared",
  food_prepared:    "Food Ready — Agent picking up your order",
  out_for_delivery: "Out for Delivery — On the way to you!",
  delivered:        "Delivered — Enjoy your Swaad!",
  rejected:         "Order could not be accepted",
  cancelled:        "Order was cancelled",
};

function getStatusStyle(status: string) {
  const map: Record<string, { bg: string; color: string; border: string; label: string }> = {
    pending:          { bg:"rgba(234,179,8,0.1)",   color:"#facc15", border:"rgba(234,179,8,0.25)",   label:"Pending"          },
    agent_assigned:   { bg:"rgba(96,165,250,0.1)",  color:"#60a5fa", border:"rgba(96,165,250,0.25)",  label:"Approved"         },
    approved:         { bg:"rgba(96,165,250,0.1)",  color:"#60a5fa", border:"rgba(96,165,250,0.25)",  label:"Approved"         },
    food_prepared:    { bg:"rgba(167,139,250,0.1)", color:"#a78bfa", border:"rgba(167,139,250,0.25)", label:"Food Ready"       },
    out_for_delivery: { bg:"rgba(192,132,252,0.1)", color:"#c084fc", border:"rgba(192,132,252,0.25)", label:"Out for Delivery" },
    delivered:        { bg:"rgba(57,255,20,0.1)",   color:"#39ff14", border:"rgba(57,255,20,0.25)",   label:"Delivered"        },
    rejected:         { bg:"rgba(239,68,68,0.1)",   color:"#f87171", border:"rgba(239,68,68,0.25)",   label:"Rejected"         },
    cancelled:        { bg:"rgba(107,114,128,0.1)", color:"#9ca3af", border:"rgba(107,114,128,0.25)", label:"Cancelled"        },
  };
  return map[status] ?? map.pending;
}

// ─── Status Timeline ──────────────────────────────────────────────────────────

function StatusTimeline({ status }: { status: string }) {
  const isTerminal = status === "rejected" || status === "cancelled";
  const currentIdx = STATUS_DISPLAY_MAP[status] ?? 0;

  if (isTerminal) {
    const s = getStatusStyle(status);
    return (
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", padding: "1rem 1.25rem", background: s.bg, border: `1px solid ${s.border}`, borderRadius: "1rem" }}>
        <XCircle size={20} style={{ color: s.color, flexShrink: 0 }} />
        <div>
          <p style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1rem", color: s.color }}>Order {s.label}</p>
          <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: "2px" }}>
            {status === "rejected" ? "The restaurant could not accept this order." : "This order was cancelled."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 0, overflowX: "auto", paddingBottom: "4px" }}>
      {STATUS_STEPS.map((step, idx) => {
        const isDone    = idx < currentIdx;
        const isCurrent = idx === currentIdx;
        const Icon = step.icon;
        return (
          <div key={step.key} style={{ display: "flex", alignItems: "center", flex: idx < STATUS_STEPS.length - 1 ? 1 : "none" }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "6px" }}>
              <div style={{
                width: "44px", height: "44px", borderRadius: "50%",
                display: "flex", alignItems: "center", justifyContent: "center",
                background: isDone ? "#39ff14" : isCurrent ? step.color : "var(--bg-card-hover)",
                border: `2px solid ${isCurrent ? step.color : isDone ? "#39ff14" : "var(--border)"}`,
                boxShadow: isCurrent ? `0 0 14px ${step.color}55` : "none",
                transition: "all 0.4s", flexShrink: 0,
              }}>
                {isDone
                  ? <svg width="16" height="13" viewBox="0 0 16 13" fill="none"><path d="M1 6.5L5.5 11L15 1" stroke="#000" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  : <Icon size={18} style={{ color: isCurrent ? "#000" : "var(--text-muted)" }} />
                }
              </div>
              <span style={{
                fontSize: "0.62rem", fontFamily: "var(--font-display)", fontWeight: isCurrent ? 800 : 600,
                textTransform: "uppercase", letterSpacing: "0.04em", whiteSpace: "nowrap",
                color: isCurrent ? step.color : isDone ? "#39ff14" : "var(--text-muted)",
              }}>{step.label}</span>
            </div>
            {idx < STATUS_STEPS.length - 1 && (
              <div style={{ flex: 1, height: "2px", marginBottom: "22px", background: isDone ? "#39ff14" : "var(--border)", transition: "background 0.5s", minWidth: "16px" }} />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Order card ───────────────────────────────────────────────────────────────

function OrderCard({ order }: { order: Order }) {
  const [copied, setCopied] = useState(false);
  const s = getStatusStyle(order.status);
  const customerLabel = STATUS_CUSTOMER_LABELS[order.status] ?? "";

  const handleCopy = async () => {
    await navigator.clipboard.writeText(order.orderId).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const etaText = () => {
    if (order.status === "delivered") return "Delivered ✓";
    if (order.status === "rejected" || order.status === "cancelled") return "—";
    if (order.estimatedDeliveryTimeMinutes) return `~${order.estimatedDeliveryTimeMinutes} mins`;
    return "Awaiting confirmation";
  };

  return (
    <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "1.5rem", overflow: "hidden" }}>
      {/* Header */}
      <div style={{ padding: "1.25rem 1.5rem", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem" }}>
        <div>
          <p style={{ fontSize: "0.7rem", color: "var(--text-muted)", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: "4px" }}>Order Reference</p>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <span style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "clamp(1rem,3vw,1.3rem)", color: "#39ff14", letterSpacing: "0.06em" }}>#{order.orderId}</span>
            <button onClick={handleCopy} style={{ width: "26px", height: "26px", borderRadius: "6px", background: "var(--bg-card-hover)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: copied ? "#39ff14" : "var(--text-muted)", transition: "all 0.2s" }}>
              {copied ? <CheckCheck size={12} /> : <Copy size={12} />}
            </button>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.375rem", alignItems: "flex-end" }}>
          <span style={{ padding: "3px 10px", borderRadius: "9999px", fontSize: "0.72rem", fontFamily: "var(--font-display)", fontWeight: 800, textTransform: "uppercase", background: s.bg, color: s.color, border: `1px solid ${s.border}` }}>
            {s.label}
          </span>
          {order.status !== "delivered" && order.status !== "rejected" && order.status !== "cancelled" && order.estimatedDeliveryTimeMinutes && (
            <span style={{ display: "inline-flex", alignItems: "center", gap: "5px", fontSize: "0.75rem", color: "#facc15", fontWeight: 600 }}>
              <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#facc15", animation: "pulse 2s infinite" }} />
              Arriving in {order.estimatedDeliveryTimeMinutes} mins
            </span>
          )}
        </div>
      </div>

      {/* Status message */}
      {customerLabel && (
        <div style={{ padding: "0.75rem 1.5rem", background: `${s.color}0a`, borderBottom: "1px solid var(--border)" }}>
          <p style={{ fontSize: "0.82rem", color: s.color, fontWeight: 600 }}>ℹ️ {customerLabel}</p>
        </div>
      )}

      {/* Timeline */}
      <div style={{ padding: "1.5rem", borderBottom: "1px solid var(--border)", overflowX: "auto" }}>
        <StatusTimeline status={order.status} />
      </div>

      {/* Payment + Total */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", borderBottom: "1px solid var(--border)" }}>
        <div style={{ padding: "1rem 1.5rem", borderRight: "1px solid var(--border)", display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <div style={{ width: "32px", height: "32px", borderRadius: "8px", background: "rgba(57,255,20,0.1)", border: "1px solid rgba(57,255,20,0.2)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <Wallet size={15} style={{ color: "#39ff14" }} />
          </div>
          <div>
            <p style={{ fontSize: "0.62rem", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.1em" }}>Payment</p>
            <p style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--text-primary)", marginTop: "2px" }}>Cash on Delivery</p>
          </div>
        </div>
        <div style={{ padding: "1rem 1.5rem", display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <div style={{ width: "32px", height: "32px", borderRadius: "8px", background: "var(--bg-card-hover)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <span style={{ fontSize: "0.9rem" }}>₹</span>
          </div>
          <div>
            <p style={{ fontSize: "0.62rem", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.1em" }}>Total to Pay</p>
            <p style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "1.3rem", color: "var(--text-primary)", lineHeight: 1 }}>₹{order.totalAmount.toLocaleString("en-IN")}</p>
          </div>
        </div>
      </div>

      {/* Items */}
      <div style={{ padding: "1.25rem 1.5rem", borderBottom: "1px solid var(--border)" }}>
        <p style={{ fontSize: "0.68rem", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.12em", marginBottom: "0.875rem" }}>
          Items ({order.items.reduce((s,i) => s+i.quantity, 0)})
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
          {order.items.map((item, idx) => (
            <div key={idx} style={{ display: "flex", justifyContent: "space-between", fontSize: "0.875rem" }}>
              <span style={{ color: "var(--text-secondary)" }}>{item.name} × {item.quantity}</span>
              <span style={{ fontWeight: 600, color: "var(--text-primary)" }}>₹{(item.price * item.quantity).toLocaleString("en-IN")}</span>
            </div>
          ))}
        </div>
      </div>

      {/* OTP notice (once approved, remind customer to save their OTP) */}
      {["approved","food_prepared","out_for_delivery"].includes(order.status) && (
        <div style={{ padding: "0.875rem 1.5rem", background: "rgba(57,255,20,0.04)", borderBottom: "1px solid rgba(57,255,20,0.1)" }}>
          <p style={{ fontSize: "0.78rem", color: "#39ff14", fontWeight: 600 }}>🔐 Keep your delivery OTP ready — check your email to find it. Share it with the delivery agent when they arrive.</p>
        </div>
      )}

      {/* ETA + contact */}
      <div style={{ padding: "1rem 1.5rem", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.85rem", color: "var(--text-secondary)" }}>
          <Clock size={14} style={{ color: "#39ff14" }} />
          <span>ETA: <strong style={{ color: "var(--text-primary)" }}>{etaText()}</strong></span>
        </div>
        <a href={`tel:${RESTAURANT.phoneRaw}`}
          style={{ display: "inline-flex", alignItems: "center", gap: "5px", fontSize: "0.8rem", color: "#39ff14", fontWeight: 600, textDecoration: "none" }}>
          <Phone size={13} /> Need help?
        </a>
      </div>
    </div>
  );
}

// ─── Track form ───────────────────────────────────────────────────────────────

function TrackForm({ onFound }: { onFound: (order: Order) => void }) {
  const searchParams = useSearchParams();
  const [orderId,  setOrderId]  = useState(searchParams.get("id") || "");
  const [contact,  setContact]  = useState("");
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState("");

  const handleSearch = async () => {
    setError("");
    const trimId = orderId.trim().toUpperCase();
    const trimContact = contact.trim();
    if (!trimId) { setError("Please enter your Order ID"); return; }
    if (!trimContact) { setError("Please enter your phone number or email"); return; }
    setLoading(true);
    try {
      const order = await fetchOrderByIdAndContact(trimId, trimContact);
      if (!order) setError("Order not found. Please check your Order ID and contact details.");
      else onFound(order);
    } catch { setError("Something went wrong. Please try again."); }
    finally { setLoading(false); }
  };

  return (
    <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "1.5rem", padding: "1.5rem" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1.25rem" }}>
        <Search size={18} style={{ color: "#39ff14" }} />
        <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1.1rem", color: "var(--text-primary)" }}>Track Shipment</h2>
      </div>

      <div style={{ marginBottom: "1rem" }}>
        <label style={{ display: "block", fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.5rem" }}>14-Digit Order ID</label>
        <input type="text" value={orderId} onChange={(e) => { setOrderId(e.target.value.toUpperCase()); setError(""); }}
          placeholder="XXXX XXXX XXXX XXXX" className="input-field"
          style={{ letterSpacing: "0.08em", fontFamily: "monospace" }}
          onKeyDown={(e) => e.key === "Enter" && handleSearch()} />
      </div>

      <div style={{ marginBottom: "1.25rem" }}>
        <label style={{ display: "block", fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.5rem" }}>Phone Number or Email</label>
        <div style={{ position: "relative" }}>
          <Phone size={15} style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)", pointerEvents: "none" }} />
          <input type="text" value={contact} onChange={(e) => { setContact(e.target.value); setError(""); }}
            placeholder="+91 XXXXX XXXXX" className="input-field" style={{ paddingLeft: "2.5rem" }}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()} />
        </div>
      </div>

      {error && (
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.75rem", background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: "0.75rem", marginBottom: "1rem" }}>
          <AlertCircle size={14} style={{ color: "#f87171", flexShrink: 0 }} />
          <p style={{ fontSize: "0.82rem", color: "#f87171" }}>{error}</p>
        </div>
      )}

      <button onClick={handleSearch} disabled={loading}
        style={{ width: "100%", padding: "0.875rem", background: loading ? "rgba(57,255,20,0.5)" : "#39ff14", color: "#000", fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "1rem", letterSpacing: "0.1em", textTransform: "uppercase", borderRadius: "9999px", cursor: loading ? "not-allowed" : "pointer", border: "none", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem", boxShadow: loading ? "none" : "0 0 16px rgba(57,255,20,0.3)", transition: "all 0.2s" }}>
        {loading ? <><Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} /> Searching…</> : <><Search size={15} /> Track Order</>}
      </button>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

function TrackPageContent() {
  const [order, setOrder] = useState<Order | null>(null);
  const unsubRef = useRef<(() => void) | null>(null);

  const handleFound = (found: Order) => {
    setOrder(found);
    if (unsubRef.current) unsubRef.current();
    unsubRef.current = subscribeToOrder(found.orderId, (updated) => setOrder(updated));
  };

  const handleReset = () => {
    if (unsubRef.current) { unsubRef.current(); unsubRef.current = null; }
    setOrder(null);
  };

  useEffect(() => () => { if (unsubRef.current) unsubRef.current(); }, []);

  return (
    <div style={{ background: "var(--bg)", minHeight: "100vh", paddingBottom: "4rem" }}>
      {/* Header */}
      <div style={{ background: "var(--bg-surface)", borderBottom: "1px solid var(--border)", padding: "3rem 1rem 2.5rem", textAlign: "center", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: 0, left: "50%", transform: "translateX(-50%)", width: "500px", height: "200px", background: "radial-gradient(ellipse, rgba(57,255,20,0.05) 0%, transparent 70%)", pointerEvents: "none" }} />
        <div className="container-max" style={{ padding: "0 1rem", position: "relative" }}>
          <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "clamp(2.5rem,8vw,5rem)", textTransform: "uppercase", lineHeight: 1, color: "var(--text-primary)", marginBottom: "0.75rem" }}>
            Where&apos;s My{" "}
            <span style={{ color: "#39ff14", fontStyle: "italic", textShadow: "0 0 30px rgba(57,255,20,0.3)" }}>Swaad?</span>
          </h1>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.95rem" }}>Enter your details to track your sizzling hot meal in real-time.</p>
        </div>
      </div>

      {/* Body */}
      <div className="container-max track-grid" style={{ padding: "2.5rem 1rem", display: "grid", gridTemplateColumns: "380px 1fr", gap: "1.5rem", alignItems: "start" }}>
        <div>
          <TrackForm onFound={handleFound} />
          {/* Help */}
          <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "1.25rem", padding: "1rem 1.25rem", display: "flex", alignItems: "center", gap: "0.875rem", marginTop: "1rem" }}>
            <div style={{ width: "36px", height: "36px", borderRadius: "50%", background: "rgba(250,204,21,0.1)", border: "1px solid rgba(250,204,21,0.2)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontSize: "1rem" }}>🧑‍🍳</div>
            <div>
              <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "0.9rem", color: "var(--text-primary)" }}>Need help?</p>
              <a href={`tel:${RESTAURANT.phoneRaw}`} style={{ fontSize: "0.78rem", color: "#39ff14", textDecoration: "none" }}>{RESTAURANT.phone} · Available daily</a>
            </div>
          </div>
          {order && (
            <button onClick={handleReset} style={{ marginTop: "0.875rem", width: "100%", padding: "0.6rem", background: "transparent", border: "1px solid var(--border)", borderRadius: "9999px", fontSize: "0.82rem", color: "var(--text-secondary)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "5px", transition: "all 0.2s" }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "var(--border-strong)"; (e.currentTarget as HTMLElement).style.color = "var(--text-primary)"; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "var(--border)"; (e.currentTarget as HTMLElement).style.color = "var(--text-secondary)"; }}>
              <ChevronLeft size={13} /> Search Another Order
            </button>
          )}
        </div>

        <div>
          {order ? (
            <OrderCard order={order} />
          ) : (
            <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "1.5rem", padding: "3rem 2rem", textAlign: "center" }}>
              <div style={{ fontSize: "3.5rem", marginBottom: "1rem" }}>🛵</div>
              <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1.3rem", color: "var(--text-primary)", marginBottom: "0.5rem" }}>Track your order</h3>
              <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)", lineHeight: 1.6, maxWidth: "280px", margin: "0 auto 1.5rem" }}>
                Enter your Order ID and phone / email to see real-time updates.
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", maxWidth: "260px", margin: "0 auto" }}>
                {["Real-time status updates","Estimated delivery time","Delivery OTP reminder","Order item details"].map((point) => (
                  <div key={point} style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                    <span style={{ width: "18px", height: "18px", borderRadius: "50%", background: "rgba(57,255,20,0.12)", border: "1px solid rgba(57,255,20,0.25)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      <svg width="8" height="7" viewBox="0 0 8 7" fill="none"><path d="M1 3.5L3 5.5L7 1" stroke="#39ff14" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                    </span>
                    {point}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <style jsx>{`
        @keyframes spin  { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
        @media (max-width: 768px) { .track-grid { grid-template-columns: 1fr !important; } }
      `}</style>
    </div>
  );
}

export default function TrackPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: "100vh", background: "var(--bg)", display: "flex", alignItems: "center", justifyContent: "center" }}><Loader2 size={32} style={{ color: "#39ff14", animation: "spin 1s linear infinite" }} /></div>}>
      <TrackPageContent />
    </Suspense>
  );
}
