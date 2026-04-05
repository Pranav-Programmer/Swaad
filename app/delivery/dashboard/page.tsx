"use client";

import { useEffect, useState } from "react";
import { MapPin, ExternalLink, Home, Phone, Loader2, CheckCircle, XCircle, KeyRound, Clock, Bike } from "lucide-react";
import { getAgentSession } from "@/lib/agentAuth";
import { subscribeToAgentOrders, agentAcceptOrder, agentRejectOrder, verifyOTPAndDeliver, addAuditLog } from "@/lib/orders";
import { sendOrderConfirmedWithOTPEmail } from "@/lib/emailjs";
import { Order } from "@/types";
import toast from "react-hot-toast";

// ─── Status config (uses CSS vars so light/dark works) ────────────────────────
const AGENT_STATUS: Record<string, { color: string; bg: string; label: string; desc: string }> = {
  agent_assigned:   { color: "#fbbf24", bg: "rgba(251,191,36,0.12)",   label: "New Order",          desc: "Action needed — accept or reject" },
  approved:         { color: "#60a5fa", bg: "rgba(96,165,250,0.12)",   label: "Approved",           desc: "Order confirmed, kitchen preparing" },
  food_prepared:    { color: "#a78bfa", bg: "rgba(167,139,250,0.12)",  label: "Food Ready",         desc: "Head to restaurant for pickup" },
  out_for_delivery: { color: "#c084fc", bg: "rgba(192,132,252,0.12)",  label: "Out for Delivery",   desc: "Head to customer location" },
  delivered:        { color: "#39ff14", bg: "rgba(57,255,20,0.12)",    label: "Delivered",          desc: "Order completed ✓" },
  cancelled:        { color: "#9ca3af", bg: "rgba(107,114,128,0.12)",  label: "Cancelled",          desc: "Order was cancelled" },
};

function AgentStatusBadge({ status }: { status: string }) {
  const s = AGENT_STATUS[status] ?? AGENT_STATUS.agent_assigned;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", padding: "3px 10px", borderRadius: "9999px", fontSize: "0.72rem", fontFamily: "var(--font-display)", fontWeight: 800, textTransform: "uppercase", background: s.bg, color: s.color, whiteSpace: "nowrap" }}>
      {s.label}
    </span>
  );
}

