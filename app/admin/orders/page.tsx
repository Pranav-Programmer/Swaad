"use client";

import { useEffect, useState } from "react";
import { collection, onSnapshot, query, orderBy, doc, updateDoc, serverTimestamp } from "firebase/firestore";
import { Search, Phone, Mail, ChevronDown, ChevronUp, CheckCircle, XCircle, Bike, PackageCheck, Clock, Loader2, X, MapPin, ExternalLink, Home } from "lucide-react";
import { db } from "@/lib/firebase";
import { Order, OrderStatus } from "@/types";
import { addAuditLog } from "@/lib/orders";
import toast from "react-hot-toast";

// ─── Status config ─────────────────────────────────────────────────────────
const STATUS_MAP: Record<string, { bg: string; color: string; label: string }> = {
  pending:          { bg: "rgba(234,179,8,0.12)",   color: "#facc15", label: "Pending"          },
  agent_assigned:   { bg: "rgba(251,146,60,0.12)",  color: "#fb923c", label: "Agent Assigned"   },
  approved:         { bg: "rgba(96,165,250,0.12)",  color: "#60a5fa", label: "Approved"         },
  food_prepared:    { bg: "rgba(167,139,250,0.12)", color: "#a78bfa", label: "Food Prepared"    },
  out_for_delivery: { bg: "rgba(192,132,252,0.12)", color: "#c084fc", label: "Out for Delivery" },
  delivered:        { bg: "rgba(57,255,20,0.12)",   color: "#39ff14", label: "Delivered"        },
  rejected:         { bg: "rgba(239,68,68,0.12)",   color: "#f87171", label: "Rejected"         },
  cancelled:        { bg: "rgba(107,114,128,0.12)", color: "#9ca3af", label: "Cancelled"        },
};

function StatusBadge({ status }: { status: string }) {
  const s = STATUS_MAP[status] ?? STATUS_MAP.pending;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", padding: "3px 10px", borderRadius: "9999px", fontSize: "0.72rem", fontFamily: "var(--font-display)", fontWeight: 800, textTransform: "uppercase", background: s.bg, color: s.color, whiteSpace: "nowrap" }}>
      {s.label}
    </span>
  );
}

function ActionBtn({ label, icon: Icon, color, bg, border, onClick, loading, disabled }: {
  label: string; icon: React.ElementType; color: string; bg: string; border: string;
  onClick: () => void; loading?: boolean; disabled?: boolean;
}) {
  return (
    <button onClick={onClick} disabled={disabled || loading}
      style={{ display: "inline-flex", alignItems: "center", gap: "5px", padding: "0.45rem 0.875rem", borderRadius: "9999px", fontSize: "0.75rem", fontFamily: "var(--font-display)", fontWeight: 800, textTransform: "uppercase", background: bg, color, border: `1px solid ${border}`, cursor: disabled || loading ? "not-allowed" : "pointer", opacity: disabled ? 0.5 : 1, transition: "all 0.15s", whiteSpace: "nowrap" }}>
      {loading ? <Loader2 size={12} style={{ animation: "spin 1s linear infinite" }} /> : <Icon size={12} />}
      {label}
    </button>
  );
}

