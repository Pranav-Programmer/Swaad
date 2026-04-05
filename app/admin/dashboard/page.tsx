"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Package, Clock, TrendingUp, Phone, Loader2,
  ChevronRight, UtensilsCrossed, Eye, AlertCircle,
  CheckCircle, XCircle, MapPin, ExternalLink, Home,
  Bike, X,
} from "lucide-react";
import {
  collection, onSnapshot, query, orderBy,
  doc, updateDoc, serverTimestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Order, OrderStatus, DeliveryAgent } from "@/types";
import { fetchAllAgents } from "@/lib/agentAuth";
import { approveOrderWithAgent, addAuditLog } from "@/lib/orders";
import { generateOTP } from "@/lib/otp";
import {
  useKitchenStatus, useKitchenScheduler, setKitchenStatus, type KitchenStatus,
} from "@/hooks/useKitchenStatus";
import toast from "react-hot-toast";

// ─── Status config ────────────────────────────────────────────────────────────
const STATUS_CONFIG: Record<string, { color: string; bg: string; label: string; icon: string }> = {
  pending:          { color: "#facc15", bg: "rgba(234,179,8,0.12)",   label: "Pending",          icon: "⏳" },
  agent_assigned:   { color: "#fb923c", bg: "rgba(251,146,60,0.12)",  label: "Agent Assigned",   icon: "📋" },
  approved:         { color: "#60a5fa", bg: "rgba(96,165,250,0.12)",  label: "Approved",         icon: "✅" },
  food_prepared:    { color: "#a78bfa", bg: "rgba(167,139,250,0.12)", label: "Food Prepared",    icon: "🍱" },
  out_for_delivery: { color: "#c084fc", bg: "rgba(192,132,252,0.12)", label: "Out for Delivery", icon: "🛵" },
  delivered:        { color: "#39ff14", bg: "rgba(57,255,20,0.12)",   label: "Delivered",        icon: "🎉" },
  rejected:         { color: "#f87171", bg: "rgba(239,68,68,0.12)",   label: "Rejected",         icon: "❌" },
  cancelled:        { color: "#9ca3af", bg: "rgba(107,114,128,0.12)", label: "Cancelled",        icon: "🚫" },
};

function StatusBadge({ status }: { status: string }) {
  const s = STATUS_CONFIG[status] ?? STATUS_CONFIG.pending;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: "5px", padding: "3px 10px", borderRadius: "9999px", fontSize: "0.72rem", fontFamily: "var(--font-display)", fontWeight: 800, letterSpacing: "0.06em", textTransform: "uppercase", background: s.bg, color: s.color, whiteSpace: "nowrap" }}>
      {s.icon} {s.label}
    </span>
  );
}

// ─── Stat card — uses CSS vars for light/dark ─────────────────────────────────
function StatCard({ label, value, sub, icon: Icon, iconColor, iconBg, accent }: {
  label: string; value: string | number; sub?: string;
  icon: React.ElementType; iconColor: string; iconBg: string; accent?: string;
}) {
  return (
    <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "1.25rem", padding: "1.25rem" }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: "0.875rem" }}>
        <p style={{ fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)" }}>{label}</p>
        <div style={{ width: "34px", height: "34px", borderRadius: "10px", background: iconBg, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Icon size={16} style={{ color: iconColor }} />
        </div>
      </div>
      <p style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "2.25rem", color: accent || "var(--text-primary)", lineHeight: 1, marginBottom: sub ? "0.375rem" : 0 }}>{value}</p>
      {sub && <p style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{sub}</p>}
    </div>
  );
}

