"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Minus, Plus, Trash2, ShoppingBag, ArrowRight,
  ChevronLeft, Shield, BadgeCheck, Leaf, Flame,
} from "lucide-react";
import { useState } from "react";
import { useCartStore } from "@/store/cartStore";
import { RESTAURANT } from "@/constants/restaurant";

export default function CartPage() {
  const router      = useRouter();
  const items       = useCartStore((s) => s.items);
  const updateQty   = useCartStore((s) => s.updateQuantity);
  const removeItem  = useCartStore((s) => s.removeItem);
  const clearCart   = useCartStore((s) => s.clearCart);
  const subtotal    = useCartStore((s) => s.getSubtotal());

  const [notes,      setNotes]      = useState("");
  const [removingId, setRemovingId] = useState<string | null>(null);

  const deliveryFee = subtotal > 0 ? RESTAURANT.deliveryFee : 0;
  const taxes       = Math.round(subtotal * RESTAURANT.taxRate);
  const total       = subtotal + deliveryFee + taxes;

  const handleRemove = (id: string) => {
    setRemovingId(id);
    setTimeout(() => { removeItem(id); setRemovingId(null); }, 250);
  };

  const handleCheckout = () => {
    if (notes.trim()) sessionStorage.setItem("sgg_notes", notes.trim());
    router.push("/checkout");
  };

  // ── Empty ─────────────────────────────────────────────────────────────────
  if (items.length === 0) {
    return (
      <div style={{ background: "var(--bg)", minHeight: "80vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem 1rem" }}>
        <div style={{ textAlign: "center", maxWidth: "360px" }}>
          <div style={{ fontSize: "5rem", marginBottom: "1.5rem" }}>🛒</div>
          <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "2rem", textTransform: "uppercase", color: "var(--text-primary)", marginBottom: "0.75rem" }}>
            Your cart is empty
          </h2>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.95rem", marginBottom: "2rem", lineHeight: 1.6 }}>
            Head over to our menu and pick your favourites!
          </p>
          <Link href="/menu" className="btn-accent" style={{ fontSize: "1rem", padding: "0.875rem 2rem" }}>
            <ShoppingBag size={16} /> Browse Menu
          </Link>
        </div>
      </div>
    );
  }

  // ── Filled ────────────────────────────────────────────────────────────────
  return (
    <div style={{ background: "var(--bg)", minHeight: "100vh", paddingBottom: "4rem" }}>
      {/* Header */}
      <div style={{ background: "var(--bg-surface)", borderBottom: "1px solid var(--border)", padding: "1.5rem 1rem" }}>
        <div className="container-max" style={{ padding: "0 1rem" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem" }}>
            <div>
              <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "clamp(1.75rem,6vw,2.5rem)", textTransform: "uppercase", color: "var(--text-primary)", lineHeight: 1 }}>
                Your Selection
              </h1>
              <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem", marginTop: "4px" }}>
                {items.reduce((s, i) => s + i.quantity, 0)} item{items.reduce((s, i) => s + i.quantity, 0) !== 1 ? "s" : ""} selected
              </p>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              <Link href="/menu"
                style={{ display: "inline-flex", alignItems: "center", gap: "5px", fontSize: "0.875rem", color: "var(--text-secondary)", textDecoration: "none", transition: "color 0.2s" }}
                onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.color = "#39ff14")}
                onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.color = "var(--text-secondary)")}>
                <ChevronLeft size={14} /> Continue Shopping
              </Link>
              <button onClick={() => clearCart()}
                style={{ fontSize: "0.8rem", color: "#f87171", background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: "9999px", padding: "0.35rem 0.875rem", cursor: "pointer", transition: "all 0.2s" }}>
                Clear All
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── RESPONSIVE GRID ──
           Mobile: single column (items → cooking notes → summary)
           Desktop ≥ 768px: left (items + notes) | right sticky (summary) */}
      <div className="container-max cart-grid" style={{ padding: "1.5rem 1rem", display: "grid", gridTemplateColumns: "1fr", gap: "1.25rem", alignItems: "start" }}>

        {/* Left: Cart items */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {items.map((item) => (
            <div key={item.id}
              style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "1.25rem", padding: "1rem", display: "flex", alignItems: "center", gap: "1rem", transition: "opacity 0.25s, transform 0.25s", opacity: removingId === item.id ? 0 : 1, transform: removingId === item.id ? "translateX(20px)" : "translateX(0)" }}>
              {/* Image */}
              <div style={{ width: "72px", height: "72px", borderRadius: "0.75rem", overflow: "hidden", flexShrink: 0, background: "var(--bg-card-hover)", position: "relative" }}>
                {item.imageUrl ? (
                  <Image src={item.imageUrl} alt={item.name} fill className="object-cover" sizes="72px" />
                ) : (
                  <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.75rem" }}>🍛</div>
                )}
              </div>
              {/* Info */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "4px" }}>
                  {item.isVeg ? (
                    <span className="badge-veg" style={{ fontSize: "0.6rem" }}><Leaf size={8} /> VEG</span>
                  ) : (
                    <span className="badge-nonveg" style={{ fontSize: "0.6rem" }}><Flame size={8} /> NON-VEG</span>
                  )}
                </div>
                <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "1rem", color: "var(--text-primary)", lineHeight: 1.2, marginBottom: "2px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {item.name}
                </h3>
                <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "1rem", color: "var(--text-primary)" }}>₹{item.price}</p>
              </div>
              {/* Qty controls */}
              <div style={{ display: "inline-flex", alignItems: "center", background: "var(--bg-surface)", border: "1px solid var(--border)", borderRadius: "9999px", overflow: "hidden", flexShrink: 0 }}>
                <button onClick={() => handleRemove(item.id)}
                  style={{ width: "32px", height: "32px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", border: "none", background: "transparent", color: item.quantity === 1 ? "#f87171" : "var(--text-secondary)", transition: "background 0.15s" }}
                  onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.background = "var(--bg-card-hover)")}
                  onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.background = "transparent")}>
                  {item.quantity === 1 ? <Trash2 size={13} /> : <Minus size={13} />}
                </button>
                <span style={{ minWidth: "26px", textAlign: "center", fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1rem", color: "var(--text-primary)" }}>{item.quantity}</span>
                <button onClick={() => updateQty(item.id, item.quantity + 1)}
                  style={{ width: "32px", height: "32px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", border: "none", background: "transparent", color: "var(--text-secondary)", transition: "background 0.15s" }}
                  onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.background = "var(--bg-card-hover)")}
                  onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.background = "transparent")}>
                  <Plus size={13} />
                </button>
              </div>
              {/* Line total */}
              <div style={{ minWidth: "60px", textAlign: "right", fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1rem", color: "var(--text-primary)", flexShrink: 0 }}>
                ₹{(item.price * item.quantity).toLocaleString("en-IN")}
              </div>
            </div>
          ))}

          {/* Cooking Instructions */}
          <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "1.25rem", padding: "1.25rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.75rem" }}>
              <span style={{ fontSize: "1rem" }}>📝</span>
              <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "1rem", color: "var(--text-primary)" }}>Cooking Instructions</h3>
            </div>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="E.g. Make it extra spicy, less oil, no onion…"
              rows={3}
              className="input-field"
              style={{ resize: "vertical", minHeight: "80px", fontSize: "0.875rem" }}
            />
          </div>
        </div>

        {/* Right: Order Summary */}
        <div className="cart-summary-col" style={{ position: "static" }}>
          <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "1.5rem", padding: "1.5rem" }}>
            <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1.4rem", color: "var(--text-primary)", marginBottom: "1.25rem" }}>Order Summary</h2>

            {/* Totals */}
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginBottom: "1rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.9rem" }}>
                <span style={{ color: "var(--text-secondary)" }}>Subtotal</span>
                <span style={{ color: "var(--text-primary)", fontWeight: 600 }}>₹{subtotal.toLocaleString("en-IN")}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.9rem" }}>
                <span style={{ color: "var(--text-secondary)" }}>Delivery Fee</span>
                <span style={{ color: "#facc15", fontWeight: 600 }}>₹{deliveryFee}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.9rem" }}>
                <span style={{ color: "var(--text-secondary)" }}>Taxes &amp; Charges</span>
                <span style={{ color: "var(--text-primary)", fontWeight: 600 }}>₹{taxes}</span>
              </div>
            </div>

            <div style={{ height: "1px", background: "var(--border)", margin: "1rem 0" }} />

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
              <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1.2rem", color: "var(--text-primary)" }}>Total</span>
              <span style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "1.75rem", color: "#39ff14" }}>₹{total.toLocaleString("en-IN")}</span>
            </div>

            {/* COD note */}
            <div style={{ display: "flex", alignItems: "flex-start", gap: "0.625rem", padding: "0.875rem", background: "rgba(250,204,21,0.07)", border: "1px solid rgba(250,204,21,0.2)", borderRadius: "0.875rem", marginBottom: "1.25rem" }}>
              <span style={{ fontSize: "1rem", flexShrink: 0, marginTop: "1px" }}>💵</span>
              <p style={{ fontSize: "0.8rem", color: "#fbbf24", lineHeight: 1.5, fontWeight: 500 }}>
                We ONLY accept Cash on Delivery (COD). No online payment needed.
              </p>
            </div>

            {/* Checkout button */}
            <button onClick={handleCheckout}
              style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem", padding: "1rem", background: "#39ff14", color: "#000", fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "1.1rem", letterSpacing: "0.05em", textTransform: "uppercase", borderRadius: "9999px", cursor: "pointer", border: "none", boxShadow: "0 0 20px rgba(57,255,20,0.3)", transition: "all 0.2s" }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "#2ecc10"; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = "#39ff14"; }}>
              Proceed to Checkout <ArrowRight size={18} />
            </button>

            <p style={{ textAlign: "center", fontSize: "0.7rem", color: "var(--text-muted)", letterSpacing: "0.1em", textTransform: "uppercase", marginTop: "0.875rem", display: "flex", alignItems: "center", justifyContent: "center", gap: "5px" }}>
              <Shield size={11} /> Secure Order Processing
            </p>
          </div>

          {/* Quality badge */}
          <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "1.25rem", padding: "1rem 1.25rem", display: "flex", alignItems: "center", gap: "0.875rem", marginTop: "1rem" }}>
            <div style={{ width: "40px", height: "40px", borderRadius: "50%", background: "rgba(57,255,20,0.1)", border: "1px solid rgba(57,255,20,0.25)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <BadgeCheck size={18} style={{ color: "#39ff14" }} />
            </div>
            <div>
              <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "0.95rem", color: "var(--text-primary)" }}>Quality Guaranteed</p>
              <p style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>Prepared fresh for every order</p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Responsive CSS ── */}
      <style jsx>{`
        /* Mobile default: single column, summary below */
        .cart-grid {
          grid-template-columns: 1fr !important;
        }
        .cart-summary-col {
          position: static !important;
        }
        /* Tablet/Desktop ≥ 768px: two column with sticky summary */
        @media (min-width: 768px) {
          .cart-grid {
            grid-template-columns: minmax(0, 1fr) 360px !important;
          }
          .cart-summary-col {
            position: sticky !important;
            top: 5rem !important;
          }
        }
      `}</style>
    </div>
  );
}