// ─── Expanded row ─────────────────────────────────────────────────────────────
function OrderRow({ order }: { order: Order & { docId: string } }) {
  const [expanded, setExpanded] = useState(false);
  const [acting,   setActing]   = useState<string | null>(null);
  const [estTime,  setEstTime]  = useState(order.estimatedDeliveryTimeMinutes ?? 30);

  const timeAgo = (ts: any) => {
    if (!ts?.toDate) return "—";
    const mins = Math.floor((Date.now() - ts.toDate().getTime()) / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    return hrs < 24 ? `${hrs}h ago` : `${Math.floor(hrs/24)}d ago`;
  };

  const update = async (status: OrderStatus, extra?: Record<string, unknown>) => {
    setActing(status);
    try {
      await updateDoc(doc(db, "orders", order.docId), { status, updatedAt: serverTimestamp(), ...(extra ?? {}) });
      await addAuditLog({ action: `ORDER_${status.toUpperCase()}`, actor: "owner", orderId: order.orderId, details: `Status → ${status}` });
      toast.success(`Order ${status.replace(/_/g, " ")}`);
    } catch { toast.error("Action failed."); }
    finally { setActing(null); }
  };

  const addr = (order as any).deliveryAddress;
  const { status } = order;

  return (
    <>
      {/* Summary row */}
      <tr
        style={{ borderBottom: "1px solid var(--border)", cursor: "pointer", transition: "background 0.15s" }}
        onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.background = "var(--bg-card-hover)")}
        onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.background = "transparent")}
        onClick={() => setExpanded((v) => !v)}
      >
        <td style={{ padding: "1rem 0.75rem", whiteSpace: "nowrap" }}>
          <p style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "0.9rem", color: "#39ff14" }}>#{order.orderId}</p>
          <p style={{ fontSize: "0.7rem", color: "var(--text-muted)", marginTop: "2px" }}>{timeAgo(order.createdAt)}</p>
        </td>
        <td style={{ padding: "1rem 0.75rem" }}>
          <p style={{ fontWeight: 600, fontSize: "0.875rem", color: "var(--text-primary)" }}>{order.customerName}</p>
          <p style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{order.phone}</p>
        </td>
        <td style={{ padding: "1rem 0.75rem" }}>
          <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>
            {order.items.length} item{order.items.length !== 1 ? "s" : ""}
          </p>
          <p style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
            {order.items.slice(0, 2).map((i) => i.name).join(", ")}{order.items.length > 2 ? ` +${order.items.length - 2}` : ""}
          </p>
        </td>
        <td style={{ padding: "1rem 0.75rem", whiteSpace: "nowrap" }}>
          <p style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "1rem", color: "var(--text-primary)" }}>
            ₹{order.totalAmount.toLocaleString("en-IN")}
          </p>
          <p style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>COD</p>
        </td>
        <td style={{ padding: "1rem 0.75rem" }}><StatusBadge status={order.status} /></td>
        <td style={{ padding: "1rem 0.75rem", textAlign: "right" }} onClick={(e) => e.stopPropagation()}>
          <button onClick={() => setExpanded((v) => !v)}
            style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)", display: "flex", alignItems: "center" }}>
            {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        </td>
      </tr>

      {/* Expanded detail */}
      {expanded && (
        <tr style={{ background: "var(--bg-card-hover)" }}>
          <td colSpan={6} style={{ padding: "0 0.75rem 1.25rem" }}>
            <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "1rem", padding: "1.25rem", marginTop: "0" }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "1.5rem" }}>

                {/* Customer */}
                <div>
                  <p style={{ fontSize: "0.65rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.625rem" }}>Customer</p>
                  <p style={{ fontSize: "0.875rem", color: "var(--text-primary)", fontWeight: 600, marginBottom: "4px" }}>{order.customerName}</p>
                  <div style={{ display: "flex", alignItems: "center", gap: "5px", fontSize: "0.8rem", color: "var(--text-secondary)", marginBottom: "3px" }}><Phone size={11} />{order.phone}</div>
                  <div style={{ display: "flex", alignItems: "center", gap: "5px", fontSize: "0.8rem", color: "var(--text-secondary)", marginBottom: "3px" }}><Mail size={11} />{order.email}</div>
                  {order.assignedAgentName && (
                    <div style={{ marginTop: "0.625rem", padding: "0.5rem 0.75rem", background: "rgba(251,191,36,0.08)", border: "1px solid rgba(251,191,36,0.2)", borderRadius: "0.5rem" }}>
                      <p style={{ fontSize: "0.65rem", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "2px" }}>Agent</p>
                      <p style={{ fontSize: "0.82rem", color: "#fbbf24", fontWeight: 600 }}>{order.assignedAgentName}</p>
                      <p style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>{order.assignedAgentPhone}</p>
                    </div>
                  )}
                  {order.notes && (
                    <div style={{ marginTop: "0.625rem", padding: "0.5rem 0.75rem", background: "var(--bg-surface)", borderRadius: "0.5rem", border: "1px solid var(--border)" }}>
                      <p style={{ fontSize: "0.65rem", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "3px" }}>Cooking Notes</p>
                      <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>{order.notes}</p>
                    </div>
                  )}
                </div>

                {/* Items */}
                <div>
                  <p style={{ fontSize: "0.65rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.625rem" }}>Items Ordered</p>
                  {order.items.map((item, i) => (
                    <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: "0.82rem", marginBottom: "4px" }}>
                      <span style={{ color: "var(--text-secondary)" }}>{item.quantity}x {item.name}</span>
                      <span style={{ color: "var(--text-primary)", fontWeight: 600 }}>₹{(item.price * item.quantity).toLocaleString("en-IN")}</span>
                    </div>
                  ))}
                  <div style={{ borderTop: "1px solid var(--border)", marginTop: "0.5rem", paddingTop: "0.5rem", display: "flex", justifyContent: "space-between" }}>
                    <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Total</span>
                    <span style={{ fontFamily: "var(--font-display)", fontWeight: 900, color: "#39ff14", fontSize: "1rem" }}>₹{order.totalAmount.toLocaleString("en-IN")}</span>
                  </div>
                </div>

                {/* Delivery address + actions */}
                <div>
                  {/* Address */}
                  {addr && (
                    <div style={{ marginBottom: "1rem" }}>
                      <p style={{ fontSize: "0.65rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.5rem" }}>Delivery Address</p>
                      <div style={{ background: "rgba(57,255,20,0.04)", border: "1px solid rgba(57,255,20,0.15)", borderRadius: "0.75rem", padding: "0.75rem" }}>
                        {addr.addressLine && <div style={{ display: "flex", alignItems: "flex-start", gap: "5px", marginBottom: "3px" }}><Home size={11} style={{ color: "var(--text-muted)", flexShrink: 0, marginTop: "2px" }}/><p style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--text-primary)" }}>{addr.addressLine}</p></div>}
                        {addr.mapAddress  && <div style={{ display: "flex", alignItems: "flex-start", gap: "5px", marginBottom: "0.5rem" }}><MapPin size={11} style={{ color: "var(--text-muted)", flexShrink: 0, marginTop: "2px" }}/><p style={{ fontSize: "0.78rem", color: "var(--text-secondary)", lineHeight: 1.4 }}>{addr.mapAddress}</p></div>}
                        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
                          {addr.distanceM && <span style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>📏 {addr.distanceM}m</span>}
                          {addr.mapsLink  && <a href={addr.mapsLink} target="_blank" rel="noopener noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", fontSize: "0.75rem", fontWeight: 700, color: "#39ff14", textDecoration: "none", padding: "0.3rem 0.625rem", background: "rgba(57,255,20,0.1)", border: "1px solid rgba(57,255,20,0.2)", borderRadius: "9999px" }}><ExternalLink size={10}/> Open in Maps</a>}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <p style={{ fontSize: "0.65rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.5rem" }}>Actions</p>

                  {(status === "pending" || status === "approved") && (
                    <div style={{ marginBottom: "0.625rem" }}>
                      <label style={{ fontSize: "0.65rem", color: "var(--text-muted)", display: "block", marginBottom: "4px" }}>Est. Delivery (mins)</label>
                      <input type="number" value={estTime} min={5} max={120} onChange={(e) => setEstTime(Number(e.target.value))} onClick={(e) => e.stopPropagation()}
                        className="input-field" style={{ textAlign: "center", fontFamily: "var(--font-display)", fontWeight: 700 }}
                        onFocus={(e) => (e.currentTarget.style.borderColor = "#39ff14")}
                        onBlur={(e)  => (e.currentTarget.style.borderColor = "var(--border)")} />
                    </div>
                  )}

                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }} onClick={(e) => e.stopPropagation()}>
                    {status === "pending" && <>
                      <ActionBtn label="Approve"  icon={CheckCircle} color="#000"    bg="#39ff14"                    border="#39ff14"              onClick={() => update("approved", { estimatedDeliveryTimeMinutes: estTime })} loading={acting === "approved"} />
                      <ActionBtn label="Reject"   icon={XCircle}     color="#f87171" bg="rgba(239,68,68,0.1)"        border="rgba(239,68,68,0.25)" onClick={() => update("rejected")}  loading={acting === "rejected"} />
                    </>}
                    {status === "approved" && <>
                      <ActionBtn label="Food Prepared"    icon={PackageCheck} color="#a78bfa" bg="rgba(167,139,250,0.1)" border="rgba(167,139,250,0.25)" onClick={() => update("food_prepared")}    loading={acting === "food_prepared"} />
                      <ActionBtn label="Cancel"           icon={X}            color="#f87171" bg="rgba(239,68,68,0.1)"   border="rgba(239,68,68,0.25)"  onClick={() => update("cancelled")}       loading={acting === "cancelled"} />
                    </>}
                    {status === "food_prepared" && <>
                      <ActionBtn label="Out for Delivery" icon={Bike}         color="#c084fc" bg="rgba(192,132,252,0.1)" border="rgba(192,132,252,0.25)" onClick={() => update("out_for_delivery")} loading={acting === "out_for_delivery"} />
                      <ActionBtn label="Cancel"           icon={X}            color="#f87171" bg="rgba(239,68,68,0.1)"   border="rgba(239,68,68,0.25)"  onClick={() => update("cancelled")}       loading={acting === "cancelled"} />
                    </>}
                    {status === "out_for_delivery" && (
                      /* Admin CANNOT mark delivered — only agent via OTP */
                      <div style={{ padding: "0.5rem 0.875rem", background: "rgba(57,255,20,0.07)", border: "1px solid rgba(57,255,20,0.15)", borderRadius: "9999px", fontSize: "0.78rem", color: "#39ff14", fontFamily: "var(--font-display)", fontWeight: 700 }}>
                        ⏳ Awaiting OTP from agent
                      </div>
                    )}
                    {(status === "delivered" || status === "rejected" || status === "cancelled") && (
                      <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", padding: "0.5rem 0" }}>
                        {status === "delivered" ? "✅ Completed" : "❌ Closed"}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

// ─── Status filter tabs ───────────────────────────────────────────────────────
const STATUS_FILTERS = [
  { key: "all",              label: "All"              },
  { key: "pending",          label: "Pending"          },
  { key: "agent_assigned",   label: "Agent Assigned"   },
  { key: "approved",         label: "Approved"         },
  { key: "food_prepared",    label: "Food Prepared"    },
  { key: "out_for_delivery", label: "Out for Delivery" },
  { key: "delivered",        label: "Delivered"        },
  { key: "rejected",         label: "Rejected"         },
  { key: "cancelled",        label: "Cancelled"        },
];

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function AdminOrdersPage() {
  const [orders,  setOrders]  = useState<(Order & { docId: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [search,  setSearch]  = useState("");
  const [filter,  setFilter]  = useState("all");

  useEffect(() => {
    const unsub = onSnapshot(
      query(collection(db, "orders"), orderBy("createdAt", "desc")),
      (snap) => { setOrders(snap.docs.map((d) => ({ docId: d.id, ...d.data() })) as (Order & { docId: string })[]); setLoading(false); },
      () => setLoading(false)
    );
    return unsub;
  }, []);

  const filtered = orders.filter((o) => {
    if (filter !== "all" && o.status !== filter) return false;
    if (search.trim()) {
      const s = search.toLowerCase();
      return o.orderId.toLowerCase().includes(s) || o.customerName.toLowerCase().includes(s) || o.phone.includes(s) || o.email.toLowerCase().includes(s);
    }
    return true;
  });

  const counts = orders.reduce((acc, o) => { acc[o.status] = (acc[o.status] ?? 0) + 1; return acc; }, {} as Record<string, number>);

  return (
    <div style={{ padding: "1.5rem", minHeight: "100vh" }}>
      {/* Header */}
      <div style={{ marginBottom: "1.5rem" }}>
        <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "clamp(1.75rem,5vw,2.25rem)", color: "var(--text-primary)", lineHeight: 1 }}>Order Management</h1>
        <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginTop: "4px" }}>View, filter, and action all customer orders.</p>
      </div>

      {/* Filter tabs — scrollable on mobile */}
      <div style={{ display: "flex", gap: "0.375rem", flexWrap: "wrap", marginBottom: "1.25rem" }}>
        {STATUS_FILTERS.map((f) => {
          const count  = f.key === "all" ? orders.length : (counts[f.key] ?? 0);
          const active = filter === f.key;
          return (
            <button key={f.key} onClick={() => setFilter(f.key)}
              style={{ display: "inline-flex", alignItems: "center", gap: "5px", padding: "0.4rem 0.875rem", borderRadius: "9999px", fontSize: "0.78rem", fontFamily: "var(--font-display)", fontWeight: 700, cursor: "pointer", border: active ? "1px solid #39ff14" : "1px solid var(--border)", background: active ? "#39ff14" : "var(--bg-card)", color: active ? "#000" : "var(--text-secondary)", transition: "all 0.15s", whiteSpace: "nowrap" }}
              onMouseEnter={(e) => { if (!active) { (e.currentTarget as HTMLElement).style.borderColor = "var(--border-strong)"; (e.currentTarget as HTMLElement).style.color = "var(--text-primary)"; }}}
              onMouseLeave={(e) => { if (!active) { (e.currentTarget as HTMLElement).style.borderColor = "var(--border)"; (e.currentTarget as HTMLElement).style.color = "var(--text-secondary)"; }}}>
              {f.label}
              {count > 0 && (
                <span style={{ minWidth: "18px", height: "18px", borderRadius: "9999px", background: active ? "rgba(0,0,0,0.25)" : "var(--bg-surface)", color: active ? "#000" : "var(--text-muted)", fontSize: "0.65rem", fontWeight: 900, display: "flex", alignItems: "center", justifyContent: "center", padding: "0 4px" }}>{count}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Search */}
      <div style={{ position: "relative", maxWidth: "420px", marginBottom: "1.5rem" }}>
        <Search size={15} style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)", pointerEvents: "none" }} />
        <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by order ID, name, phone…"
          className="input-field" style={{ paddingLeft: "2.25rem", paddingRight: search ? "2rem" : "1rem" }}
          onFocus={(e) => (e.currentTarget.style.borderColor = "#39ff14")}
          onBlur={(e)  => (e.currentTarget.style.borderColor = "var(--border)")} />
        {search && (
          <button onClick={() => setSearch("")} style={{ position: "absolute", right: "10px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer" }}><X size={14} /></button>
        )}
      </div>

      {/* Table */}
      {loading ? (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "4rem", color: "var(--text-muted)" }}>
          <Loader2 size={24} style={{ animation: "spin 1s linear infinite", marginRight: "0.5rem" }} /> Loading orders…
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "1.25rem", padding: "3rem", textAlign: "center" }}>
          <div style={{ fontSize: "2.5rem", marginBottom: "0.875rem" }}>📭</div>
          <p style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1.1rem", color: "var(--text-primary)" }}>No orders found</p>
          <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", marginTop: "4px" }}>Try a different filter or search term.</p>
        </div>
      ) : (
        <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "1.25rem", overflow: "hidden" }}>
          <div style={{ padding: "0.875rem 1.25rem", borderBottom: "1px solid var(--border)" }}>
            <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
              Showing <strong style={{ color: "var(--text-primary)" }}>{filtered.length}</strong> order{filtered.length !== 1 ? "s" : ""}
            </span>
          </div>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--border)" }}>
                  {["Order ID", "Customer", "Items", "Total", "Status", ""].map((h) => (
                    <th key={h} style={{ padding: "0.75rem", textAlign: "left", fontSize: "0.65rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", whiteSpace: "nowrap" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((order) => <OrderRow key={order.docId} order={order} />)}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <style jsx>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
