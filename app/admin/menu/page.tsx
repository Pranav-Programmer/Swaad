"use client";

import { useEffect, useState, useRef } from "react";
import { collection, onSnapshot, doc, updateDoc, deleteDoc, addDoc, serverTimestamp } from "firebase/firestore";
import { Plus, Pencil, Trash2, Loader2, Search, X, Leaf, Flame, ToggleLeft, ToggleRight, Image as ImageIcon, CheckCircle } from "lucide-react";
import { db } from "@/lib/firebase";
import { MenuItem } from "@/types";
import { uploadImage } from "@/lib/cloudinary";
import toast from "react-hot-toast";

const CATEGORIES = ["Starters", "Main Course", "Biryani", "Breads", "Desserts", "Beverages", "Specials"];

// ─── Item form ────────────────────────────────────────────────────────────────
function MenuItemForm({
  initial, onSave, onCancel, saving,
}: {
  initial: Partial<MenuItem>;
  onSave: (data: Partial<MenuItem>) => Promise<void>;
  onCancel: () => void;
  saving: boolean;
}) {
  const [form, setForm] = useState({
    name:        initial.name        ?? "",
    description: initial.description ?? "",
    price:       initial.price       ?? 0,
    category:    initial.category    ?? CATEGORIES[0],
    isVeg:       initial.isVeg       ?? true,
    isAvailable: initial.isAvailable ?? true,
    imageUrl:    initial.imageUrl    ?? "",
  });
  const [uploading, setUploading] = useState(false);
  const [errors,    setErrors]    = useState<Record<string, string>>({});
  const fileRef = useRef<HTMLInputElement>(null);

  const set = (k: string, v: any) => { setForm((f) => ({ ...f, [k]: v })); if (errors[k]) setErrors((e) => ({ ...e, [k]: "" })); };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = "Name is required";
    if (!form.description.trim()) e.description = "Description is required";
    if (form.price <= 0) e.price = "Price must be greater than 0";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleImageUpload = async (file: File) => {
    setUploading(true);
    try {
      const url = await uploadImage(file);
      set("imageUrl", url);
      toast.success("Image uploaded");
    } catch { toast.error("Upload failed"); }
    finally { setUploading(false); }
  };

  const handleSave = async () => {
    if (!validate()) return;
    await onSave({ ...form, price: Number(form.price) });
  };

  // Input style helper
  const inp = (err?: string) => ({
    width: "100%", background: "var(--bg-surface)", border: `1px solid ${err ? "#f87171" : "var(--border)"}`,
    borderRadius: "0.625rem", padding: "0.65rem 0.875rem", color: "var(--text-primary)", fontSize: "0.875rem", outline: "none",
    boxSizing: "border-box" as const, fontFamily: "inherit", transition: "border-color 0.2s",
  });

  return (
    <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "1.25rem", padding: "1.5rem" }}>
      <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1.1rem", color: "var(--text-primary)", marginBottom: "1.25rem", borderLeft: "3px solid #39ff14", paddingLeft: "0.75rem" }}>
        {initial.id ? "Edit Menu Item" : "Add New Item"}
      </h3>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "1rem", marginBottom: "1rem" }}>
        {/* Name */}
        <div style={{ gridColumn: "1 / -1" }}>
          <label style={{ display: "block", fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.375rem" }}>Item Name</label>
          <input type="text" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Paneer Butter Masala"
            style={inp(errors.name)}
            onFocus={(e) => (e.currentTarget.style.borderColor = "#39ff14")}
            onBlur={(e)  => (e.currentTarget.style.borderColor = errors.name ? "#f87171" : "var(--border)")} />
          {errors.name && <p style={{ fontSize: "0.75rem", color: "#f87171", marginTop: "3px" }}>{errors.name}</p>}
        </div>

        {/* Description */}
        <div style={{ gridColumn: "1 / -1" }}>
          <label style={{ display: "block", fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.375rem" }}>Description</label>
          <textarea value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="Short appetizing description…" rows={2}
            style={{ ...inp(errors.description), resize: "vertical", minHeight: "70px" }}
            onFocus={(e) => (e.currentTarget.style.borderColor = "#39ff14")}
            onBlur={(e)  => (e.currentTarget.style.borderColor = errors.description ? "#f87171" : "var(--border)")} />
          {errors.description && <p style={{ fontSize: "0.75rem", color: "#f87171", marginTop: "3px" }}>{errors.description}</p>}
        </div>

        {/* Price */}
        <div>
          <label style={{ display: "block", fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.375rem" }}>Price (₹)</label>
          <input type="number" value={form.price} min={1} onChange={(e) => set("price", e.target.value)}
            style={inp(errors.price)}
            onFocus={(e) => (e.currentTarget.style.borderColor = "#39ff14")}
            onBlur={(e)  => (e.currentTarget.style.borderColor = errors.price ? "#f87171" : "var(--border)")} />
          {errors.price && <p style={{ fontSize: "0.75rem", color: "#f87171", marginTop: "3px" }}>{errors.price}</p>}
        </div>

        {/* Category */}
        <div>
          <label style={{ display: "block", fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.375rem" }}>Category</label>
          <select value={form.category} onChange={(e) => set("category", e.target.value)}
            style={{ ...inp(), cursor: "pointer" }}
            onFocus={(e) => (e.currentTarget.style.borderColor = "#39ff14")}
            onBlur={(e)  => (e.currentTarget.style.borderColor = "var(--border)")}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        {/* Veg / Non-veg */}
        <div>
          <label style={{ display: "block", fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.5rem" }}>Type</label>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <button type="button" onClick={() => set("isVeg", true)}
              style={{ flex: 1, padding: "0.55rem", borderRadius: "0.625rem", border: `1px solid ${form.isVeg ? "rgba(74,222,128,0.5)" : "var(--border)"}`, background: form.isVeg ? "rgba(74,222,128,0.1)" : "var(--bg-surface)", color: form.isVeg ? "#4ade80" : "var(--text-muted)", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "0.8rem", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "4px", transition: "all 0.15s" }}>
              <Leaf size={13} /> Veg
            </button>
            <button type="button" onClick={() => set("isVeg", false)}
              style={{ flex: 1, padding: "0.55rem", borderRadius: "0.625rem", border: `1px solid ${!form.isVeg ? "rgba(239,68,68,0.5)" : "var(--border)"}`, background: !form.isVeg ? "rgba(239,68,68,0.1)" : "var(--bg-surface)", color: !form.isVeg ? "#f87171" : "var(--text-muted)", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "0.8rem", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "4px", transition: "all 0.15s" }}>
              <Flame size={13} /> Non-Veg
            </button>
          </div>
        </div>

        {/* Availability */}
        <div>
          <label style={{ display: "block", fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.5rem" }}>Availability</label>
          <button type="button" onClick={() => set("isAvailable", !form.isAvailable)}
            style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.55rem 0.875rem", borderRadius: "0.625rem", border: `1px solid ${form.isAvailable ? "rgba(57,255,20,0.3)" : "var(--border)"}`, background: form.isAvailable ? "rgba(57,255,20,0.08)" : "var(--bg-surface)", color: form.isAvailable ? "#39ff14" : "var(--text-muted)", cursor: "pointer", fontSize: "0.875rem", fontFamily: "var(--font-display)", fontWeight: 700, transition: "all 0.15s" }}>
            {form.isAvailable ? <ToggleRight size={18} /> : <ToggleLeft size={18} />}
            {form.isAvailable ? "Available" : "Unavailable"}
          </button>
        </div>

        {/* Image */}
        <div style={{ gridColumn: "1 / -1" }}>
          <label style={{ display: "block", fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.5rem" }}>Item Image</label>
          <div style={{ display: "flex", gap: "0.75rem", alignItems: "flex-start", flexWrap: "wrap" }}>
            {/* Preview */}
            <div style={{ width: "80px", height: "80px", borderRadius: "0.75rem", background: "var(--bg-surface)", border: "1px solid var(--border)", overflow: "hidden", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
              {form.imageUrl ? (
                <img src={form.imageUrl} alt="preview" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              ) : <ImageIcon size={24} style={{ color: "var(--text-muted)" }} />}
            </div>
            <div style={{ flex: 1, minWidth: "160px" }}>
              <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading}
                style={{ padding: "0.6rem 1.25rem", background: "var(--bg-surface)", border: "1px solid var(--border)", borderRadius: "0.625rem", color: "var(--text-secondary)", fontSize: "0.875rem", cursor: uploading ? "not-allowed" : "pointer", display: "inline-flex", alignItems: "center", gap: "0.375rem", transition: "all 0.15s" }}
                onMouseEnter={(e) => { if (!uploading) { (e.currentTarget as HTMLElement).style.borderColor = "#39ff14"; (e.currentTarget as HTMLElement).style.color = "#39ff14"; }}}
                onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "var(--border)"; (e.currentTarget as HTMLElement).style.color = "var(--text-secondary)"; }}>
                {uploading ? <><Loader2 size={13} style={{ animation: "spin 1s linear infinite" }} /> Uploading…</> : <><ImageIcon size={13} /> Upload Image</>}
              </button>
              <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => { if (e.target.files?.[0]) handleImageUpload(e.target.files[0]); }} />
              <p style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginTop: "5px" }}>JPG, PNG, WebP · Max 5MB</p>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div style={{ display: "flex", gap: "0.75rem", justifyContent: "flex-end", paddingTop: "0.875rem", borderTop: "1px solid var(--border)" }}>
        <button onClick={onCancel} style={{ padding: "0.6rem 1.25rem", borderRadius: "9999px", background: "transparent", border: "1px solid var(--border)", color: "var(--text-secondary)", fontSize: "0.875rem", fontFamily: "var(--font-display)", fontWeight: 700, cursor: "pointer" }}>Cancel</button>
        <button onClick={handleSave} disabled={saving || uploading}
          style={{ padding: "0.6rem 1.5rem", borderRadius: "9999px", background: saving || uploading ? "rgba(57,255,20,0.3)" : "#39ff14", color: "#000", fontSize: "0.875rem", fontFamily: "var(--font-display)", fontWeight: 900, textTransform: "uppercase", cursor: saving || uploading ? "not-allowed" : "pointer", border: "none", display: "inline-flex", alignItems: "center", gap: "0.375rem", transition: "all 0.2s" }}>
          {saving ? <><Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} /> Saving…</> : <><CheckCircle size={14} /> Save Item</>}
        </button>
      </div>
    </div>
  );
}

// ─── Menu item card ───────────────────────────────────────────────────────────
function MenuCard({ item, onEdit, onDelete, onToggle }: { item: MenuItem; onEdit: () => void; onDelete: () => void; onToggle: () => void }) {
  return (
    <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "1rem", overflow: "hidden", transition: "border-color 0.2s", opacity: item.isAvailable ? 1 : 0.65 }}
      onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.borderColor = "var(--border-strong)")}
      onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.borderColor = "var(--border)")}>
      {/* Image */}
      <div style={{ width: "100%", height: "140px", background: "var(--bg-surface)", position: "relative", overflow: "hidden" }}>
        {item.imageUrl ? (
          <img src={item.imageUrl} alt={item.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        ) : (
          <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "2.5rem" }}>🍽️</div>
        )}
        <div style={{ position: "absolute", top: "8px", left: "8px" }}>
          {item.isVeg
            ? <span style={{ display: "inline-flex", alignItems: "center", gap: "3px", padding: "2px 6px", borderRadius: "9999px", background: "rgba(74,222,128,0.9)", color: "#000", fontSize: "0.62rem", fontWeight: 800 }}><Leaf size={8} /> VEG</span>
            : <span style={{ display: "inline-flex", alignItems: "center", gap: "3px", padding: "2px 6px", borderRadius: "9999px", background: "rgba(239,68,68,0.9)", color: "#fff", fontSize: "0.62rem", fontWeight: 800 }}><Flame size={8} /> NON-VEG</span>}
        </div>
        {!item.isAvailable && (
          <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span style={{ background: "rgba(0,0,0,0.75)", color: "#9ca3af", padding: "4px 10px", borderRadius: "9999px", fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase" }}>Unavailable</span>
          </div>
        )}
      </div>
      {/* Info */}
      <div style={{ padding: "0.875rem" }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "0.5rem", marginBottom: "4px" }}>
          <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "0.95rem", color: "var(--text-primary)", lineHeight: 1.2 }}>{item.name}</h3>
          <span style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "1.05rem", color: "var(--text-primary)", flexShrink: 0 }}>₹{item.price}</span>
        </div>
        <p style={{ fontSize: "0.78rem", color: "var(--text-secondary)", lineHeight: 1.4, marginBottom: "0.625rem", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
          {item.description}
        </p>
        <span style={{ display: "inline-block", padding: "2px 8px", borderRadius: "9999px", background: "var(--bg-surface)", border: "1px solid var(--border)", fontSize: "0.68rem", color: "var(--text-muted)", marginBottom: "0.75rem" }}>
          {item.category}
        </span>
        {/* Actions */}
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <button onClick={onToggle}
            style={{ flex: 1, padding: "0.45rem", borderRadius: "0.5rem", border: `1px solid ${item.isAvailable ? "rgba(57,255,20,0.3)" : "var(--border)"}`, background: item.isAvailable ? "rgba(57,255,20,0.08)" : "var(--bg-surface)", color: item.isAvailable ? "#39ff14" : "var(--text-muted)", fontSize: "0.72rem", fontFamily: "var(--font-display)", fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "4px", transition: "all 0.15s" }}>
            {item.isAvailable ? <ToggleRight size={13} /> : <ToggleLeft size={13} />}
            {item.isAvailable ? "Available" : "Unavailable"}
          </button>
          <button onClick={onEdit}
            style={{ width: "32px", height: "32px", borderRadius: "0.5rem", background: "var(--bg-surface)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "var(--text-muted)", transition: "all 0.15s" }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "#39ff14"; (e.currentTarget as HTMLElement).style.color = "#39ff14"; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "var(--border)"; (e.currentTarget as HTMLElement).style.color = "var(--text-muted)"; }}>
            <Pencil size={13} />
          </button>
          <button onClick={onDelete}
            style={{ width: "32px", height: "32px", borderRadius: "0.5rem", background: "var(--bg-surface)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "var(--text-muted)", transition: "all 0.15s" }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "#f87171"; (e.currentTarget as HTMLElement).style.color = "#f87171"; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "var(--border)"; (e.currentTarget as HTMLElement).style.color = "var(--text-muted)"; }}>
            <Trash2 size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function AdminMenuPage() {
  const [items,    setItems]    = useState<MenuItem[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [saving,   setSaving]   = useState(false);
  const [formMode, setFormMode] = useState<null | "new" | string>(null);
  const [formData, setFormData] = useState<Partial<MenuItem>>({});
  const [search,   setSearch]   = useState("");
  const [catFilter,setCatFilter]= useState("All");

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "menu"), (snap) => {
      setItems(snap.docs.map((d) => ({ id: d.id, ...d.data() })) as MenuItem[]);
      setLoading(false);
    });
    return unsub;
  }, []);

  const handleSave = async (data: Partial<MenuItem>) => {
    setSaving(true);
    try {
      if (formMode === "new") {
        await addDoc(collection(db, "menu"), { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
        toast.success(`"${data.name}" added to menu ✓`);
      } else {
        await updateDoc(doc(db, "menu", formMode as string), { ...data, updatedAt: serverTimestamp() });
        toast.success(`"${data.name}" updated ✓`);
      }
      setFormMode(null);
    } catch { toast.error("Save failed."); }
    finally { setSaving(false); }
  };

  const handleDelete = async (item: MenuItem) => {
    if (!confirm(`Delete "${item.name}"?`)) return;
    try { await deleteDoc(doc(db, "menu", item.id)); toast(`"${item.name}" deleted`, { icon: "🗑️" }); }
    catch { toast.error("Delete failed."); }
  };

  const handleToggle = async (item: MenuItem) => {
    try { await updateDoc(doc(db, "menu", item.id), { isAvailable: !item.isAvailable, updatedAt: serverTimestamp() }); }
    catch { toast.error("Update failed."); }
  };

  const allCats = ["All", ...CATEGORIES];
  const filtered = items.filter((i) => {
    const matchCat    = catFilter === "All" || i.category === catFilter;
    const matchSearch = !search.trim() || i.name.toLowerCase().includes(search.toLowerCase()) || i.description.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <div style={{ padding: "1.5rem", minHeight: "100vh" }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: "1.5rem", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "clamp(1.75rem,5vw,2.25rem)", color: "var(--text-primary)", lineHeight: 1 }}>Menu Management</h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginTop: "4px" }}>{items.length} items · {items.filter((i) => i.isAvailable).length} available</p>
        </div>
        <button onClick={() => { setFormData({}); setFormMode("new"); }}
          style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", padding: "0.75rem 1.5rem", borderRadius: "9999px", background: "#39ff14", color: "#000", fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "0.9rem", textTransform: "uppercase", cursor: "pointer", border: "none", boxShadow: "0 0 18px rgba(57,255,20,0.3)", transition: "all 0.2s" }}
          onMouseEnter={(e) => (e.currentTarget as HTMLElement).style.background = "#2ecc10"}
          onMouseLeave={(e) => (e.currentTarget as HTMLElement).style.background = "#39ff14"}>
          <Plus size={16} /> Add Item
        </button>
      </div>

      {/* Filters */}
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "1.25rem" }}>
        {allCats.map((cat) => {
          const active = catFilter === cat;
          return (
            <button key={cat} onClick={() => setCatFilter(cat)}
              style={{ padding: "0.4rem 0.875rem", borderRadius: "9999px", fontSize: "0.78rem", fontFamily: "var(--font-display)", fontWeight: 700, cursor: "pointer", border: active ? "1px solid #39ff14" : "1px solid var(--border)", background: active ? "#39ff14" : "var(--bg-card)", color: active ? "#000" : "var(--text-secondary)", transition: "all 0.15s", whiteSpace: "nowrap" }}
              onMouseEnter={(e) => { if (!active) { (e.currentTarget as HTMLElement).style.borderColor = "var(--border-strong)"; (e.currentTarget as HTMLElement).style.color = "var(--text-primary)"; }}}
              onMouseLeave={(e) => { if (!active) { (e.currentTarget as HTMLElement).style.borderColor = "var(--border)"; (e.currentTarget as HTMLElement).style.color = "var(--text-secondary)"; }}}>
              {cat}
            </button>
          );
        })}
      </div>

      {/* Search */}
      <div style={{ position: "relative", maxWidth: "380px", marginBottom: "1.5rem" }}>
        <Search size={15} style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)", pointerEvents: "none" }} />
        <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search menu items…"
          className="input-field" style={{ paddingLeft: "2.25rem" }}
          onFocus={(e) => (e.currentTarget.style.borderColor = "#39ff14")}
          onBlur={(e)  => (e.currentTarget.style.borderColor = "var(--border)")} />
        {search && <button onClick={() => setSearch("")} style={{ position: "absolute", right: "10px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer" }}><X size={14} /></button>}
      </div>

      {/* Add/Edit form */}
      {formMode && (
        <div style={{ marginBottom: "1.5rem" }}>
          <MenuItemForm
            initial={formMode === "new" ? {} : (items.find((i) => i.id === formMode) ?? {})}
            onSave={handleSave}
            onCancel={() => setFormMode(null)}
            saving={saving}
          />
        </div>
      )}

      {/* Grid */}
      {loading ? (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "4rem", color: "var(--text-muted)" }}>
          <Loader2 size={24} style={{ animation: "spin 1s linear infinite", marginRight: "0.5rem" }} /> Loading menu…
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "1.25rem", padding: "3rem", textAlign: "center" }}>
          <div style={{ fontSize: "2.5rem", marginBottom: "0.875rem" }}>🍽️</div>
          <p style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1.1rem", color: "var(--text-primary)" }}>No items found</p>
          <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", marginTop: "4px" }}>Try a different filter or add a new item.</p>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "1rem" }}>
          {filtered.map((item) => (
            <MenuCard key={item.id} item={item}
              onEdit={() => { setFormData(item); setFormMode(item.id); }}
              onDelete={() => handleDelete(item)}
              onToggle={() => handleToggle(item)}
            />
          ))}
        </div>
      )}

      <style jsx>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
