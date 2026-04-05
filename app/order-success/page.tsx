"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ArrowRight, Home, Copy, CheckCheck } from "lucide-react";

function OrderSuccessContent() {
  const params = useSearchParams();
  const orderId = params.get("id") || "";
  const [copied, setCopied] = useState(false);
  const [show, setShow] = useState(false);

  useEffect(() => {
    // Stagger entrance
    const t = setTimeout(() => setShow(true), 100);
    return () => clearTimeout(t);
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(orderId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // fallback
    }
  };

  return (
    <div
      style={{
        background: "var(--bg)",
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "2rem 1rem",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Background glow */}
      <div
        style={{
          position: "absolute",
          top: "20%",
          left: "50%",
          transform: "translateX(-50%)",
          width: "500px",
          height: "400px",
          borderRadius: "50%",
          background: "radial-gradient(ellipse, rgba(57,255,20,0.08) 0%, transparent 70%)",
          filter: "blur(40px)",
          pointerEvents: "none",
        }}
      />

      <div
        style={{
          maxWidth: "480px",
          width: "100%",
          textAlign: "center",
          position: "relative",
          zIndex: 1,
          transition: "all 0.6s ease",
          opacity: show ? 1 : 0,
          transform: show ? "translateY(0)" : "translateY(24px)",
        }}
      >
        {/* Success icon */}
        <div
          style={{
            width: "96px",
            height: "96px",
            borderRadius: "50%",
            background: "rgba(57,255,20,0.15)",
            border: "2px solid rgba(57,255,20,0.3)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 2rem",
            boxShadow: "0 0 40px rgba(57,255,20,0.2)",
            animation: "pulseRing 2.5s ease-in-out infinite",
          }}
        >
          <div
            style={{
              width: "68px",
              height: "68px",
              borderRadius: "50%",
              background: "#39ff14",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg width="28" height="22" viewBox="0 0 28 22" fill="none">
              <path
                d="M2 11L10 19L26 3"
                stroke="#000"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>

        {/* Headline */}
        <h1
          style={{
            fontFamily: "var(--font-display)",
            fontWeight: 900,
            fontSize: "clamp(2.5rem,8vw,3.5rem)",
            lineHeight: 1.1,
            color: "var(--text-primary)",
            marginBottom: "0.5rem",
          }}
        >
          Order Placed{" "}
          <span
            style={{
              color: "#39ff14",
              fontStyle: "italic",
              display: "block",
            }}
          >
            Successfully!
          </span>
        </h1>

        <p
          style={{
            color: "var(--text-secondary)",
            fontSize: "0.95rem",
            lineHeight: 1.6,
            marginBottom: "2rem",
            maxWidth: "340px",
            margin: "0 auto 2rem",
          }}
        >
          Save this ID to track your order. Our team is preparing your
          fresh meal!
        </p>

        {/* Order ID card */}
        <div
          style={{
            background: "var(--bg-card)",
            border: "1px solid rgba(57,255,20,0.25)",
            borderRadius: "1.25rem",
            padding: "1.5rem",
            marginBottom: "2rem",
            boxShadow: "0 0 24px rgba(57,255,20,0.1)",
          }}
        >
          <p
            style={{
              fontSize: "0.65rem",
              letterSpacing: "0.2em",
              textTransform: "uppercase",
              color: "var(--text-muted)",
              marginBottom: "0.75rem",
            }}
          >
            Transaction Reference
          </p>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.75rem",
            }}
          >
            <span
              style={{
                fontFamily: "var(--font-display)",
                fontWeight: 900,
                fontSize: "clamp(1.4rem,4vw,1.8rem)",
                color: "#39ff14",
                letterSpacing: "0.08em",
                textShadow: "0 0 20px rgba(57,255,20,0.4)",
              }}
            >
              #{orderId}
            </span>
            <button
              onClick={handleCopy}
              title="Copy order ID"
              style={{
                width: "32px",
                height: "32px",
                borderRadius: "8px",
                background: copied ? "rgba(57,255,20,0.15)" : "var(--bg-card-hover)",
                border: `1px solid ${copied ? "rgba(57,255,20,0.3)" : "var(--border)"}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                color: copied ? "#39ff14" : "var(--text-muted)",
                transition: "all 0.2s",
                flexShrink: 0,
              }}
            >
              {copied ? <CheckCheck size={14} /> : <Copy size={14} />}
            </button>
          </div>
          {copied && (
            <p style={{ fontSize: "0.75rem", color: "#4ade80", marginTop: "0.5rem" }}>
              ✓ Copied to clipboard
            </p>
          )}
        </div>

        {/* CTAs */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "0.75rem",
            marginBottom: "1.5rem",
          }}
        >
          <Link
            href={`/track?id=${orderId}`}
            className="btn-accent"
            style={{
              width: "100%",
              justifyContent: "center",
              fontSize: "1rem",
              padding: "0.9rem",
            }}
          >
            Track Your Order <ArrowRight size={16} />
          </Link>
          <Link
            href="/"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
              fontSize: "0.9rem",
              color: "var(--text-secondary)",
              textDecoration: "none",
              transition: "color 0.2s",
            }}
            onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.color = "var(--text-primary)")}
            onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.color = "var(--text-secondary)")}
          >
            <Home size={14} /> Back to Home
          </Link>
        </div>

        {/* Info note */}
        <div
          style={{
            padding: "1rem",
            background: "var(--bg-card)",
            border: "1px solid var(--border)",
            borderRadius: "1rem",
            fontSize: "0.8rem",
            color: "var(--text-secondary)",
            lineHeight: 1.6,
          }}
        >
          📧 A confirmation email has been sent to your inbox. You can track
          your order using the Order ID above.
        </div>
      </div>

      <style jsx>{`
        @keyframes pulseRing {
          0%, 100% { box-shadow: 0 0 40px rgba(57,255,20,0.2); }
          50% { box-shadow: 0 0 60px rgba(57,255,20,0.4); }
        }
      `}</style>
    </div>
  );
}

export default function OrderSuccessPage() {
  return (
    <Suspense
      fallback={
        <div
          style={{
            minHeight: "100vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "var(--bg)",
          }}
        >
          <div
            className="skeleton"
            style={{ width: "320px", height: "400px", borderRadius: "1.5rem" }}
          />
        </div>
      }
    >
      <OrderSuccessContent />
    </Suspense>
  );
}
