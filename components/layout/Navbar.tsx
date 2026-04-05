"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShoppingCart, Menu, X } from "lucide-react";
import { useState, useEffect } from "react";
import { useCartStore } from "@/store/cartStore";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

const NAV_LINKS = [
  { href: "/",      label: "Home"        },
  { href: "/menu",  label: "Menu"        },
  { href: "/track", label: "Track Order" },
];

export function Navbar() {
  const pathname   = usePathname();
  const totalItems = useCartStore((s) => s.getTotalItems());
  const [scrolled,    setScrolled]    = useState(false);
  const [mobileOpen,  setMobileOpen]  = useState(false);

  // ⚠️ FIX for hydration error:
  // Cart count comes from localStorage (via Zustand persist).
  // On the server it's always 0; on the client it may be >0.
  // This mismatch causes React to throw a hydration error because the
  // badge <span> exists in client HTML but not in server HTML.
  // Solution: only render the badge after the component mounts (client-only).
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Hide navbar on admin routes
  const isAdmin = pathname?.startsWith("/admin") || pathname?.includes("kitchen-portal");
  if (isAdmin) return null;

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Safe cart count — 0 until mounted (avoids SSR mismatch)
  const cartCount = mounted ? totalItems : 0;

  return (
    <>
      <header
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          zIndex: 50,
          transition: "all 0.3s",
          background: scrolled ? "var(--bg)" : "transparent",
          backdropFilter: scrolled ? "blur(12px)" : "none",
          borderBottom: scrolled ? "1px solid var(--border)" : "none",
          boxShadow: scrolled ? "var(--shadow)" : "none",
        }}
      >
        <div style={{ maxWidth: "80rem", margin: "0 auto", padding: "0 1rem" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: "64px" }}>

            {/* Logo */}
            <Link
              href="/"
              style={{
                fontFamily: "var(--font-display)",
                fontSize: "1.2rem",
                fontWeight: 900,
                letterSpacing: "0.02em",
                color: "#39ff14",
                textDecoration: "none",
                transition: "opacity 0.2s",
              }}
              onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.opacity = "0.8")}
              onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.opacity = "1")}
            >
              Swaad Garma Garam
            </Link>

            {/* Desktop nav */}
            <nav style={{ display: "flex", alignItems: "center", gap: "4px" }} className="hidden-mobile">
              {NAV_LINKS.map((link) => {
                const isActive = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    style={{
                      padding: "0.5rem 1rem",
                      borderRadius: "0.5rem",
                      fontFamily: "var(--font-body)",
                      fontWeight: 500,
                      fontSize: "0.9rem",
                      textDecoration: "none",
                      color: isActive ? "#39ff14" : "var(--text-secondary)",
                      transition: "color 0.2s",
                      position: "relative",
                    }}
                    onMouseEnter={(e) => { if (!isActive) (e.currentTarget as HTMLElement).style.color = "var(--text-primary)"; }}
                    onMouseLeave={(e) => { if (!isActive) (e.currentTarget as HTMLElement).style.color = "var(--text-secondary)"; }}
                  >
                    {link.label}
                    {isActive && (
                      <span style={{ display: "block", height: "2px", background: "#39ff14", borderRadius: "9999px", marginTop: "2px" }} />
                    )}
                  </Link>
                );
              })}
            </nav>

            {/* Right actions */}
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <ThemeToggle />

              {/* Cart button — desktop */}
              <Link
                href="/cart"
                style={{
                  position: "relative",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.375rem",
                  background: "#39ff14",
                  color: "#000",
                  fontFamily: "var(--font-display)",
                  fontWeight: 700,
                  fontSize: "0.875rem",
                  letterSpacing: "0.05em",
                  padding: "0.5rem 1.125rem",
                  borderRadius: "9999px",
                  textDecoration: "none",
                  boxShadow: "0 0 10px rgba(57,255,20,0.15)",
                  transition: "all 0.2s",
                }}
                className="hidden-mobile"
                onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "#2ecc10"; (e.currentTarget as HTMLElement).style.boxShadow = "0 0 20px rgba(57,255,20,0.3)"; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = "#39ff14"; (e.currentTarget as HTMLElement).style.boxShadow = "0 0 10px rgba(57,255,20,0.15)"; }}
              >
                <ShoppingCart size={15} />
                Cart
                {/* Only render badge after mount to avoid hydration mismatch */}
                {mounted && cartCount > 0 && (
                  <span
                    style={{
                      position: "absolute",
                      top: "-6px",
                      right: "-6px",
                      width: "20px",
                      height: "20px",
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
                    {cartCount > 9 ? "9+" : cartCount}
                  </span>
                )}
              </Link>

              {/* Mobile cart icon */}
              <Link
                href="/cart"
                style={{
                  position: "relative",
                  width: "36px",
                  height: "36px",
                  borderRadius: "50%",
                  background: "#39ff14",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  textDecoration: "none",
                }}
                className="show-mobile"
              >
                <ShoppingCart size={15} style={{ color: "#000" }} />
                {mounted && cartCount > 0 && (
                  <span
                    style={{
                      position: "absolute",
                      top: "-3px",
                      right: "-3px",
                      width: "16px",
                      height: "16px",
                      borderRadius: "50%",
                      background: "#000",
                      color: "#39ff14",
                      fontSize: "0.55rem",
                      fontWeight: 900,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      border: "1px solid #39ff14",
                    }}
                  >
                    {cartCount}
                  </span>
                )}
              </Link>

              {/* Mobile menu toggle */}
              <button
                style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: "50%",
                  background: "var(--bg-card)",
                  border: "1px solid var(--border)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  color: "var(--text-secondary)",
                }}
                className="show-mobile"
                onClick={() => setMobileOpen(!mobileOpen)}
                aria-label="Toggle menu"
              >
                {mobileOpen ? <X size={16} /> : <Menu size={16} />}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile menu */}
      {mobileOpen && (
        <div style={{ position: "fixed", inset: 0, zIndex: 40 }}>
          <div
            style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" }}
            onClick={() => setMobileOpen(false)}
          />
          <div style={{ position: "absolute", top: "64px", left: 0, right: 0, background: "var(--bg-surface)", borderBottom: "1px solid var(--border)", padding: "0.75rem", animation: "slideDown 0.2s ease-out" }}>
            <nav style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
              {NAV_LINKS.map((link) => {
                const isActive = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    style={{
                      padding: "0.75rem 1rem",
                      borderRadius: "0.75rem",
                      fontFamily: "var(--font-body)",
                      fontWeight: 500,
                      fontSize: "0.9rem",
                      textDecoration: "none",
                      background: isActive ? "rgba(57,255,20,0.1)" : "transparent",
                      color: isActive ? "#39ff14" : "var(--text-secondary)",
                      transition: "all 0.15s",
                    }}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* Height spacer */}
      <div style={{ height: "64px" }} />

      <style>{`
        @media (min-width: 768px) { .show-mobile { display: none !important; } }
        @media (max-width: 767px) { .hidden-mobile { display: none !important; } }
        @keyframes slideDown { from { opacity: 0; transform: translateY(-8px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </>
  );
}
