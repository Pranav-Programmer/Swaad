"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { isAgentAuthenticated, getAgentSession, clearAgentSession } from "@/lib/agentAuth";
import { Bike, ClipboardList, LogOut, Loader2, Menu, X, Sun, Moon } from "lucide-react";
import { useTheme } from "next-themes";
import Link from "next/link";

function AgentSidebar({ onClose }: { onClose: () => void }) {
  const pathname = usePathname();
  const router   = useRouter();
  const session  = getAgentSession();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const handleLogout = () => { clearAgentSession(); router.push("/sgg-delivery-portal"); };
  const isDark = theme === "dark";
  const NAV = [{ href: "/delivery/dashboard", label: "My Orders", icon: ClipboardList }];

  return (
    <aside style={{
      width: "200px",
      minWidth: "200px",
      height: "100vh",
      background: "var(--bg-surface)",
      borderRight: "1px solid var(--border)",
      display: "flex",
      flexDirection: "column",
      overflowY: "auto",
    }}>
      {/* Brand + close */}
      <div style={{ padding: "1.25rem 1rem 0.875rem", display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexShrink: 0 }}>
        <div>
          <p style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "0.65rem", letterSpacing: "0.2em", textTransform: "uppercase", color: "#fbbf24", marginBottom: "2px" }}>Delivery Panel</p>
          <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "0.82rem", color: "var(--text-secondary)" }}>Swaad Garma Garam</p>
        </div>
        <button onClick={onClose} className="delivery-close-btn"
          style={{ width: "28px", height: "28px", borderRadius: "0.5rem", background: "var(--bg-card)", border: "1px solid var(--border)", display: "none", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "var(--text-secondary)", flexShrink: 0 }}>
          <X size={14} />
        </button>
      </div>

      <nav style={{ padding: "0.25rem 0.75rem", flex: 1 }}>
        {NAV.map((item) => {
          const active = pathname === item.href;
          const Icon   = item.icon;
          return (
            <Link key={item.href} href={item.href} onClick={onClose}
              style={{ display: "flex", alignItems: "center", gap: "0.625rem", padding: "0.65rem 0.875rem", borderRadius: "0.625rem", marginBottom: "2px", textDecoration: "none", background: active ? "#fbbf24" : "transparent", color: active ? "#000" : "var(--text-secondary)", fontWeight: active ? 700 : 500, fontSize: "0.875rem", transition: "all 0.15s" }}
              onMouseEnter={(e) => { if (!active) { (e.currentTarget as HTMLElement).style.background = "var(--bg-card)"; (e.currentTarget as HTMLElement).style.color = "var(--text-primary)"; }}}
              onMouseLeave={(e) => { if (!active) { (e.currentTarget as HTMLElement).style.background = "transparent"; (e.currentTarget as HTMLElement).style.color = "var(--text-secondary)"; }}}>
              <Icon size={16} /> {item.label}
            </Link>
          );
        })}
      </nav>

      <div style={{ padding: "0.75rem", flexShrink: 0 }}>
        {/* Theme toggle */}
        {mounted && (
          <button onClick={() => setTheme(isDark ? "light" : "dark")}
            style={{ width: "100%", display: "flex", alignItems: "center", gap: "0.625rem", padding: "0.625rem 0.875rem", borderRadius: "0.625rem", background: "var(--bg-card)", border: "1px solid var(--border)", cursor: "pointer", color: "var(--text-secondary)", fontSize: "0.875rem", fontFamily: "var(--font-body)", transition: "all 0.15s", marginBottom: "0.5rem" }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "#fbbf24"; (e.currentTarget as HTMLElement).style.color = "#fbbf24"; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "var(--border)"; (e.currentTarget as HTMLElement).style.color = "var(--text-secondary)"; }}>
            {isDark ? <Sun size={15} /> : <Moon size={15} />}
            {isDark ? "Light Mode" : "Dark Mode"}
          </button>
        )}

        {/* Agent profile */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.625rem", padding: "0.75rem 0.875rem", background: "var(--bg-card)", borderRadius: "0.75rem", marginBottom: "0.5rem", border: "1px solid var(--border)" }}>
          <div style={{ width: "30px", height: "30px", borderRadius: "50%", background: "rgba(251,191,36,0.15)", border: "1px solid rgba(251,191,36,0.3)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <Bike size={14} style={{ color: "#fbbf24" }} />
          </div>
          <div style={{ minWidth: 0 }}>
            <p style={{ fontSize: "0.8rem", fontWeight: 700, color: "var(--text-primary)", lineHeight: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{session?.agentName ?? "Agent"}</p>
            <p style={{ fontSize: "0.68rem", color: "#fbbf24", marginTop: "2px" }}>On Duty</p>
          </div>
        </div>

        <button onClick={handleLogout}
          style={{ width: "100%", padding: "0.5rem", background: "transparent", border: "none", color: "var(--text-muted)", fontSize: "0.78rem", fontFamily: "var(--font-body)", cursor: "pointer", display: "flex", alignItems: "center", gap: "0.375rem", letterSpacing: "0.08em", textTransform: "uppercase", transition: "color 0.15s", borderRadius: "0.5rem" }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = "#f87171"; }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = "var(--text-muted)"; }}>
          <LogOut size={13} /> Logout
        </button>
      </div>

      <style>{`.delivery-close-btn { display: none; } @media (max-width: 767px) { .delivery-close-btn { display: flex !important; } }`}</style>
    </aside>
  );
}

export default function DeliveryLayout({ children }: { children: React.ReactNode }) {
  const router   = useRouter();
  const [checking,    setChecking]    = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!isAgentAuthenticated()) {
      router.replace("/sgg-delivery-portal");
    } else {
      setChecking(false);
    }
  }, [router]);

  if (checking) {
    return (
      <div style={{ minHeight: "100vh", background: "var(--bg)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Loader2 size={28} style={{ color: "#fbbf24", animation: "spin 1s linear infinite" }} />
        <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
      </div>
    );
  }

  return (
    <>
      <div style={{
        display: "flex",
        height: "100vh",
        overflow: "hidden",
        background: "var(--bg)",
        color: "var(--text-primary)",
      }}>

        {/* Desktop sticky sidebar */}
        <div className="delivery-sidebar-desktop" style={{ flexShrink: 0 }}>
          <AgentSidebar onClose={() => {}} />
        </div>

        {/* Mobile backdrop + drawer */}
        {sidebarOpen && (
          <div style={{ position: "fixed", inset: 0, zIndex: 40, background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" }} onClick={() => setSidebarOpen(false)} />
        )}
        <div className="delivery-sidebar-mobile"
          style={{ position: "fixed", top: 0, left: 0, height: "100vh", zIndex: 50, transform: sidebarOpen ? "translateX(0)" : "translateX(-100%)", transition: "transform 0.3s ease" }}>
          <AgentSidebar onClose={() => setSidebarOpen(false)} />
        </div>

        {/* Main — scrollable */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0, overflow: "hidden" }}>
          {/* Mobile topbar */}
          <div className="delivery-mobile-topbar" style={{ display: "none", alignItems: "center", justifyContent: "space-between", padding: "0.875rem 1rem", background: "var(--bg-surface)", borderBottom: "1px solid var(--border)", flexShrink: 0 }}>
            <button onClick={() => setSidebarOpen(true)} style={{ width: "36px", height: "36px", borderRadius: "0.625rem", background: "var(--bg-card)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "var(--text-secondary)" }}>
              <Menu size={18} />
            </button>
            <span style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "1rem", color: "#fbbf24" }}>Delivery Panel</span>
            <div style={{ width: "36px" }} />
          </div>

          {/* Page content — no Footer */}
          <main style={{ flex: 1, overflowY: "auto", minWidth: 0 }}>
            {children}
          </main>
        </div>
      </div>

      <style>{`
        @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
        @media (min-width: 768px) {
          .delivery-sidebar-desktop { display: block !important; }
          .delivery-sidebar-mobile  { display: none !important; }
          .delivery-mobile-topbar   { display: none !important; }
        }
        @media (max-width: 767px) {
          .delivery-sidebar-desktop { display: none !important; }
          .delivery-sidebar-mobile  { display: block; }
          .delivery-mobile-topbar   { display: flex !important; }
        }
      `}</style>
    </>
  );
}
