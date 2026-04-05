"use client";

import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { useCartStore } from "@/store/cartStore";

export function FloatingCart() {
  const totalItems = useCartStore((s) => s.getTotalItems());
  const subtotal = useCartStore((s) => s.getSubtotal());

  if (totalItems === 0) return null;

  return (
    <Link
      href="/cart"
      style={{
        position: "fixed",
        bottom: "1.5rem",
        right: "1.5rem",
        zIndex: 50,
        display: "inline-flex",
        alignItems: "center",
        gap: "0.75rem",
        background: "#39ff14",
        color: "#000",
        padding: "0.75rem 1.25rem",
        borderRadius: "9999px",
        boxShadow: "0 0 24px rgba(57,255,20,0.4), 0 8px 24px rgba(0,0,0,0.3)",
        textDecoration: "none",
        animation: "floatIn 0.3s ease-out",
        transition: "transform 0.2s, box-shadow 0.2s",
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLElement).style.transform = "scale(1.05)";
        (e.currentTarget as HTMLElement).style.boxShadow =
          "0 0 32px rgba(57,255,20,0.5), 0 12px 28px rgba(0,0,0,0.3)";
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLElement).style.transform = "scale(1)";
        (e.currentTarget as HTMLElement).style.boxShadow =
          "0 0 24px rgba(57,255,20,0.4), 0 8px 24px rgba(0,0,0,0.3)";
      }}
    >
      <div style={{ position: "relative" }}>
        <ShoppingCart size={20} />
        <span
          style={{
            position: "absolute",
            top: "-8px",
            right: "-8px",
            width: "18px",
            height: "18px",
            borderRadius: "50%",
            background: "#000",
            color: "#39ff14",
            fontSize: "0.6rem",
            fontWeight: 900,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            border: "1.5px solid #39ff14",
          }}
        >
          {totalItems > 9 ? "9+" : totalItems}
        </span>
      </div>
      <div>
        <div
          style={{
            fontFamily: "var(--font-display)",
            fontWeight: 900,
            fontSize: "0.95rem",
            letterSpacing: "0.05em",
            lineHeight: 1,
          }}
        >
          View Cart
        </div>
        <div
          style={{
            fontSize: "0.7rem",
            fontWeight: 600,
            opacity: 0.7,
            lineHeight: 1,
            marginTop: "2px",
          }}
        >
          ₹{subtotal.toLocaleString("en-IN")}
        </div>
      </div>
    </Link>
  );
}
