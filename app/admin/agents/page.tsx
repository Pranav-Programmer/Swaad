"use client";

import { useEffect, useState } from "react";
import { onSnapshot, collection } from "firebase/firestore";
import { Bike, Plus, Pencil, Trash2, Loader2, Eye, EyeOff, ToggleLeft, ToggleRight, Check, X } from "lucide-react";
import { db } from "@/lib/firebase";
import { DeliveryAgent } from "@/types";
import { createAgent, updateAgent, deleteAgent } from "@/lib/agentAuth";
import toast from "react-hot-toast";

// ─── Agent form ───────────────────────────────────────────────────────────────
function AgentForm({ initial, onSave, onCancel, saving }: {
  initial: { name: string; phone: string; secretKey: string };
  onSave:  (data: { name: string; phone: string; secretKey: string }) => Promise<void>;
  onCancel:() => void;
  saving:  boolean;
}) {
  const [form,    setForm]    = useState(initial);
  const [showKey, setShowKey] = useState(false);
  const [errors,  setErrors]  = useState<Record<string, string>>({});

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.name.trim() || form.name.trim().length < 2) e.name = "Name required (min 2 chars)";
    if (!/^[6-9]\d{9}$/.test(form.phone.replace(/\D/g, ""))) e.phone = "Valid 10-digit Indian mobile required";
    if (!form.secretKey.trim() || form.secretKey.trim().length < 6) e.secretKey = "Secret key min 6 characters";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const set = (k: string, v: string) => { setForm((f) => ({ ...f, [k]: v })); if (errors[k]) setErrors((e) => ({ ...e, [k]: "" })); };

  const inp = (err?: string) => ({
    width: "100%", background: "var(--bg-surface)", border: `1px solid ${err ? "#f87171" : "var(--border)"}`,
    borderRadius: "0.625rem", padding: "0.65rem 0.875rem", color: "var(--text-primary)", fontSize: "0.875rem", outline: "none", boxSizing: "border-box" as const,
  });

  return (
    <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "1.25rem", padding: "1.5rem" }}>
      <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1.1rem", color: "var(--text-primary)", marginBottom: "1.25rem", borderLeft: "3px solid #fbbf24", paddingLeft: "0.75rem" }}>
        {initial.name ? "Edit Agent" : "Add New Agent"}
      </h3>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "1rem", marginBottom: "1rem" }}>
        {/* Name */}
        <div>
          <label style={{ display: "block", fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.375rem" }}>Agent Name</label>
          <input type="text" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Rohit Kumar"
            style={inp(errors.name)}
            onFocus={(e) => (e.currentTarget.style.borderColor = "#fbbf24")}
            onBlur={(e)  => (e.currentTarget.style.borderColor = errors.name ? "#f87171" : "var(--border)")} />
          {errors.name && <p style={{ fontSize: "0.75rem", color: "#f87171", marginTop: "3px" }}>{errors.name}</p>}
        </div>

        {/* Phone */}
        <div>
          <label style={{ display: "block", fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.375rem" }}>Mobile Number</label>
          <input type="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+91 98765 43210"
            style={inp(errors.phone)}
            onFocus={(e) => (e.currentTarget.style.borderColor = "#fbbf24")}
            onBlur={(e)  => (e.currentTarget.style.borderColor = errors.phone ? "#f87171" : "var(--border)")} />
          {errors.phone && <p style={{ fontSize: "0.75rem", color: "#f87171", marginTop: "3px" }}>{errors.phone}</p>}
        </div>

        {/* Secret key */}
        <div style={{ gridColumn: "1 / -1" }}>
          <label style={{ display: "block", fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.375rem" }}>Secret Key</label>
          <div style={{ position: "relative" }}>
            <input type={showKey ? "text" : "password"} value={form.secretKey} onChange={(e) => set("secretKey", e.target.value)} placeholder="Min 6 characters — agent uses this to login"
              style={{ ...inp(errors.secretKey), paddingRight: "2.5rem", fontFamily: "monospace" }}
              onFocus={(e) => (e.currentTarget.style.borderColor = "#fbbf24")}
              onBlur={(e)  => (e.currentTarget.style.borderColor = errors.secretKey ? "#f87171" : "var(--border)")} />
            <button type="button" onClick={() => setShowKey((v) => !v)}
              style={{ position: "absolute", right: "10px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer" }}>
              {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
          </div>
          {errors.secretKey && <p style={{ fontSize: "0.75rem", color: "#f87171", marginTop: "3px" }}>{errors.secretKey}</p>}
          <p style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginTop: "5px" }}>
            Share privately. Agent logs in at <code style={{ background: "var(--bg-surface)", padding: "1px 5px", borderRadius: "4px", fontSize: "0.72rem" }}>/sgg-delivery-portal</code>
          </p>
        </div>
      </div>

      <div style={{ display: "flex", gap: "0.75rem", justifyContent: "flex-end", paddingTop: "0.875rem", borderTop: "1px solid var(--border)" }}>
        <button onClick={onCancel} style={{ padding: "0.6rem 1.25rem", borderRadius: "9999px", background: "transparent", border: "1px solid var(--border)", color: "var(--text-secondary)", fontSize: "0.875rem", fontFamily: "var(--font-display)", fontWeight: 700, cursor: "pointer" }}>Cancel</button>
        <button onClick={async () => { if (validate()) await onSave({ name: form.name.trim(), phone: form.phone.trim(), secretKey: form.secretKey.trim() }); }} disabled={saving}
          style={{ padding: "0.6rem 1.5rem", borderRadius: "9999px", background: saving ? "rgba(251,191,36,0.4)" : "#fbbf24", color: "#000", fontSize: "0.875rem", fontFamily: "var(--font-display)", fontWeight: 900, textTransform: "uppercase", cursor: saving ? "not-allowed" : "pointer", border: "none", display: "inline-flex", alignItems: "center", gap: "0.375rem", transition: "all 0.2s" }}>
          {saving ? <><Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} /> Saving…</> : <><Check size={14} /> Save Agent</>}
        </button>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function AdminAgentsPage() {
  const [agents,   setAgents]   = useState<DeliveryAgent[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [saving,   setSaving]   = useState(false);
  const [formMode, setFormMode] = useState<null | "new" | string>(null);
  const [formData, setFormData] = useState({ name: "", phone: "", secretKey: "" });
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "deliveryAgents"), (snap) => {
      setAgents(snap.docs.map((d) => ({ id: d.id, ...d.data() })) as DeliveryAgent[]);
      setLoading(false);
    });
    return unsub;
  }, []);

  const handleSave = async (data: { name: string; phone: string; secretKey: string }) => {
    setSaving(true);
    try {
      if (formMode === "new") { await createAgent(data); toast.success(`Agent "${data.name}" created ✓`); }
      else { await updateAgent(formMode as string, data); toast.success(`Agent "${data.name}" updated ✓`); }
      setFormMode(null);
    } catch (err: any) { toast.error(err.message || "Save failed."); }
    finally { setSaving(false); }
  };

  const handleDelete = async (agent: DeliveryAgent) => {
    if (!confirm(`Delete agent "${agent.name}"?`)) return;
    try { await deleteAgent(agent.id); toast(`Agent "${agent.name}" removed`, { icon: "🗑️" }); }
    catch { toast.error("Delete failed."); }
  };

  const handleToggle = async (agent: DeliveryAgent) => {
    try { await updateAgent(agent.id, { isActive: !agent.isActive }); toast.success(`Agent ${!agent.isActive ? "activated" : "deactivated"}`); }
    catch { toast.error("Update failed."); }
  };

  return (
    <div style={{ padding: "1.5rem", minHeight: "100vh" }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: "1.5rem", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "clamp(1.75rem,5vw,2.25rem)", color: "var(--text-primary)", lineHeight: 1 }}>Delivery Agents</h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginTop: "4px" }}>Manage your delivery team and their portal access.</p>
        </div>
        <button onClick={() => { setFormData({ name: "", phone: "", secretKey: "" }); setFormMode("new"); }}
          style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", padding: "0.75rem 1.5rem", borderRadius: "9999px", background: "#fbbf24", color: "#000", fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "0.9rem", textTransform: "uppercase", cursor: "pointer", border: "none", boxShadow: "0 0 18px rgba(251,191,36,0.3)", transition: "all 0.2s" }}
          onMouseEnter={(e) => (e.currentTarget as HTMLElement).style.background = "#f59e0b"}
          onMouseLeave={(e) => (e.currentTarget as HTMLElement).style.background = "#fbbf24"}>
          <Plus size={16} /> Add Agent
        </button>
      </div>

      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: "1rem", marginBottom: "1.5rem" }}>
        {[
          { label: "Total",    value: agents.length,                             color: "var(--text-primary)" },
          { label: "Active",   value: agents.filter((a) => a.isActive).length,  color: "#39ff14"             },
          { label: "Inactive", value: agents.filter((a) => !a.isActive).length, color: "var(--text-muted)"   },
        ].map((s) => (
          <div key={s.label} style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "1rem", padding: "1.25rem" }}>
            <p style={{ fontSize: "0.65rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.5rem" }}>{s.label}</p>
            <p style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "2rem", color: s.color, lineHeight: 1 }}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Table */}
      <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "1.25rem", overflow: "hidden", marginBottom: "1.5rem" }}>
        {loading ? (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "3rem", color: "var(--text-muted)" }}>
            <Loader2 size={22} style={{ animation: "spin 1s linear infinite", marginRight: "0.5rem" }} /> Loading agents…
          </div>
        ) : agents.length === 0 ? (
          <div style={{ padding: "3rem", textAlign: "center" }}>
            <div style={{ fontSize: "2.5rem", marginBottom: "0.875rem" }}>🛵</div>
            <p style={{ fontFamily: "var(--font-display)", fontWeight: 800, color: "var(--text-primary)" }}>No agents yet</p>
            <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", marginTop: "4px" }}>Click "Add Agent" to create your first delivery agent.</p>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--border)" }}>
                  {["Agent", "Mobile", "Secret Key", "Status", "Actions"].map((h) => (
                    <th key={h} style={{ padding: "0.75rem", textAlign: "left", fontSize: "0.65rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", whiteSpace: "nowrap" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {agents.map((agent) => (
                  <tr key={agent.id} style={{ borderBottom: "1px solid var(--border)", transition: "background 0.15s" }}
                    onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.background = "var(--bg-card-hover)")}
                    onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.background = "transparent")}>
                    <td style={{ padding: "0.875rem 0.75rem" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.625rem" }}>
                        <div style={{ width: "32px", height: "32px", borderRadius: "50%", background: agent.isActive ? "rgba(251,191,36,0.15)" : "var(--bg-surface)", border: `1px solid ${agent.isActive ? "rgba(251,191,36,0.3)" : "var(--border)"}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                          <Bike size={14} style={{ color: agent.isActive ? "#fbbf24" : "var(--text-muted)" }} />
                        </div>
                        <span style={{ fontWeight: 600, fontSize: "0.9rem", color: "var(--text-primary)" }}>{agent.name}</span>
                      </div>
                    </td>
                    <td style={{ padding: "0.875rem 0.75rem", fontSize: "0.875rem", color: "var(--text-secondary)" }}>{agent.phone}</td>
                    <td style={{ padding: "0.875rem 0.75rem" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <code style={{ fontSize: "0.8rem", color: showKeys[agent.id] ? "#fbbf24" : "var(--text-muted)", fontFamily: "monospace", letterSpacing: "0.08em", background: "var(--bg-surface)", padding: "2px 8px", borderRadius: "4px", border: "1px solid var(--border)" }}>
                          {showKeys[agent.id] ? agent.secretKey : "•".repeat(Math.min(agent.secretKey?.length ?? 8, 12))}
                        </code>
                        <button onClick={() => setShowKeys((s) => ({ ...s, [agent.id]: !s[agent.id] }))}
                          style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", display: "flex", alignItems: "center" }}>
                          {showKeys[agent.id] ? <EyeOff size={12} /> : <Eye size={12} />}
                        </button>
                      </div>
                    </td>
                    <td style={{ padding: "0.875rem 0.75rem" }}>
                      <button onClick={() => handleToggle(agent)}
                        style={{ display: "inline-flex", alignItems: "center", gap: "0.375rem", cursor: "pointer", background: "none", border: "none" }}>
                        {agent.isActive
                          ? <><ToggleRight size={20} style={{ color: "#39ff14" }} /><span style={{ fontSize: "0.75rem", color: "#39ff14" }}>Active</span></>
                          : <><ToggleLeft  size={20} style={{ color: "var(--text-muted)" }} /><span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Inactive</span></>}
                      </button>
                    </td>
                    <td style={{ padding: "0.875rem 0.75rem" }}>
                      <div style={{ display: "flex", gap: "0.375rem" }}>
                        <button onClick={() => { setFormData({ name: agent.name, phone: agent.phone, secretKey: agent.secretKey }); setFormMode(agent.id); }}
                          style={{ width: "32px", height: "32px", borderRadius: "0.5rem", background: "var(--bg-surface)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "var(--text-muted)", transition: "all 0.15s" }}
                          onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "#fbbf24"; (e.currentTarget as HTMLElement).style.color = "#fbbf24"; }}
                          onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "var(--border)"; (e.currentTarget as HTMLElement).style.color = "var(--text-muted)"; }}>
                          <Pencil size={13} />
                        </button>
                        <button onClick={() => handleDelete(agent)}
                          style={{ width: "32px", height: "32px", borderRadius: "0.5rem", background: "var(--bg-surface)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "var(--text-muted)", transition: "all 0.15s" }}
                          onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "#f87171"; (e.currentTarget as HTMLElement).style.color = "#f87171"; }}
                          onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "var(--border)"; (e.currentTarget as HTMLElement).style.color = "var(--text-muted)"; }}>
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit form */}
      {formMode && (
        <AgentForm initial={formData} onSave={handleSave} onCancel={() => setFormMode(null)} saving={saving} />
      )}

      <style jsx>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
