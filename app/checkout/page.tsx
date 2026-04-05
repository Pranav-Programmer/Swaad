"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  User, Phone, Mail, AlertTriangle, ShieldCheck,
  Wallet, Loader2, ChevronLeft, Home,
} from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useCartStore } from "@/store/cartStore";
import { RESTAURANT } from "@/constants/restaurant";
import { placeOrder } from "@/lib/orders";
import { useKitchenStatus } from "@/hooks/useKitchenStatus";
import { KitchenClosedBlock, KitchenClosedBanner } from "@/components/ui/KitchenClosedBanner";
import { DeliveryMapPicker, type DeliveryLocation } from "@/components/ui/DeliveryMapPicker";
import { DeliveryAddress } from "@/types";
import toast from "react-hot-toast";

// ─── Validators ───────────────────────────────────────────────────────────────

function validatePhone(p: string) {
  const d = p.replace(/\D/g, "");
  return d.length === 10 && /^[6-9]/.test(d);
}
function validateEmail(e: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
}
function checkRateLimit(phone: string): { ok: boolean; wait?: number } {
  const key    = "sgg_rl";
  const raw    = localStorage.getItem(key);
  const data: Record<string, { count: number; first: number }> = raw ? JSON.parse(raw) : {};
  const now    = Date.now();
  const window = 10 * 60 * 1000;
  const entry  = data[phone];
  if (!entry || now - entry.first > window) {
    data[phone] = { count: 1, first: now };
    localStorage.setItem(key, JSON.stringify(data));
    return { ok: true };
  }
  if (entry.count >= 3) return { ok: false, wait: Math.ceil((window - (now - entry.first)) / 60000) };
  entry.count++;
  localStorage.setItem(key, JSON.stringify(data));
  return { ok: true };
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function CheckoutPage() {
  const router     = useRouter();
  const items      = useCartStore((s) => s.items);
  const subtotal   = useCartStore((s) => s.getSubtotal());
  const clearCart  = useCartStore((s) => s.clearCart);
  const { canOrder, isClosed, loading: statusLoading } = useKitchenStatus();

  const deliveryFee = subtotal > 0 ? RESTAURANT.deliveryFee : 0;
  const taxes       = Math.round(subtotal * RESTAURANT.taxRate);
  const total       = subtotal + deliveryFee + taxes;

  // Form fields
  const [form,    setForm]    = useState({ name: "", phone: "", email: "" });
  const [errors,  setErrors]  = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [notes,   setNotes]   = useState("");

  // Delivery address
  const [deliveryLoc,  setDeliveryLoc]  = useState<DeliveryLocation | null>(null);
  const [addressLine,  setAddressLine]  = useState("");   // flat/floor/building
  const [addrLineErr,  setAddrLineErr]  = useState("");

  const submitted = useRef(false);

  // Restore cooking notes from cart
  useEffect(() => {
    const saved = sessionStorage.getItem("sgg_notes");
    if (saved) setNotes(saved);
  }, []);

  // Redirect if cart empty
  useEffect(() => {
    if (items.length === 0 && !submitted.current) router.replace("/menu");
  }, [items, router]);

  // ── Validation ──────────────────────────────────────────────────────────────

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (!form.name.trim() || form.name.trim().length < 2)
      e.name = "Please enter your full name";
    if (!validatePhone(form.phone))
      e.phone = "Enter a valid 10-digit Indian mobile number";
    if (!validateEmail(form.email))
      e.email = "Enter a valid email address";
    if (!deliveryLoc)
      e.deliveryLoc = "Please select your delivery location on the map";
    if (!addressLine.trim() || addressLine.trim().length < 5)
      e.addressLine = "Enter your building name, floor and flat/house number";

    setErrors(e);
    if (!addressLine.trim() || addressLine.trim().length < 5)
      setAddrLineErr("Enter your building name, floor and flat/house number");
    else
      setAddrLineErr("");

    return Object.keys(e).length === 0;
  };

  // ── Submit ──────────────────────────────────────────────────────────────────

  const handleSubmit = async () => {
    if (isClosed) {
      toast.error("Kitchen is closed. Orders cannot be placed right now.");
      return;
    }
    if (!validate() || loading) return;

    const rl = checkRateLimit(form.phone.replace(/\D/g, ""));
    if (!rl.ok) {
      toast.error(`Too many orders. Try again in ${rl.wait} min(s).`);
      return;
    }

    // Build full delivery address object
    const deliveryAddress: DeliveryAddress = {
      lat:         deliveryLoc!.lat,
      lng:         deliveryLoc!.lng,
      mapAddress:  deliveryLoc!.address,
      mapsLink:    deliveryLoc!.mapsLink,
      distanceM:   deliveryLoc!.distanceM,
      addressLine: addressLine.trim(),
    };

    setLoading(true);
    submitted.current = true;

    try {
      const orderId = await placeOrder({
        customerName:    form.name,
        phone:           form.phone,
        email:           form.email,
        deliveryAddress,
        items,
        subtotal,
        deliveryFee,
        taxes,
        totalAmount:     total,
        notes,
      });

      clearCart();
      sessionStorage.removeItem("sgg_notes");
      router.push(`/order-success?id=${orderId}`);
    } catch (err) {
      console.error(err);
      toast.error("Failed to place order. Please try again.");
      submitted.current = false;
    } finally {
      setLoading(false);
    }
  };

  const set = (field: string, val: string) => {
    setForm((f) => ({ ...f, [field]: val }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: "" }));
  };

  if (items.length === 0) return null;

  // Full block if kitchen closed
  if (!statusLoading && isClosed) {
    return (
      <div style={{ background: "var(--bg)", minHeight: "100vh" }}>
        <KitchenClosedBlock />
      </div>
    );
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <div style={{ background: "var(--bg)", minHeight: "100vh", paddingBottom: "4rem" }}>

      {/* Page header */}
      <div style={{ background: "var(--bg-surface)", borderBottom: "1px solid var(--border)", padding: "2rem 1rem 1.5rem" }}>
        <div className="container-max" style={{ padding: "0 1rem" }}>
          <Link
            href="/cart"
            style={{ display: "inline-flex", alignItems: "center", gap: "5px", fontSize: "0.85rem", color: "var(--text-secondary)", textDecoration: "none", marginBottom: "0.75rem", transition: "color 0.2s" }}
            onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.color = "#39ff14")}
            onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.color = "var(--text-secondary)")}
          >
            <ChevronLeft size={14} /> Back to Cart
          </Link>
          <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "clamp(2.2rem,7vw,3.5rem)", textTransform: "uppercase", color: "var(--text-primary)", lineHeight: 1 }}>
            Checkout
          </h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.75rem", letterSpacing: "0.1em", textTransform: "uppercase", marginTop: "6px" }}>
            Complete your order details below
          </p>
        </div>
      </div>

      {/* Two-column layout */}
      <div
        className="container-max checkout-grid"
        style={{ padding: "2rem 1rem", display: "grid", gridTemplateColumns: "1fr 380px", gap: "1.5rem", alignItems: "start" }}
      >

        {/* ── Left: Form ── */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>

          {/* Kitchen busy banner */}
          <KitchenClosedBanner />

          {/* ── Customer details card ── */}
          <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "1.5rem", padding: "1.75rem" }}>
            <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1.2rem", color: "var(--text-primary)", marginBottom: "1.5rem" }}>
              Your Details
            </h2>

            {/* Name */}
            <div style={{ marginBottom: "1.25rem" }}>
              <label style={{ display: "block", fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.5rem" }}>
                Full Name
              </label>
              <div style={{ position: "relative" }}>
                <User size={15} style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)", pointerEvents: "none" }} />
                <input type="text" value={form.name} onChange={(e) => set("name", e.target.value)}
                  placeholder="Enter your name" className="input-field"
                  style={{ paddingLeft: "2.5rem", borderColor: errors.name ? "#f87171" : undefined }}
                  autoComplete="name" />
              </div>
              {errors.name && <p style={{ fontSize: "0.78rem", color: "#f87171", marginTop: "5px" }}>{errors.name}</p>}
            </div>

            {/* Phone + Email */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.5rem" }}>Phone Number</label>
                <div style={{ position: "relative" }}>
                  <Phone size={15} style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)", pointerEvents: "none" }} />
                  <input type="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)}
                    placeholder="+91 00000 00000" className="input-field"
                    style={{ paddingLeft: "2.5rem", borderColor: errors.phone ? "#f87171" : undefined }}
                    maxLength={13} autoComplete="tel" />
                </div>
                {errors.phone && <p style={{ fontSize: "0.75rem", color: "#f87171", marginTop: "5px" }}>{errors.phone}</p>}
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.5rem" }}>Email Address</label>
                <div style={{ position: "relative" }}>
                  <Mail size={15} style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)", pointerEvents: "none" }} />
                  <input type="email" value={form.email} onChange={(e) => set("email", e.target.value)}
                    placeholder="hello@example.com" className="input-field"
                    style={{ paddingLeft: "2.5rem", borderColor: errors.email ? "#f87171" : undefined }}
                    autoComplete="email" />
                </div>
                {errors.email && <p style={{ fontSize: "0.75rem", color: "#f87171", marginTop: "5px" }}>{errors.email}</p>}
              </div>
            </div>
          </div>

          {/* ── Delivery Address card ── */}
          <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "1.5rem", padding: "1.75rem" }}>
            <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1.2rem", color: "var(--text-primary)", marginBottom: "0.375rem" }}>
              Delivery Address
            </h2>
            <p style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginBottom: "1.25rem" }}>
              We deliver within a 1 km radius of the restaurant.
            </p>

            {/* Map picker */}
            <div style={{ marginBottom: "1.25rem" }}>
              <DeliveryMapPicker
                value={deliveryLoc}
                onChange={(loc) => {
                  setDeliveryLoc(loc);
                  if (errors.deliveryLoc) setErrors((e) => ({ ...e, deliveryLoc: "" }));
                }}
                error={errors.deliveryLoc}
              />
            </div>

            {/* Address line — building, floor, flat */}
            <div>
              <label style={{ display: "block", fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.5rem" }}>
                Flat / Floor / Building Name <span style={{ color: "#f87171" }}>*</span>
              </label>
              <div style={{ position: "relative" }}>
                <Home size={15} style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)", pointerEvents: "none" }} />
                <input
                  type="text"
                  value={addressLine}
                  onChange={(e) => {
                    setAddressLine(e.target.value);
                    if (addrLineErr && e.target.value.trim().length >= 5) setAddrLineErr("");
                  }}
                  placeholder="e.g. Flat 3B, 2nd Floor, Sunshine Apartments"
                  className="input-field"
                  style={{ paddingLeft: "2.5rem", borderColor: addrLineErr ? "#f87171" : undefined }}
                  autoComplete="address-line2"
                />
              </div>
              {addrLineErr && <p style={{ fontSize: "0.75rem", color: "#f87171", marginTop: "5px" }}>{addrLineErr}</p>}
              <p style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginTop: "6px" }}>
                Include building name, floor number and flat/house number
              </p>
            </div>
          </div>

          {/* ── Payment card ── */}
          <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "1.5rem", padding: "1.75rem" }}>
            <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1.2rem", color: "var(--text-primary)", marginBottom: "1.25rem" }}>
              Payment Method
            </h2>
            <div style={{ display: "flex", alignItems: "center", gap: "1rem", padding: "1rem 1.25rem", background: "rgba(57,255,20,0.06)", border: "1px solid rgba(57,255,20,0.25)", borderRadius: "1rem" }}>
              <div style={{ width: "44px", height: "44px", borderRadius: "12px", background: "rgba(57,255,20,0.12)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Wallet size={20} style={{ color: "#39ff14" }} />
              </div>
              <div style={{ flex: 1 }}>
                <p style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1.05rem", color: "var(--text-primary)" }}>Cash on Delivery (COD)</p>
                <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>Pay when your order arrives.</p>
              </div>
              <div style={{ width: "22px", height: "22px", borderRadius: "50%", background: "#39ff14", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <svg width="12" height="9" viewBox="0 0 12 9" fill="none"><path d="M1 4L4.5 7.5L11 1" stroke="#000" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginTop: "1rem", padding: "0.875rem 1rem", background: "rgba(234,179,8,0.07)", border: "1px solid rgba(234,179,8,0.2)", borderRadius: "0.875rem" }}>
              <AlertTriangle size={16} style={{ color: "#facc15", flexShrink: 0 }} />
              <p style={{ fontSize: "0.8rem", color: "#fbbf24", fontWeight: 500, lineHeight: 1.4 }}>
                Please keep exact cash ready for a contactless delivery experience.
              </p>
            </div>
          </div>
        </div>

        {/* ── Right: Order Summary ── */}
        <div style={{ position: "sticky", top: "5rem" }}>
          <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "1.5rem", padding: "1.5rem" }}>
            <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1.3rem", color: "var(--text-primary)", marginBottom: "1.25rem" }}>
              Order Summary
            </h2>

            {/* Items */}
            <div style={{ display: "flex", flexDirection: "column", gap: "0.875rem", marginBottom: "1.25rem", maxHeight: "260px", overflowY: "auto", paddingRight: "4px" }}>
              {items.map((item) => (
                <div key={item.id} style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                  <div style={{ width: "48px", height: "48px", borderRadius: "0.5rem", overflow: "hidden", flexShrink: 0, background: "var(--bg-card-hover)", position: "relative" }}>
                    {item.imageUrl
                      ? <Image src={item.imageUrl} alt={item.name} fill className="object-cover" sizes="48px" />
                      : <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.2rem" }}>🍛</div>}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--text-primary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.name}</p>
                    <p style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Qty: {String(item.quantity).padStart(2, "0")}</p>
                  </div>
                  <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1rem", color: "#39ff14", flexShrink: 0 }}>
                    ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                  </span>
                </div>
              ))}
            </div>

            <div style={{ height: "1px", background: "var(--border)", marginBottom: "1rem" }} />

            {/* Delivery address summary */}
            {deliveryLoc && (
              <>
                <div style={{ padding: "0.75rem", background: "rgba(57,255,20,0.04)", border: "1px solid rgba(57,255,20,0.12)", borderRadius: "0.75rem", marginBottom: "1rem" }}>
                  <p style={{ fontSize: "0.65rem", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "4px" }}>Delivering to</p>
                  {addressLine && <p style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--text-primary)", marginBottom: "2px" }}>{addressLine}</p>}
                  <p style={{ fontSize: "0.75rem", color: "var(--text-secondary)", lineHeight: 1.4 }}>{deliveryLoc.address}</p>
                  <p style={{ fontSize: "0.7rem", color: "#39ff14", marginTop: "3px" }}>📏 {deliveryLoc.distanceM}m from restaurant</p>
                </div>
                <div style={{ height: "1px", background: "var(--border)", marginBottom: "1rem" }} />
              </>
            )}

            {/* Totals */}
            <div style={{ display: "flex", flexDirection: "column", gap: "0.625rem", marginBottom: "1rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.875rem" }}>
                <span style={{ color: "var(--text-secondary)" }}>Subtotal</span>
                <span style={{ color: "var(--text-primary)", fontWeight: 600 }}>₹{subtotal.toLocaleString("en-IN")}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.875rem" }}>
                <span style={{ color: "var(--text-secondary)" }}>Delivery Fee</span>
                <span style={{ color: "#4ade80", fontWeight: 600 }}>{deliveryFee === 0 ? "FREE" : `₹${deliveryFee}`}</span>
              </div>
            </div>

            <div style={{ height: "1px", background: "var(--border)", marginBottom: "1rem" }} />

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
              <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1.2rem", color: "var(--text-primary)" }}>Total</span>
              <span style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "1.8rem", color: "#39ff14" }}>₹{total.toLocaleString("en-IN")}</span>
            </div>

            {/* Place Order */}
            <button
              onClick={handleSubmit}
              disabled={loading || isClosed}
              style={{
                width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem",
                padding: "1rem", borderRadius: "9999px", cursor: loading || isClosed ? "not-allowed" : "pointer",
                border: "none", transition: "all 0.2s",
                background: isClosed ? "#1c1c1c" : loading ? "rgba(57,255,20,0.5)" : "#39ff14",
                color: isClosed ? "#6b6b6b" : "#000",
                fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "1.1rem",
                letterSpacing: "0.05em", textTransform: "uppercase",
                boxShadow: isClosed || loading ? "none" : "0 0 20px rgba(57,255,20,0.3)",
              }}
            >
              {loading
                ? <><Loader2 size={18} style={{ animation: "spin 1s linear infinite" }} /> Placing Order…</>
                : isClosed
                ? <>🔒 Kitchen is Closed</>
                : <>Place Order <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7" /></svg></>
              }
            </button>

            <p style={{ textAlign: "center", fontSize: "0.68rem", color: "var(--text-muted)", letterSpacing: "0.1em", textTransform: "uppercase", marginTop: "0.875rem", display: "flex", alignItems: "center", justifyContent: "center", gap: "5px" }}>
              <ShieldCheck size={11} /> Secure Checkout Guaranteed
            </p>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
        @media (max-width: 768px) {
          .checkout-grid { grid-template-columns: 1fr !important; }
          .checkout-grid > div:last-child { position: static !important; }
        }
        @media (max-width: 480px) {
          .checkout-grid > div:first-child > div:nth-child(3) > div:nth-child(2) > div {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
