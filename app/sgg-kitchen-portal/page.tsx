"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Lock, Eye, EyeOff, Loader2, ShieldAlert, ChefHat, Sun, Moon } from "lucide-react";
import { useTheme } from "next-themes";
import { validateOwnerKey, createAdminSession, isAdminAuthenticated } from "@/lib/adminAuth";

export default function AdminLoginPage() {
  const router      = useRouter();
  const inputRef    = useRef<HTMLInputElement>(null);
  const { theme, setTheme } = useTheme();

  const [key,       setKey]       = useState("");
  const [showKey,   setShowKey]   = useState(false);
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState("");
  const [attempts,  setAttempts]  = useState(0);
  const [locked,    setLocked]    = useState(false);
  const [lockTimer, setLockTimer] = useState(0);
  const [mounted,   setMounted]   = useState(false);

  useEffect(() => {
    setMounted(true);
    if (isAdminAuthenticated()) router.replace("/admin/dashboard");
    setTimeout(() => inputRef.current?.focus(), 300);
  }, [router]);

  useEffect(() => {
    if (!locked) return;
    const iv = setInterval(() => {
      setLockTimer((t) => {
        if (t <= 1) { setLocked(false); setAttempts(0); clearInterval(iv); return 0; }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(iv);
  }, [locked]);

  const handleLogin = async () => {
    if (locked || loading || !key.trim()) return;
    setLoading(true);
    setError("");
    try {
      const valid = await validateOwnerKey(key.trim());
      if (valid) {
        createAdminSession();
        router.push("/admin/dashboard");
      } else {
        const na = attempts + 1;
        setAttempts(na);
        if (na >= 5) { setLocked(true); setLockTimer(60); setError("Too many attempts. Locked for 60 seconds."); }
        else setError(`Invalid owner key. ${5 - na} attempt${5 - na !== 1 ? "s" : ""} remaining.`);
        setKey("");
      }
    } catch { setError("Connection error. Please check your internet and try again."); }
    finally { setLoading(false); }
  };

  const isDark = theme === "dark";

  // CSS custom properties work fine since the page is wrapped in ThemeProvider
  return (
    <div style={{
      minHeight: "100vh",
      background: "var(--bg)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "1rem",
      position: "relative",
      overflow: "hidden",
    }}>
      {/* Background glow */}
      <div style={{ position: "absolute", top: "25%", left: "50%", transform: "translateX(-50%)", width: "min(600px, 100vw)", height: "350px", background: "radial-gradient(ellipse, rgba(57,255,20,0.05) 0%, transparent 65%)", filter: "blur(40px)", pointerEvents: "none" }} />
      <div style={{ position: "absolute", inset: 0, opacity: 0.025, backgroundImage: "linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)", backgroundSize: "48px 48px", pointerEvents: "none" }} />

      {/* Theme toggle — top right */}
      {mounted && (
        <button
          onClick={() => setTheme(isDark ? "light" : "dark")}
          style={{ position: "fixed", top: "1rem", right: "1rem", width: "38px", height: "38px", borderRadius: "50%", background: "var(--bg-card)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "var(--text-secondary)", zIndex: 10, transition: "all 0.2s" }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "#39ff14"; (e.currentTarget as HTMLElement).style.color = "#39ff14"; }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "var(--border)"; (e.currentTarget as HTMLElement).style.color = "var(--text-secondary)"; }}
          aria-label="Toggle theme"
        >
          {isDark ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      )}

      {/* Card */}
      <div style={{ width: "100%", maxWidth: "420px", position: "relative", zIndex: 1, opacity: mounted ? 1 : 0, transform: mounted ? "translateY(0)" : "translateY(20px)", transition: "all 0.5s ease" }}>

        {/* Brand */}
        <div style={{ textAlign: "center", marginBottom: "2rem" }}>
          <div style={{ width: "60px", height: "60px", borderRadius: "16px", background: "rgba(57,255,20,0.1)", border: "1px solid rgba(57,255,20,0.25)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1rem", boxShadow: "0 0 24px rgba(57,255,20,0.15)" }}>
            <ChefHat size={26} style={{ color: "#39ff14" }} />
          </div>
          <p style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "0.68rem", letterSpacing: "0.25em", textTransform: "uppercase", color: "#39ff14", marginBottom: "4px" }}>Admin Panel</p>
          <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "clamp(1.4rem, 5vw, 1.8rem)", textTransform: "uppercase", color: "var(--text-primary)", lineHeight: 1 }}>Swaad Garma Garam</h1>
          <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: "6px" }}>Kitchen Control Centre</p>
        </div>

        {/* Form card */}
        <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "1.5rem", padding: "clamp(1.25rem, 4vw, 2rem)", boxShadow: "var(--shadow-lg)" }}>
          <div style={{ marginBottom: "1.5rem" }}>
            <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1.1rem", color: "var(--text-primary)", marginBottom: "4px" }}>Owner Authentication</h2>
            <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>Enter your secret owner key to access the dashboard.</p>
          </div>

          {/* Key input */}
          <div style={{ marginBottom: "1rem" }}>
            <label style={{ display: "block", fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.5rem" }}>Owner Key</label>
            <div style={{ position: "relative" }}>
              <Lock size={15} style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)", pointerEvents: "none" }} />
              <input
                ref={inputRef}
                type={showKey ? "text" : "password"}
                value={key}
                onChange={(e) => { setKey(e.target.value); setError(""); }}
                onKeyDown={(e) => e.key === "Enter" && handleLogin()}
                placeholder="Enter owner key…"
                disabled={locked || loading}
                className="input-field"
                style={{ paddingLeft: "2.6rem", paddingRight: "2.6rem", fontFamily: "monospace", letterSpacing: "0.1em", fontSize: "0.95rem", opacity: locked ? 0.6 : 1, borderColor: error ? "#f87171" : locked ? "#facc15" : undefined }}
              />
              <button type="button" onClick={() => setShowKey((v) => !v)} style={{ position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)", background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", padding: "4px" }}>
                {showKey ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          {/* Error */}
          {(error || locked) && (
            <div style={{ display: "flex", alignItems: "flex-start", gap: "0.5rem", padding: "0.75rem", background: locked ? "rgba(234,179,8,0.08)" : "rgba(239,68,68,0.08)", border: `1px solid ${locked ? "rgba(234,179,8,0.2)" : "rgba(239,68,68,0.2)"}`, borderRadius: "0.75rem", marginBottom: "1.25rem" }}>
              <ShieldAlert size={15} style={{ color: locked ? "#facc15" : "#f87171", flexShrink: 0, marginTop: "1px" }} />
              <p style={{ fontSize: "0.8rem", color: locked ? "#fbbf24" : "#f87171", lineHeight: 1.4 }}>
                {locked ? `Locked. Try again in ${lockTimer}s.` : error}
              </p>
            </div>
          )}

          {/* Attempt dots */}
          {attempts > 0 && !locked && (
            <div style={{ display: "flex", alignItems: "center", gap: "5px", marginBottom: "1rem" }}>
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} style={{ width: "8px", height: "8px", borderRadius: "50%", background: i < attempts ? "#f87171" : "var(--border)", border: `1px solid ${i < attempts ? "#f87171" : "var(--border-strong)"}`, transition: "all 0.2s" }} />
              ))}
              <span style={{ fontSize: "0.7rem", color: "var(--text-muted)", marginLeft: "4px" }}>{5 - attempts} left</span>
            </div>
          )}

          {/* Submit */}
          <button
            onClick={handleLogin}
            disabled={locked || loading || !key.trim()}
            style={{ width: "100%", padding: "0.9rem", background: locked || !key.trim() ? "var(--bg-card-hover)" : loading ? "rgba(57,255,20,0.5)" : "#39ff14", color: locked || !key.trim() ? "var(--text-muted)" : "#000", fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "1rem", letterSpacing: "0.1em", textTransform: "uppercase", borderRadius: "9999px", cursor: locked || loading || !key.trim() ? "not-allowed" : "pointer", border: `1px solid ${locked || !key.trim() ? "var(--border)" : "transparent"}`, display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem", transition: "all 0.2s", boxShadow: !locked && !loading && key.trim() ? "0 0 20px rgba(57,255,20,0.25)" : "none" }}>
            {loading ? <><Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} /> Authenticating…</> : locked ? `Locked (${lockTimer}s)` : <><Lock size={15} /> Access Dashboard</>}
          </button>
        </div>

        <p style={{ textAlign: "center", fontSize: "0.72rem", color: "var(--text-muted)", marginTop: "1.5rem" }}>
          This page is restricted to authorised restaurant staff only.
        </p>
      </div>

      <style>{`@keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }`}</style>
    </div>
  );
}
