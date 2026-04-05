"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard, ClipboardList, UtensilsCrossed, BarChart3,
  Settings, LogOut, ChefHat, Bike, Sun, Moon, X,
} from "lucide-react";
import { useTheme } from "next-themes";
import { clearAdminSession } from "@/lib/adminAuth";
import { useEffect, useState } from "react";

const NAV = [
  { href: "/admin/dashboard", label: "Dashboard",       icon: LayoutDashboard },
  { href: "/admin/orders",    label: "Orders",          icon: ClipboardList   },
  { href: "/admin/menu",      label: "Menu Management", icon: UtensilsCrossed },
  { href: "/admin/agents",    label: "Delivery Agents", icon: Bike            },
  { href: "/admin/revenue",   label: "Revenue",         icon: BarChart3       },
];

export function AdminSidebar({ onClose }: { onClose: () => void }) {
  const pathname = usePathname();
  const router   = useRouter();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const handleLogout = () => { clearAdminSession(); router.push("/sgg-kitchen-portal"); };
  const isDark = theme === "dark";

  return (
    <aside style={{
      width: "210px",
      minWidth: "210px",
      height: "100vh",
      background: "var(--bg-surface)",
      borderRight: "1px solid var(--border)",
      display: "flex",
      flexDirection: "column",
      overflowY: "auto",           // sidebar scrolls its own content if needed
    }}>

      {/* Brand + mobile close */}
      <div style={{ padding: "1.25rem 1rem 0.875rem", display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexShrink: 0 }}>
        <div>
          <p style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "0.65rem", letterSpacing: "0.2em", textTransform: "uppercase", color: "#39ff14", marginBottom: "2px" }}>Admin Panel</p>
          <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "0.82rem", color: "var(--text-secondary)" }}>Swaad Garma Garam</p>
        </div>
        <button onClick={onClose} className="sidebar-close-btn"
          style={{ width: "28px", height: "28px", borderRadius: "0.5rem", background: "var(--bg-card)", border: "1px solid var(--border)", display: "none", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "var(--text-secondary)", flexShrink: 0 }}>
          <X size={14} />
        </button>
      </div>

      {/* Nav */}
      <nav style={{ padding: "0.25rem 0.75rem", flex: 1 }}>
        {NAV.map((item) => {
          const active = pathname === item.href;
          const Icon   = item.icon;
          return (
            <Link key={item.href} href={item.href} onClick={onClose}
              style={{ display: "flex", alignItems: "center", gap: "0.625rem", padding: "0.65rem 0.875rem", borderRadius: "0.625rem", marginBottom: "2px", textDecoration: "none", background: active ? "#39ff14" : "transparent", color: active ? "#000" : "var(--text-secondary)", fontWeight: active ? 700 : 500, fontSize: "0.875rem", transition: "all 0.15s" }}
              onMouseEnter={(e) => { if (!active) { (e.currentTarget as HTMLElement).style.background = "var(--bg-card)"; (e.currentTarget as HTMLElement).style.color = "var(--text-primary)"; }}}
              onMouseLeave={(e) => { if (!active) { (e.currentTarget as HTMLElement).style.background = "transparent"; (e.currentTarget as HTMLElement).style.color = "var(--text-secondary)"; }}}>
              <Icon size={16} /> {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Bottom */}
      <div style={{ padding: "0.75rem", flexShrink: 0 }}>

        {/* Theme toggle */}
        {mounted && (
          <button onClick={() => setTheme(isDark ? "light" : "dark")}
            style={{ width: "100%", display: "flex", alignItems: "center", gap: "0.625rem", padding: "0.625rem 0.875rem", borderRadius: "0.625rem", background: "var(--bg-card)", border: "1px solid var(--border)", cursor: "pointer", color: "var(--text-secondary)", fontSize: "0.875rem", fontFamily: "var(--font-body)", transition: "all 0.15s", marginBottom: "0.5rem" }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "#39ff14"; (e.currentTarget as HTMLElement).style.color = "#39ff14"; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "var(--border)"; (e.currentTarget as HTMLElement).style.color = "var(--text-secondary)"; }}>
            {isDark ? <Sun size={15} /> : <Moon size={15} />}
            {isDark ? "Light Mode" : "Dark Mode"}
          </button>
        )}

        {/* Settings */}
        <Link href="/admin/settings" onClick={onClose}
          style={{ display: "flex", alignItems: "center", gap: "0.625rem", padding: "0.65rem 0.875rem", borderRadius: "0.625rem", marginBottom: "2px", textDecoration: "none", color: "var(--text-secondary)", fontSize: "0.875rem", transition: "all 0.15s" }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--bg-card)"; (e.currentTarget as HTMLElement).style.color = "var(--text-primary)"; }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = "transparent"; (e.currentTarget as HTMLElement).style.color = "var(--text-secondary)"; }}>
          <Settings size={16} /> Settings
        </Link>

        {/* Profile */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.625rem", padding: "0.75rem 0.875rem", background: "var(--bg-card)", borderRadius: "0.75rem", marginBottom: "0.5rem", border: "1px solid var(--border)" }}>
          <div style={{ width: "30px", height: "30px", borderRadius: "50%", background: "rgba(57,255,20,0.15)", border: "1px solid rgba(57,255,20,0.3)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <ChefHat size={14} style={{ color: "#39ff14" }} />
          </div>
          <div style={{ minWidth: 0 }}>
            <p style={{ fontSize: "0.8rem", fontWeight: 700, color: "var(--text-primary)", lineHeight: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Admin Chief</p>
            <p style={{ fontSize: "0.68rem", color: "#39ff14", marginTop: "2px" }}>Active Now</p>
          </div>
        </div>

        {/* Logout */}
        <button onClick={handleLogout}
          style={{ width: "100%", padding: "0.5rem", background: "transparent", border: "none", color: "var(--text-muted)", fontSize: "0.78rem", fontFamily: "var(--font-body)", cursor: "pointer", display: "flex", alignItems: "center", gap: "0.375rem", letterSpacing: "0.08em", textTransform: "uppercase", transition: "color 0.15s", borderRadius: "0.5rem" }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = "#f87171"; }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = "var(--text-muted)"; }}>
          <LogOut size={13} /> Logout
        </button>
      </div>

      <style>{`
        @media (max-width: 767px) { .sidebar-close-btn { display: flex !important; } }
      `}</style>
    </aside>
  );
}
