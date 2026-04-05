"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { Loader2, Menu } from "lucide-react";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [checking,    setChecking]    = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!isAdminAuthenticated()) {
      router.replace("/sgg-kitchen-portal");
    } else {
      setChecking(false);
    }
  }, [router]);

  if (checking) {
    return (
      <div style={{ minHeight: "100vh", background: "var(--bg)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Loader2 size={28} style={{ color: "#39ff14", animation: "spin 1s linear infinite" }} />
        <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
      </div>
    );
  }

  return (
    <>
      {/*
        KEY FIX: The outer wrapper is the viewport — overflow: hidden prevents
        the page from scrolling horizontally when sidebar opens on mobile.
        The sidebar uses position:sticky + height:100vh so it never moves.
        The main content scrolls independently via overflow-y:auto.
      */}
      <div style={{
        display: "flex",
        height: "100vh",          // exactly viewport height
        overflow: "hidden",       // prevent outer scroll
        background: "var(--bg)",
        color: "var(--text-primary)",
      }}>

        {/* ── Desktop: always-visible sticky sidebar ── */}
        <div className="admin-sidebar-desktop" style={{ flexShrink: 0 }}>
          <AdminSidebar onClose={() => {}} />
        </div>

        {/* ── Mobile: slide-in drawer ── */}
        {sidebarOpen && (
          <div
            style={{ position: "fixed", inset: 0, zIndex: 40, background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" }}
            onClick={() => setSidebarOpen(false)}
          />
        )}
        <div
          className="admin-sidebar-mobile"
          style={{
            position: "fixed", top: 0, left: 0, height: "100vh",
            zIndex: 50,
            transform: sidebarOpen ? "translateX(0)" : "translateX(-100%)",
            transition: "transform 0.3s ease",
          }}
        >
          <AdminSidebar onClose={() => setSidebarOpen(false)} />
        </div>

        {/* ── Main content — scrolls independently ── */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0, overflow: "hidden" }}>

          {/* Mobile topbar */}
          <div className="admin-mobile-topbar" style={{
            display: "none", alignItems: "center", justifyContent: "space-between",
            padding: "0.875rem 1rem",
            background: "var(--bg-surface)",
            borderBottom: "1px solid var(--border)",
            flexShrink: 0,
          }}>
            <button
              onClick={() => setSidebarOpen(true)}
              style={{ width: "36px", height: "36px", borderRadius: "0.625rem", background: "var(--bg-card)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "var(--text-secondary)" }}
            >
              <Menu size={18} />
            </button>
            <span style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "1rem", color: "#39ff14" }}>Admin Panel</span>
            <div style={{ width: "36px" }} />
          </div>

          {/* Scrollable page content — no Footer here */}
          <main style={{ flex: 1, overflowY: "auto", minWidth: 0 }}>
            {children}
          </main>
        </div>
      </div>

      <style>{`
        @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
        @media (min-width: 768px) {
          .admin-sidebar-desktop { display: block !important; }
          .admin-sidebar-mobile  { display: none !important; }
          .admin-mobile-topbar   { display: none !important; }
        }
        @media (max-width: 767px) {
          .admin-sidebar-desktop { display: none !important; }
          .admin-sidebar-mobile  { display: block; }
          .admin-mobile-topbar   { display: flex !important; }
        }
      `}</style>
    </>
  );
}