// ─── Status progress strip ────────────────────────────────────────────────────
function StatusStrip({ status }: { status: string }) {
  const steps = [
    { key: "agent_assigned",   icon: "📋", label: "Assigned"   },
    { key: "approved",         icon: "✅", label: "Accepted"   },
    { key: "food_prepared",    icon: "🍱", label: "Food Ready" },
    { key: "out_for_delivery", icon: "🛵", label: "En Route"   },
    { key: "delivered",        icon: "🎉", label: "Delivered"  },
  ];
  const order = ["agent_assigned","approved","food_prepared","out_for_delivery","delivered"];
  const currentIdx = order.indexOf(status);

  return (
    <div style={{ display: "flex", alignItems: "center", marginBottom: "1rem", overflowX: "auto", paddingBottom: "4px" }}>
      {steps.map((step, i) => {
        const idx       = order.indexOf(step.key);
        const isDone    = idx < currentIdx;
        const isCurrent = idx === currentIdx;
        return (
          <div key={step.key} style={{ display: "flex", alignItems: "center", flex: i < steps.length - 1 ? 1 : "none" }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "4px" }}>
              <div style={{ width: "32px", height: "32px", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.9rem", background: isDone ? "#39ff14" : isCurrent ? "#fbbf24" : "var(--bg-card-hover)", border: `2px solid ${isDone ? "#39ff14" : isCurrent ? "#fbbf24" : "var(--border)"}`, transition: "all 0.3s" }}>
                {isDone ? "✓" : step.icon}
              </div>
              <span style={{ fontSize: "0.58rem", color: isCurrent ? "#fbbf24" : isDone ? "#39ff14" : "var(--text-muted)", fontWeight: isCurrent ? 800 : 600, whiteSpace: "nowrap" }}>{step.label}</span>
            </div>
            {i < steps.length - 1 && (
              <div style={{ flex: 1, height: "2px", background: isDone ? "#39ff14" : "var(--border)", minWidth: "12px", marginBottom: "18px", transition: "background 0.3s" }} />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── OTP Entry — FIXED layout so confirm button stays inside the card ─────────
function OTPEntry({ order }: { order: Order & { docId: string } }) {
  const [otp,       setOtp]       = useState("");
  const [verifying, setVerifying] = useState(false);
  const [error,     setError]     = useState("");

  const handleVerify = async () => {
    const cleaned = otp.replace(/\s/g, "").trim();
    if (cleaned.length !== 6) { setError("Enter the full 6-digit OTP."); return; }
    setVerifying(true);
    setError("");
    try {
      const result = await verifyOTPAndDeliver(order.docId, cleaned, order.otpCode!);
      if (result.success) {
        await addAuditLog({ action: "ORDER_DELIVERED_OTP", actor: "agent", orderId: order.orderId, agentId: order.assignedAgentId!, details: "OTP verified, delivered" });
        toast.success("🎉 OTP verified! Order delivered.");
      } else {
        setError(result.message);
      }
    } catch { setError("Verification failed. Try again."); }
    finally { setVerifying(false); }
  };

  return (
    <div style={{ background: "rgba(57,255,20,0.05)", border: "1px solid rgba(57,255,20,0.2)", borderRadius: "0.875rem", padding: "1rem" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.5rem" }}>
        <KeyRound size={15} style={{ color: "#39ff14" }} />
        <p style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "0.9rem", color: "var(--text-primary)" }}>Enter Delivery OTP</p>
      </div>
      <p style={{ fontSize: "0.78rem", color: "var(--text-secondary)", marginBottom: "0.875rem", lineHeight: 1.5 }}>
        Ask the customer for their 6-digit OTP (sent to their email). Enter it below to complete delivery.
      </p>

      {/* OTP input — full width */}
      <input
        type="text"
        value={otp}
        onChange={(e) => { setOtp(e.target.value.replace(/[^0-9\s]/g, "").slice(0, 7)); setError(""); }}
        placeholder="4  2  8  1  9  3"
        maxLength={7}
        style={{
          width: "100%",
          background: "var(--bg-surface)",
          border: `1px solid ${error ? "#f87171" : "var(--border)"}`,
          borderRadius: "0.625rem",
          padding: "0.75rem 1rem",
          color: "var(--text-primary)",
          fontSize: "1.5rem",
          fontFamily: "monospace",
          letterSpacing: "0.35em",
          outline: "none",
          textAlign: "center",
          marginBottom: "0.75rem",
          boxSizing: "border-box",
        }}
        onFocus={(e) => (e.currentTarget.style.borderColor = "#39ff14")}
        onBlur={(e)  => (e.currentTarget.style.borderColor = error ? "#f87171" : "var(--border)")}
        onKeyDown={(e) => e.key === "Enter" && handleVerify()}
      />

      {/* Error */}
      {error && (
        <p style={{ fontSize: "0.78rem", color: "#f87171", marginBottom: "0.75rem" }}>{error}</p>
      )}

      {/* Confirm button — full width, inside the card */}
      <button
        onClick={handleVerify}
        disabled={verifying}
        style={{
          width: "100%",
          padding: "0.875rem",
          background: verifying ? "rgba(57,255,20,0.4)" : "#39ff14",
          color: "#000",
          fontFamily: "var(--font-display)",
          fontWeight: 900,
          fontSize: "1rem",
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          borderRadius: "9999px",
          cursor: verifying ? "not-allowed" : "pointer",
          border: "none",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "0.5rem",
          boxShadow: verifying ? "none" : "0 0 16px rgba(57,255,20,0.3)",
          transition: "all 0.2s",
        }}
      >
        {verifying
          ? <><Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} /> Verifying…</>
          : <><CheckCircle size={16} /> Confirm Delivery</>
        }
      </button>
    </div>
  );
}

// ─── Order card ───────────────────────────────────────────────────────────────
function AgentOrderCard({ order }: { order: Order & { docId: string } }) {
  const [accepting, setAccepting] = useState(false);
  const [rejecting, setRejecting] = useState(false);

  const handleAccept = async () => {
    setAccepting(true);
    try {
      await agentAcceptOrder(order.docId);
      await addAuditLog({ action: "AGENT_ACCEPTED_ORDER", actor: "agent", orderId: order.orderId, agentId: order.assignedAgentId!, details: "Agent accepted" });
      sendOrderConfirmedWithOTPEmail(order, order.otpCode!, order.assignedAgentName!, order.estimatedDeliveryTimeMinutes!).catch(() => {});
      toast.success("Order accepted! Customer email with OTP sent.");
    } catch { toast.error("Failed to accept."); }
    finally { setAccepting(false); }
  };

  const handleReject = async () => {
    setRejecting(true);
    try {
      await agentRejectOrder(order.docId, "Agent unavailable");
      await addAuditLog({ action: "AGENT_REJECTED_ORDER", actor: "agent", orderId: order.orderId, agentId: order.assignedAgentId!, details: "Agent rejected" });
      toast("Returned to admin for reassignment", { icon: "↩️" });
    } catch { toast.error("Failed to reject."); }
    finally { setRejecting(false); }
  };

  const addr     = order.deliveryAddress;
  const isNew    = order.status === "agent_assigned";
  const isActive = ["approved","food_prepared","out_for_delivery"].includes(order.status);
  const isDone   = ["delivered","cancelled"].includes(order.status);
  const statusCfg = AGENT_STATUS[order.status] ?? AGENT_STATUS.agent_assigned;

  return (
    <div style={{ background: "var(--bg-card)", border: `1px solid ${isNew ? "rgba(251,191,36,0.3)" : isDone ? "var(--border)" : `${statusCfg.color}33`}`, borderRadius: "1.25rem", padding: "1.25rem", boxShadow: isNew ? "0 0 16px rgba(251,191,36,0.1)" : "none" }}>

      {/* Header */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: "0.875rem", flexWrap: "wrap", gap: "0.5rem" }}>
        <div>
          <p style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "1rem", color: isNew ? "#fbbf24" : "var(--text-primary)" }}>Order #{order.orderId}</p>
          <p style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginTop: "2px" }}>
            {order.createdAt?.toDate ? new Date(order.createdAt.toDate()).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) : ""}
          </p>
        </div>
        <AgentStatusBadge status={order.status} />
      </div>

      {/* Status progress */}
      {!isDone && <StatusStrip status={order.status} />}

      {/* Status description */}
      <div style={{ padding: "0.5rem 0.75rem", background: `${statusCfg.color}0d`, border: `1px solid ${statusCfg.color}22`, borderRadius: "0.625rem", marginBottom: "0.875rem" }}>
        <p style={{ fontSize: "0.78rem", color: statusCfg.color, fontWeight: 600 }}>{statusCfg.desc}</p>
      </div>

      {/* NEW pulsing alert */}
      {isNew && (
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.625rem 0.875rem", background: "rgba(251,191,36,0.08)", border: "1px solid rgba(251,191,36,0.2)", borderRadius: "0.75rem", marginBottom: "0.875rem" }}>
          <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#fbbf24", animation: "pulse 2s infinite", flexShrink: 0 }} />
          <p style={{ fontSize: "0.78rem", color: "#fbbf24", fontWeight: 600 }}>Accept or reject this order</p>
        </div>
      )}

      {/* Timing */}
      {(isNew || isActive) && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem", marginBottom: "0.875rem" }}>
          <div style={{ background: "var(--bg-surface)", border: "1px solid var(--border)", borderRadius: "0.75rem", padding: "0.75rem" }}>
            <p style={{ fontSize: "0.62rem", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "4px" }}>Kitchen Ready</p>
            <p style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "1.3rem", color: "#fbbf24", lineHeight: 1 }}>
              {order.kitchenReadyTimeMinutes ?? "—"}<span style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}> mins</span>
            </p>
          </div>
          <div style={{ background: "var(--bg-surface)", border: "1px solid var(--border)", borderRadius: "0.75rem", padding: "0.75rem" }}>
            <p style={{ fontSize: "0.62rem", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "4px" }}>Customer ETA</p>
            <p style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "1.3rem", color: "var(--text-secondary)", lineHeight: 1 }}>
              {order.estimatedDeliveryTimeMinutes ?? "—"}<span style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}> mins</span>
            </p>
          </div>
        </div>
      )}

      {/* Customer */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.875rem" }}>
        <div>
          <p style={{ fontWeight: 600, fontSize: "0.9rem", color: "var(--text-primary)" }}>{order.customerName}</p>
          <p style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>{order.phone}</p>
        </div>
        <a href={`tel:${order.phone}`} style={{ width: "32px", height: "32px", borderRadius: "50%", background: "var(--bg-card-hover)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center", color: "#39ff14", textDecoration: "none" }}>
          <Phone size={13} />
        </a>
      </div>

      {/* Delivery address */}
      {addr && (
        <div style={{ background: "rgba(57,255,20,0.04)", border: "1px solid rgba(57,255,20,0.15)", borderRadius: "0.75rem", padding: "0.75rem", marginBottom: "0.875rem" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.4rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.375rem" }}>
              <MapPin size={12} style={{ color: "#39ff14" }} />
              <span style={{ fontSize: "0.62rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "#39ff14" }}>Deliver To</span>
            </div>
            <span style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>📏 {addr.distanceM}m</span>
          </div>
          {addr.addressLine && <p style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--text-primary)", marginBottom: "2px" }}>{addr.addressLine}</p>}
          {addr.mapAddress   && <p style={{ fontSize: "0.78rem", color: "var(--text-secondary)", lineHeight: 1.4, marginBottom: "0.5rem" }}>{addr.mapAddress}</p>}
          {addr.mapsLink && (
            <a href={addr.mapsLink} target="_blank" rel="noopener noreferrer"
              style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", fontSize: "0.75rem", fontWeight: 700, color: "#39ff14", textDecoration: "none", padding: "0.3rem 0.625rem", background: "rgba(57,255,20,0.1)", border: "1px solid rgba(57,255,20,0.2)", borderRadius: "9999px" }}>
              <ExternalLink size={10} /> Open in Maps
            </a>
          )}
        </div>
      )}

      {/* Items */}
      <div style={{ background: "var(--bg-surface)", border: "1px solid var(--border)", borderRadius: "0.75rem", padding: "0.75rem", marginBottom: isNew || isActive ? "0.875rem" : 0 }}>
        <p style={{ fontSize: "0.62rem", fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.4rem" }}>Items</p>
        {order.items.map((item, i) => (
          <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: "0.82rem", marginBottom: i < order.items.length - 1 ? "0.3rem" : 0 }}>
            <span style={{ color: "var(--text-secondary)" }}>{item.quantity}x {item.name}</span>
            <span style={{ color: "var(--text-primary)", fontWeight: 600 }}>₹{(item.price * item.quantity).toLocaleString("en-IN")}</span>
          </div>
        ))}
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: "0.5rem", paddingTop: "0.5rem", borderTop: "1px solid var(--border)" }}>
          <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "#fbbf24" }}>Collect (COD)</span>
          <span style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "1rem", color: "var(--text-primary)" }}>₹{order.totalAmount.toLocaleString("en-IN")}</span>
        </div>
      </div>

      {/* Accept / Reject (new orders) */}
      {isNew && (
        <div style={{ display: "flex", gap: "0.75rem" }}>
          <button onClick={handleAccept} disabled={accepting || rejecting}
            style={{ flex: 1, padding: "0.75rem", background: accepting ? "rgba(251,191,36,0.4)" : "#fbbf24", color: "#000", fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "0.9rem", textTransform: "uppercase", borderRadius: "9999px", cursor: accepting || rejecting ? "not-allowed" : "pointer", border: "none", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.375rem", transition: "all 0.2s" }}>
            {accepting ? <Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} /> : <CheckCircle size={14} />}
            Accept
          </button>
          <button onClick={handleReject} disabled={accepting || rejecting}
            style={{ flex: 1, padding: "0.75rem", background: "transparent", color: "#f87171", fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "0.9rem", textTransform: "uppercase", borderRadius: "9999px", cursor: accepting || rejecting ? "not-allowed" : "pointer", border: "1px solid rgba(239,68,68,0.3)", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.375rem", transition: "all 0.2s" }}
            onMouseEnter={(e) => { if (!accepting && !rejecting) (e.currentTarget as HTMLElement).style.background = "rgba(239,68,68,0.08)"; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = "transparent"; }}>
            {rejecting ? <Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} /> : <XCircle size={14} />}
            Reject
          </button>
        </div>
      )}

      {/* OTP entry — only on out_for_delivery, button is INSIDE card */}
      {order.status === "out_for_delivery" && <OTPEntry order={order} />}

      {/* Done */}
      {isDone && (
        <div style={{ textAlign: "center", padding: "0.75rem", background: "var(--bg-surface)", border: "1px solid var(--border)", borderRadius: "0.75rem", fontSize: "0.82rem", color: "var(--text-muted)" }}>
          {order.status === "delivered" ? "✅ Delivered successfully" : "❌ Order closed"}
        </div>
      )}
    </div>
  );
}