// ─── Approve Modal ────────────────────────────────────────────────────────────
function ApproveModal({ order, agents, onClose, onApproved }: {
  order: Order & { docId: string }; agents: DeliveryAgent[];
  onClose: () => void; onApproved: () => void;
}) {
  const [selectedAgentId, setSelectedAgentId] = useState("");
  const [customerETA,     setCustomerETA]     = useState(45);
  const [kitchenMins,     setKitchenMins]     = useState(20);
  const [saving,          setSaving]          = useState(false);
  const [error,           setError]           = useState("");
  const selectedAgent = agents.find((a) => a.id === selectedAgentId);
  const activeAgents  = agents.filter((a) => a.isActive);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);

  const handleConfirm = async () => {
    if (!selectedAgentId) { setError("Please select a delivery agent."); return; }
    setSaving(true);
    try {
      const otp = generateOTP();
      await approveOrderWithAgent(order.docId, order.orderId, selectedAgentId, selectedAgent!.name, selectedAgent!.phone, customerETA, kitchenMins, otp);
      await addAuditLog({ action: "ORDER_APPROVED_AGENT_ASSIGNED", actor: "owner", orderId: order.orderId, agentId: selectedAgentId, details: `Assigned to ${selectedAgent!.name}` });
      toast.success(`Order assigned to ${selectedAgent!.name} ✓`);
      onApproved(); onClose();
    } catch { setError("Failed to approve. Check Firestore."); }
    finally { setSaving(false); }
  };

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 2000, display: "flex", alignItems: "flex-start", justifyContent: "center", padding: "2rem 1rem", background: "rgba(0,0,0,0.82)", backdropFilter: "blur(6px)", overflowY: "auto" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={{ width: "100%", maxWidth: "540px", background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "1.5rem", overflow: "hidden" }} onClick={(e) => e.stopPropagation()}>
        <div style={{ padding: "1.25rem 1.5rem", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, background: "var(--bg-card)", zIndex: 10 }}>
          <div>
            <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1.2rem", color: "var(--text-primary)" }}>Approve &amp; Assign</h3>
            <p style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "2px" }}>Order #{order.orderId}</p>
          </div>
          <button onClick={onClose} style={{ width: "30px", height: "30px", borderRadius: "50%", background: "var(--bg-card-hover)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "var(--text-secondary)" }}><X size={14} /></button>
        </div>
        <div style={{ padding: "1.5rem", overflowY: "auto" }}>
          <div style={{ marginBottom: "1.25rem" }}>
            <label style={{ display: "block", fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.5rem" }}>
              Assign Delivery Agent <span style={{ color: "#f87171" }}>*</span>
            </label>
            {activeAgents.length === 0 ? (
              <div style={{ padding: "0.875rem", background: "rgba(239,68,68,0.07)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: "0.75rem", fontSize: "0.82rem", color: "#f87171" }}>
                No active agents. <Link href="/admin/agents" style={{ color: "#fbbf24", textDecoration: "none", fontWeight: 700 }}>Create agents →</Link>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", maxHeight: "220px", overflowY: "auto" }}>
                {activeAgents.map((agent) => (
                  <button key={agent.id} onClick={() => { setSelectedAgentId(agent.id); setError(""); }}
                    style={{ display: "flex", alignItems: "center", gap: "0.75rem", padding: "0.75rem 1rem", background: selectedAgentId === agent.id ? "rgba(251,191,36,0.1)" : "var(--bg-surface)", border: `1px solid ${selectedAgentId === agent.id ? "#fbbf24" : "var(--border)"}`, borderRadius: "0.75rem", cursor: "pointer", textAlign: "left", width: "100%", transition: "all 0.15s" }}>
                    <div style={{ width: "32px", height: "32px", borderRadius: "50%", background: selectedAgentId === agent.id ? "rgba(251,191,36,0.2)" : "var(--bg-card-hover)", border: `1px solid ${selectedAgentId === agent.id ? "rgba(251,191,36,0.4)" : "var(--border)"}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      <Bike size={14} style={{ color: selectedAgentId === agent.id ? "#fbbf24" : "var(--text-muted)" }} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontWeight: 600, fontSize: "0.875rem", color: "var(--text-primary)" }}>{agent.name}</p>
                      <p style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{agent.phone}</p>
                    </div>
                    {selectedAgentId === agent.id && <CheckCircle size={16} style={{ color: "#fbbf24", flexShrink: 0 }} />}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "1.25rem" }}>
            <div>
              <label style={{ display: "block", fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.5rem" }}>Kitchen Ready (mins)</label>
              <input type="number" value={kitchenMins} min={5} max={120} onChange={(e) => setKitchenMins(Number(e.target.value))}
                className="input-field" style={{ color: "#fbbf24", fontSize: "1.1rem", fontFamily: "var(--font-display)", fontWeight: 800, textAlign: "center" }}
                onFocus={(e) => (e.currentTarget.style.borderColor = "#fbbf24")}
                onBlur={(e)  => (e.currentTarget.style.borderColor = "var(--border)")} />
              <p style={{ fontSize: "0.7rem", color: "var(--text-muted)", marginTop: "4px" }}>👨‍🍳 Shown to agent</p>
            </div>
            <div>
              <label style={{ display: "block", fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.5rem" }}>Customer ETA (mins)</label>
              <input type="number" value={customerETA} min={10} max={180} onChange={(e) => setCustomerETA(Number(e.target.value))}
                className="input-field" style={{ color: "#39ff14", fontSize: "1.1rem", fontFamily: "var(--font-display)", fontWeight: 800, textAlign: "center" }}
                onFocus={(e) => (e.currentTarget.style.borderColor = "#39ff14")}
                onBlur={(e)  => (e.currentTarget.style.borderColor = "var(--border)")} />
              <p style={{ fontSize: "0.7rem", color: "var(--text-muted)", marginTop: "4px" }}>📱 Shown to customer</p>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "flex-start", gap: "0.5rem", padding: "0.75rem", background: "rgba(57,255,20,0.05)", border: "1px solid rgba(57,255,20,0.15)", borderRadius: "0.75rem", marginBottom: "1.25rem" }}>
            <AlertCircle size={13} style={{ color: "#39ff14", flexShrink: 0, marginTop: "1px" }} />
            <p style={{ fontSize: "0.75rem", color: "var(--text-secondary)", lineHeight: 1.5 }}>
              OTP is generated now but <strong style={{ color: "var(--text-primary)" }}>sent to the customer only after the agent accepts</strong>.
            </p>
          </div>
          {error && <div style={{ padding: "0.625rem 0.875rem", background: "rgba(239,68,68,0.07)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: "0.75rem", marginBottom: "1rem", fontSize: "0.82rem", color: "#f87171" }}>{error}</div>}
        </div>
        <div style={{ padding: "1rem 1.5rem", borderTop: "1px solid var(--border)", display: "flex", gap: "0.75rem", justifyContent: "flex-end", background: "var(--bg-card)" }}>
          <button onClick={onClose} style={{ padding: "0.6rem 1.25rem", borderRadius: "9999px", background: "transparent", border: "1px solid var(--border)", color: "var(--text-secondary)", fontSize: "0.875rem", fontFamily: "var(--font-display)", fontWeight: 700, cursor: "pointer" }}>Cancel</button>
          <button onClick={handleConfirm} disabled={saving || activeAgents.length === 0}
            style={{ padding: "0.6rem 1.5rem", borderRadius: "9999px", background: saving || !selectedAgentId ? "rgba(57,255,20,0.3)" : "#39ff14", color: "#000", fontSize: "0.875rem", fontFamily: "var(--font-display)", fontWeight: 900, textTransform: "uppercase", cursor: saving || !selectedAgentId ? "not-allowed" : "pointer", border: "none", display: "inline-flex", alignItems: "center", gap: "0.375rem", transition: "all 0.2s" }}>
            {saving ? <><Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} /> Approving…</> : <><CheckCircle size={14} /> Approve &amp; Assign</>}
          </button>
        </div>
      </div>
      <style>{`@keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }`}</style>
    </div>
  );
}

// ─── Pending Order Card — CSS vars ────────────────────────────────────────────
function PendingOrderCard({ order, agents, onAction }: { order: Order & { docId: string }; agents: DeliveryAgent[]; onAction: () => void }) {
  const [showModal, setShowModal] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const addr     = (order as any).deliveryAddress;
  const isUrgent = order.createdAt?.toDate && Date.now() - order.createdAt.toDate().getTime() > 10 * 60 * 1000;
  const timeAgo  = (ts: any) => { if (!ts?.toDate) return "Just now"; const m = Math.floor((Date.now()-ts.toDate().getTime())/60000); return m<1?"Just now":`${m}m ago`; };

  const handleReject = async () => {
    setRejecting(true);
    try {
      await updateDoc(doc(db, "orders", order.docId), { status: "rejected", updatedAt: serverTimestamp() });
      await addAuditLog({ action: "ORDER_REJECTED", actor: "owner", orderId: order.orderId, details: "Rejected" });
      toast(`Order rejected`, { icon: "❌" }); onAction();
    } catch { toast.error("Failed to reject"); }
    finally { setRejecting(false); }
  };

  return (
    <>
      <div style={{ background: "var(--bg-card)", border: `1px solid ${isUrgent ? "rgba(239,68,68,0.35)" : "var(--border)"}`, borderRadius: "1.25rem", padding: "1.25rem" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.875rem", flexWrap: "wrap", gap: "0.5rem" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
              <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "0.95rem", color: "var(--text-primary)" }}>#{order.orderId}</span>
              <span style={{ fontSize: "0.65rem", fontWeight: 700, padding: "2px 8px", borderRadius: "9999px", background: "rgba(57,255,20,0.12)", color: "#39ff14", border: "1px solid rgba(57,255,20,0.2)" }}>COD</span>
              {isUrgent && <span style={{ fontSize: "0.65rem", fontWeight: 700, padding: "2px 8px", borderRadius: "9999px", background: "rgba(239,68,68,0.12)", color: "#f87171", border: "1px solid rgba(239,68,68,0.2)" }}>URGENT</span>}
            </div>
            <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "2px" }}>{timeAgo(order.createdAt)}</p>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.875rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <div style={{ width: "36px", height: "36px", borderRadius: "50%", background: "rgba(57,255,20,0.1)", border: "1px solid rgba(57,255,20,0.2)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontSize: "1rem" }}>👤</div>
            <div>
              <p style={{ fontWeight: 600, fontSize: "0.9rem", color: "var(--text-primary)" }}>{order.customerName}</p>
              <p style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>{order.phone}</p>
            </div>
          </div>
          <a href={`tel:${order.phone}`} style={{ width: "32px", height: "32px", borderRadius: "50%", background: "var(--bg-card-hover)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center", color: "#39ff14", textDecoration: "none" }}>
            <Phone size={13} />
          </a>
        </div>
        {addr && (
          <div style={{ background: "rgba(57,255,20,0.05)", border: "1px solid rgba(57,255,20,0.15)", borderRadius: "0.875rem", padding: "0.875rem", marginBottom: "0.875rem" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.4rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.375rem" }}>
                <MapPin size={13} style={{ color: "#39ff14" }} />
                <span style={{ fontSize: "0.65rem", fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "#39ff14" }}>Delivery Address</span>
              </div>
              {addr.distanceM && <span style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>📏 {addr.distanceM}m</span>}
            </div>
            {addr.addressLine && <div style={{ display: "flex", alignItems: "flex-start", gap: "0.375rem", marginBottom: "0.3rem" }}><Home size={11} style={{ color: "var(--text-muted)", flexShrink: 0, marginTop: "2px" }}/><p style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--text-primary)" }}>{addr.addressLine}</p></div>}
            {addr.mapAddress  && <p style={{ fontSize: "0.78rem", color: "var(--text-secondary)", lineHeight: 1.4, marginBottom: "0.5rem" }}>{addr.mapAddress}</p>}
            {addr.mapsLink && <a href={addr.mapsLink} target="_blank" rel="noopener noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: "0.375rem", fontSize: "0.75rem", fontWeight: 700, color: "#39ff14", textDecoration: "none", padding: "0.3rem 0.625rem", background: "rgba(57,255,20,0.1)", border: "1px solid rgba(57,255,20,0.2)", borderRadius: "9999px" }}><ExternalLink size={10}/> Open in Maps</a>}
          </div>
        )}
        <div style={{ borderTop: "1px solid var(--border)", borderBottom: "1px solid var(--border)", padding: "0.75rem 0", marginBottom: "1rem" }}>
          {order.items.map((item, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem", marginBottom: i < order.items.length - 1 ? "0.375rem" : 0 }}>
              <span style={{ color: "var(--text-secondary)" }}>{item.quantity}x {item.name}</span>
              <span style={{ color: "var(--text-primary)", fontWeight: 600 }}>₹{(item.price * item.quantity).toLocaleString("en-IN")}</span>
            </div>
          ))}
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: "0.625rem", paddingTop: "0.5rem", borderTop: "1px solid var(--border)" }}>
            <span style={{ fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", color: "#39ff14" }}>Total Bill</span>
            <span style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "1.1rem", color: "var(--text-primary)" }}>₹{order.totalAmount.toLocaleString("en-IN")}</span>
          </div>
        </div>
        <div style={{ display: "flex", gap: "0.75rem" }}>
          <button onClick={() => setShowModal(true)}
            style={{ flex: 2, padding: "0.7rem", background: "#39ff14", color: "#000", fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "0.9rem", letterSpacing: "0.08em", textTransform: "uppercase", borderRadius: "9999px", cursor: "pointer", border: "none", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.375rem", transition: "all 0.2s" }}>
            <CheckCircle size={15} /> Approve &amp; Assign
          </button>
          <button onClick={handleReject} disabled={rejecting}
            style={{ flex: 1, padding: "0.7rem", background: "transparent", border: "1px solid rgba(239,68,68,0.3)", borderRadius: "9999px", color: "#f87171", fontSize: "0.8rem", fontFamily: "var(--font-display)", fontWeight: 700, textTransform: "uppercase", cursor: rejecting ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.375rem", transition: "all 0.2s" }}
            onMouseEnter={(e) => { if (!rejecting) (e.currentTarget as HTMLElement).style.background = "rgba(239,68,68,0.08)"; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = "transparent"; }}>
            {rejecting ? <Loader2 size={13} style={{ animation: "spin 1s linear infinite" }} /> : <XCircle size={13} />} Reject
          </button>
        </div>
      </div>
      {showModal && <ApproveModal order={order} agents={agents} onClose={() => setShowModal(false)} onApproved={onAction} />}
    </>
  );
}

// ─── Active Order Card — NO "mark delivered" for admin ───────────────────────
// Admin can only advance: approved → food_prepared → out_for_delivery
// "delivered" is ONLY set by agent via OTP verification

function ActiveOrderCard({ order }: { order: Order & { docId: string } }) {
  const [loading, setLoading] = useState(false);
  const s    = STATUS_CONFIG[order.status];
  const addr = (order as any).deliveryAddress;

  const advance = async (newStatus: OrderStatus, label: string) => {
    setLoading(true);
    try {
      await updateDoc(doc(db, "orders", order.docId), { status: newStatus, updatedAt: serverTimestamp() });
      await addAuditLog({ action: `ORDER_${newStatus.toUpperCase()}`, actor: "owner", orderId: order.orderId, details: `Advanced to ${newStatus}` });
      toast.success(label);
    } catch { toast.error("Update failed."); }
    finally { setLoading(false); }
  };

  return (
    <div style={{ background: "var(--bg-card)", border: `1px solid ${s?.color ?? "var(--border)"}33`, borderRadius: "1.25rem", padding: "1.25rem" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.875rem", flexWrap: "wrap", gap: "0.5rem" }}>
        <div>
          <p style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "0.95rem", color: "var(--text-primary)" }}>#{order.orderId}</p>
          <p style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginTop: "2px" }}>{order.customerName} · {order.phone}</p>
        </div>
        <StatusBadge status={order.status} />
      </div>
      {order.assignedAgentName && (
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.5rem 0.75rem", background: "rgba(251,191,36,0.07)", border: "1px solid rgba(251,191,36,0.15)", borderRadius: "0.625rem", marginBottom: "0.875rem" }}>
          <Bike size={13} style={{ color: "#fbbf24", flexShrink: 0 }} />
          <p style={{ fontSize: "0.78rem", color: "#fbbf24" }}>Agent: <strong>{order.assignedAgentName}</strong> · {order.assignedAgentPhone}</p>
        </div>
      )}
      {addr && (
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.875rem" }}>
          <MapPin size={12} style={{ color: "var(--text-muted)", flexShrink: 0 }} />
          <p style={{ fontSize: "0.78rem", color: "var(--text-muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1 }}>{addr.addressLine || addr.mapAddress}</p>
          {addr.mapsLink && <a href={addr.mapsLink} target="_blank" rel="noopener noreferrer" style={{ color: "#39ff14", textDecoration: "none", flexShrink: 0 }}><ExternalLink size={12} /></a>}
        </div>
      )}
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem", marginBottom: "0.875rem" }}>
        <span style={{ color: "var(--text-muted)" }}>{order.items.length} item(s)</span>
        <span style={{ fontFamily: "var(--font-display)", fontWeight: 900, color: "var(--text-primary)" }}>₹{order.totalAmount.toLocaleString("en-IN")}</span>
      </div>
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
        {order.status === "approved" && (
          <button onClick={() => advance("food_prepared", "🍱 Food marked as prepared")} disabled={loading}
            style={{ flex: 1, minWidth: "120px", padding: "0.6rem", background: "rgba(167,139,250,0.15)", color: "#a78bfa", fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "0.78rem", textTransform: "uppercase", borderRadius: "9999px", cursor: loading ? "not-allowed" : "pointer", border: "1px solid rgba(167,139,250,0.3)", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.375rem" }}>
            {loading ? <Loader2 size={12} style={{ animation: "spin 1s linear infinite" }} /> : "🍱"} Food Prepared
          </button>
        )}
        {order.status === "food_prepared" && (
          <button onClick={() => advance("out_for_delivery", "🛵 Out for delivery")} disabled={loading}
            style={{ flex: 1, minWidth: "140px", padding: "0.6rem", background: "rgba(192,132,252,0.15)", color: "#c084fc", fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "0.78rem", textTransform: "uppercase", borderRadius: "9999px", cursor: loading ? "not-allowed" : "pointer", border: "1px solid rgba(192,132,252,0.3)", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.375rem" }}>
            {loading ? <Loader2 size={12} style={{ animation: "spin 1s linear infinite" }} /> : "🛵"} Out for Delivery
          </button>
        )}
        {order.status === "out_for_delivery" && (
          /* ── Admin CANNOT mark delivered — only agent can via OTP ── */
          <div style={{ flex: 1, padding: "0.6rem", background: "rgba(57,255,20,0.07)", border: "1px solid rgba(57,255,20,0.15)", borderRadius: "9999px", textAlign: "center", fontSize: "0.78rem", color: "#39ff14", fontFamily: "var(--font-display)", fontWeight: 700 }}>
            ⏳ Awaiting OTP from delivery agent
          </div>
        )}
        {["agent_assigned"].includes(order.status) && (
          <div style={{ flex: 1, padding: "0.6rem", background: "rgba(251,146,60,0.07)", border: "1px solid rgba(251,146,60,0.15)", borderRadius: "9999px", textAlign: "center", fontSize: "0.78rem", color: "#fb923c", fontFamily: "var(--font-display)", fontWeight: 700 }}>
            ⏳ Waiting for agent to accept
          </div>
        )}
        <button onClick={async () => {
          if (!confirm("Cancel this order?")) return;
          await updateDoc(doc(db, "orders", order.docId), { status: "cancelled", updatedAt: serverTimestamp() });
          toast("Order cancelled", { icon: "🚫" });
        }}
          style={{ padding: "0.6rem 0.875rem", background: "transparent", border: "1px solid rgba(239,68,68,0.2)", borderRadius: "9999px", color: "#f87171", fontSize: "0.75rem", fontFamily: "var(--font-display)", fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: "4px", transition: "all 0.15s" }}
          onMouseEnter={(e) => (e.currentTarget as HTMLElement).style.background = "rgba(239,68,68,0.08)"}
          onMouseLeave={(e) => (e.currentTarget as HTMLElement).style.background = "transparent"}>
          <XCircle size={12} /> Cancel
        </button>
      </div>
    </div>
  );
}

// ─── Kitchen Status Card — CSS vars ──────────────────────────────────────────
function KitchenStatusCard() {
  const { status, loading } = useKitchenStatus();
  const [saving, setSaving] = useState(false);
  const OPTS: { key: KitchenStatus; label: string; emoji: string; color: string; bg: string; desc: string }[] = [
    { key: "open",   label: "OPEN",   emoji: "🟢", color: "#39ff14", bg: "rgba(57,255,20,0.15)",  desc: "Accepting orders"      },
    { key: "busy",   label: "BUSY",   emoji: "🟡", color: "#facc15", bg: "rgba(250,204,21,0.15)", desc: "Orders take longer"    },
    { key: "closed", label: "CLOSED", emoji: "🔴", color: "#f87171", bg: "rgba(239,68,68,0.15)",  desc: "Not accepting orders"  },
  ];
  const handleChange = async (s: KitchenStatus) => {
    if (s === status) return;
    setSaving(true);
    try { await setKitchenStatus(s, "owner"); toast.success(`Kitchen ${s.toUpperCase()}`); }
    catch { toast.error("Failed."); }
    finally { setSaving(false); }
  };
  const current = OPTS.find((o) => o.key === status) ?? OPTS[0];
  return (
    <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "1.25rem", padding: "1.25rem" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "0.625rem", marginBottom: "1rem" }}>
        <UtensilsCrossed size={18} style={{ color: "#39ff14" }} />
        <div>
          <p style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1rem", color: "var(--text-primary)" }}>Kitchen Status</p>
          <p style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>Auto: opens 10:30 AM · closes 10:00 PM</p>
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", padding: "0.75rem 1rem", background: current.bg, border: `1px solid ${current.color}`, borderRadius: "0.875rem", marginBottom: "1rem" }}>
        <span style={{ fontSize: "1.25rem" }}>{current.emoji}</span>
        <div>
          <p style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "1.1rem", color: current.color, lineHeight: 1 }}>{current.label}</p>
          <p style={{ fontSize: "0.72rem", color: "var(--text-secondary)", marginTop: "2px" }}>{current.desc}</p>
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.5rem" }}>
        {OPTS.map((opt) => {
          const isActive = status === opt.key, isDisabled = saving || loading;
          return (
            <button key={opt.key} onClick={() => handleChange(opt.key)} disabled={isDisabled || isActive}
              style={{ padding: "0.6rem 0.25rem", borderRadius: "0.75rem", fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "0.72rem", textTransform: "uppercase", cursor: isDisabled || isActive ? "not-allowed" : "pointer", border: isActive ? `1.5px solid ${opt.color}` : `1px solid var(--border)`, background: isActive ? opt.bg : "var(--bg-surface)", color: isActive ? opt.color : "var(--text-muted)", transition: "all 0.2s", display: "flex", flexDirection: "column", alignItems: "center", gap: "3px" }}
              onMouseEnter={(e) => { if (!isActive && !isDisabled) { (e.currentTarget as HTMLElement).style.borderColor = opt.color; (e.currentTarget as HTMLElement).style.color = opt.color; }}}
              onMouseLeave={(e) => { if (!isActive) { (e.currentTarget as HTMLElement).style.borderColor = "var(--border)"; (e.currentTarget as HTMLElement).style.color = "var(--text-muted)"; }}}>
              <span style={{ fontSize: "1rem" }}>{opt.emoji}</span>{opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─── Dashboard page ───────────────────────────────────────────────────────────
export default function AdminDashboardPage() {
  const [orders,  setOrders]  = useState<(Order & { docId: string })[]>([]);
  const [agents,  setAgents]  = useState<DeliveryAgent[]>([]);
  const [loading, setLoading] = useState(true);
  useKitchenScheduler();

  useEffect(() => {
    const unsub = onSnapshot(query(collection(db, "orders"), orderBy("createdAt", "desc")), (snap) => {
      setOrders(snap.docs.map((d) => ({ docId: d.id, ...d.data() })) as (Order & { docId: string })[]);
      setLoading(false);
    }, () => setLoading(false));
    return unsub;
  }, []);

  useEffect(() => { fetchAllAgents().then(setAgents).catch(() => {}); }, []);

  const total     = orders.length;
  const pending   = orders.filter((o) => o.status === "pending").length;
  const inFlight  = orders.filter((o) => ["agent_assigned","approved","food_prepared","out_for_delivery"].includes(o.status)).length;
  const delivered = orders.filter((o) => o.status === "delivered").length;
  const cancelled = orders.filter((o) => ["cancelled","rejected"].includes(o.status)).length;
  const revenue   = orders.filter((o) => o.status === "delivered").reduce((s,o) => s+o.totalAmount, 0);
  const todayOrders = orders.filter((o) => { if(!o.createdAt?.toDate)return false; const d=o.createdAt.toDate(),now=new Date(); return d.getDate()===now.getDate()&&d.getMonth()===now.getMonth()&&d.getFullYear()===now.getFullYear(); }).length;
  const pendingOrders = orders.filter((o) => o.status==="pending").sort((a,b)=>(a.createdAt?.toDate?.()?.getTime()??0)-(b.createdAt?.toDate?.()?.getTime()??0));
  const activeOrders  = orders.filter((o) => ["agent_assigned","approved","food_prepared","out_for_delivery"].includes(o.status));

  return (
    <div style={{ padding: "1.5rem", minHeight: "100vh" }}>
      {/* Header */}
      <div style={{ marginBottom: "1.5rem" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem" }}>
          <div>
            <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "clamp(1.75rem,5vw,2.25rem)", color: "var(--text-primary)", lineHeight: 1 }}>Kitchen Control</h1>
            <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginTop: "4px" }}>Real-time operations &amp; order flow</p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.5rem 0.875rem", background: "rgba(57,255,20,0.08)", border: "1px solid rgba(57,255,20,0.2)", borderRadius: "9999px" }}>
            <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: "#39ff14", animation: "pulse 2s infinite" }} />
            <span style={{ fontSize: "0.7rem", fontWeight: 700, color: "#39ff14", letterSpacing: "0.1em", textTransform: "uppercase" }}>Live</span>
          </div>
        </div>
      </div>

      {/* Stats — 2 cols on mobile, 4 on desktop */}
      <div className="stats-grid" style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "0.875rem", marginBottom: "1.5rem" }}>
        <StatCard label="Total Orders"   value={total}       sub={`+${Math.max(0,total-delivered)} active`} icon={Package}    iconColor="#a3a3a3" iconBg="rgba(163,163,163,0.1)" />
        <StatCard label="Today's Orders" value={todayOrders} sub="Real-time count"                           icon={TrendingUp} iconColor="#facc15" iconBg="rgba(250,204,21,0.1)"  />
        <StatCard label="Pending"        value={String(pending).padStart(2,"0")} sub={pending>0?"Needs attention":"All clear"} icon={Clock} iconColor="#facc15" iconBg="rgba(250,204,21,0.1)" accent={pending>0?"#facc15":undefined} />
        <StatCard label="Revenue (COD)"  value={`₹${revenue.toLocaleString("en-IN")}`} sub="Delivered only" icon={TrendingUp} iconColor="#39ff14" iconBg="rgba(57,255,20,0.1)"   accent="#39ff14" />
      </div>

      {/* ── RESPONSIVE TWO-COL LAYOUT ──
           On large screens: left (orders) + right sidebar (summary, kitchen, agents)
           On small/medium screens: single column, sidebar items stack below orders */}
      <div className="dashboard-main-grid" style={{ display: "grid", gridTemplateColumns: "1fr", gap: "1.25rem" }}>

        {/* Orders column */}
        <div style={{ minWidth: 0 }}>
          {/* Pending */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1.2rem", color: "var(--text-primary)" }}>Pending Approval</h2>
              {pending > 0 && <span style={{ fontSize: "0.7rem", fontWeight: 800, padding: "2px 8px", borderRadius: "9999px", background: "rgba(57,255,20,0.15)", color: "#39ff14", border: "1px solid rgba(57,255,20,0.25)" }}>{pending} NEW</span>}
            </div>
            <Link href="/admin/orders" style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "0.8rem", color: "var(--text-muted)", textDecoration: "none" }}
              onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.color = "#39ff14")}
              onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.color = "var(--text-muted)")}>
              View All <ChevronRight size={14} />
            </Link>
          </div>

          {loading ? (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "3rem", color: "var(--text-muted)" }}>
              <Loader2 size={24} style={{ animation: "spin 1s linear infinite", marginRight: "0.5rem" }} /> Loading…
            </div>
          ) : pendingOrders.length === 0 ? (
            <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "1.25rem", padding: "2.5rem", textAlign: "center", marginBottom: "1.5rem" }}>
              <p style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>✅</p>
              <p style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1rem", color: "var(--text-primary)" }}>No pending orders</p>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "1rem", marginBottom: "1.5rem" }}>
              {pendingOrders.map((order) => <PendingOrderCard key={order.docId} order={order} agents={agents} onAction={() => {}} />)}
            </div>
          )}

          {/* Active orders */}
          {activeOrders.length > 0 && (
            <>
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1rem" }}>
                <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1.2rem", color: "var(--text-primary)" }}>Active Orders</h2>
                <span style={{ fontSize: "0.7rem", fontWeight: 800, padding: "2px 8px", borderRadius: "9999px", background: "rgba(96,165,250,0.15)", color: "#60a5fa", border: "1px solid rgba(96,165,250,0.25)" }}>{activeOrders.length}</span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "1rem" }}>
                {activeOrders.map((order) => <ActiveOrderCard key={order.docId} order={order} />)}
              </div>
            </>
          )}
        </div>

        {/* Sidebar widgets — stack on mobile, side column on desktop */}
        <div className="dashboard-sidebar" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>

          {/* Order summary */}
          <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "1.25rem", padding: "1.25rem" }}>
            <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "0.95rem", color: "var(--text-primary)", marginBottom: "1rem" }}>Order Summary</h3>
            {[
              { label: "Delivered",   count: delivered, color: "#39ff14" },
              { label: "In Progress", count: inFlight,  color: "#60a5fa" },
              { label: "Pending",     count: pending,   color: "#facc15" },
              { label: "Closed",      count: cancelled, color: "#f87171" },
            ].map((s) => (
              <div key={s.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0.5rem 0", borderBottom: "1px solid var(--border)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: s.color, flexShrink: 0 }} />
                  <span style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>{s.label}</span>
                </div>
                <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1rem", color: "var(--text-primary)" }}>{s.count}</span>
              </div>
            ))}
          </div>

          <KitchenStatusCard />

          {/* Delivery agents quick link */}
          <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "1.25rem", padding: "1.25rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.625rem", marginBottom: "0.75rem" }}>
              <Bike size={16} style={{ color: "#fbbf24" }} />
              <div>
                <p style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "0.95rem", color: "var(--text-primary)" }}>Delivery Agents</p>
                <p style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>{agents.filter((a) => a.isActive).length} active · {agents.length} total</p>
              </div>
            </div>
            <Link href="/admin/agents" style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", padding: "0.6rem 1.25rem", background: "var(--bg-surface)", border: "1px solid var(--border)", borderRadius: "9999px", color: "var(--text-secondary)", fontSize: "0.82rem", fontFamily: "var(--font-display)", fontWeight: 700, textDecoration: "none", textTransform: "uppercase", transition: "all 0.2s" }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "#fbbf24"; (e.currentTarget as HTMLElement).style.color = "#fbbf24"; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "var(--border)"; (e.currentTarget as HTMLElement).style.color = "var(--text-secondary)"; }}>
              <Bike size={13} /> Manage Agents
            </Link>
          </div>

          <Link href="/admin/orders" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem", padding: "0.875rem", background: "transparent", border: "1px solid var(--border)", borderRadius: "1rem", color: "var(--text-secondary)", textDecoration: "none", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "0.875rem", textTransform: "uppercase", transition: "all 0.2s" }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "var(--border-strong)"; (e.currentTarget as HTMLElement).style.color = "var(--text-primary)"; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "var(--border)"; (e.currentTarget as HTMLElement).style.color = "var(--text-secondary)"; }}>
            <Eye size={15} /> View All Orders
          </Link>
        </div>
      </div>

      {/* ── Responsive CSS ── */}
      <style jsx>{`
        /* Mobile: single column */
        .dashboard-main-grid {
          grid-template-columns: 1fr !important;
        }
        .stats-grid {
          grid-template-columns: repeat(2, 1fr) !important;
        }
        /* Desktop ≥ 1024px: two column */
        @media (min-width: 1024px) {
          .dashboard-main-grid {
            grid-template-columns: 1fr 300px !important;
          }
          .dashboard-sidebar {
            position: sticky;
            top: 1rem;
          }
          .stats-grid {
            grid-template-columns: repeat(4, 1fr) !important;
          }
        }
        @keyframes spin  { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
      `}</style>
    </div>
  );
}