// ─── Dashboard page ───────────────────────────────────────────────────────────
export default function AgentDashboardPage() {
  const session = getAgentSession();
  const [orders,  setOrders]  = useState<(Order & { docId: string })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!session) return;
    const unsub = subscribeToAgentOrders(session.agentId, (data) => { setOrders(data); setLoading(false); });
    return unsub;
  }, [session?.agentId]);

  const newOrders    = orders.filter((o) => o.status === "agent_assigned");
  const activeOrders = orders.filter((o) => ["approved","food_prepared","out_for_delivery"].includes(o.status));
  const doneOrders   = orders.filter((o) => ["delivered","cancelled"].includes(o.status));

  return (
    <div style={{ padding: "1.5rem", minHeight: "100vh" }}>
      <div style={{ marginBottom: "1.5rem" }}>
        <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "clamp(1.75rem,5vw,2rem)", color: "var(--text-primary)", lineHeight: 1 }}>My Orders</h1>
        <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginTop: "4px" }}>Welcome, {session?.agentName}.</p>
      </div>

      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.875rem", marginBottom: "1.5rem" }}>
        {[
          { label: "New",       value: newOrders.length,                                      color: "#fbbf24" },
          { label: "Active",    value: activeOrders.length,                                   color: "#60a5fa" },
          { label: "Delivered", value: doneOrders.filter((o) => o.status === "delivered").length, color: "#39ff14" },
        ].map((s) => (
          <div key={s.label} style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "1rem", padding: "0.875rem" }}>
            <p style={{ fontSize: "0.65rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.375rem" }}>{s.label}</p>
            <p style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "1.75rem", color: s.color, lineHeight: 1 }}>{s.value}</p>
          </div>
        ))}
      </div>

      {loading ? (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "4rem", color: "var(--text-muted)" }}>
          <Loader2 size={24} style={{ animation: "spin 1s linear infinite", marginRight: "0.5rem" }} /> Loading…
        </div>
      ) : orders.length === 0 ? (
        <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "1.25rem", padding: "3rem", textAlign: "center" }}>
          <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>🛵</div>
          <p style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1.2rem", color: "var(--text-primary)", marginBottom: "0.5rem" }}>No orders yet</p>
          <p style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>The admin will assign orders to you shortly.</p>
        </div>
      ) : (
        <>
          {newOrders.length > 0 && (
            <div style={{ marginBottom: "2rem" }}>
              <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1.1rem", color: "#fbbf24", marginBottom: "1rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#fbbf24", animation: "pulse 2s infinite" }} />
                New — Action Required ({newOrders.length})
              </h2>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1rem" }}>
                {newOrders.map((o) => <AgentOrderCard key={o.docId} order={o} />)}
              </div>
            </div>
          )}
          {activeOrders.length > 0 && (
            <div style={{ marginBottom: "2rem" }}>
              <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1.1rem", color: "#60a5fa", marginBottom: "1rem" }}>Active ({activeOrders.length})</h2>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1rem" }}>
                {activeOrders.map((o) => <AgentOrderCard key={o.docId} order={o} />)}
              </div>
            </div>
          )}
          {doneOrders.length > 0 && (
            <div>
              <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1.1rem", color: "var(--text-muted)", marginBottom: "1rem" }}>Completed ({doneOrders.length})</h2>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1rem" }}>
                {doneOrders.map((o) => <AgentOrderCard key={o.docId} order={o} />)}
              </div>
            </div>
          )}
        </>
      )}

      <style jsx>{`
        @keyframes spin  { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
      `}</style>
    </div>
  );
}
