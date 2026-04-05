"use client";

import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import { useEffect, useState } from "react";

export function HeroSection() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <section
      className="relative min-h-[92vh] flex flex-col items-center justify-center overflow-hidden"
      style={{ background: "var(--bg)" }}
    >
      {/* Radial green glow */}
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 pointer-events-none"
        style={{
          width: "800px",
          height: "600px",
          borderRadius: "50%",
          background: "radial-gradient(ellipse, rgba(57,255,20,0.07) 0%, transparent 70%)",
          filter: "blur(40px)",
        }}
      />
      <div
        className="absolute top-10 left-1/2 -translate-x-1/2 pointer-events-none"
        style={{
          width: "400px",
          height: "300px",
          borderRadius: "50%",
          background: "radial-gradient(ellipse, rgba(57,255,20,0.1) 0%, transparent 70%)",
          filter: "blur(20px)",
        }}
      />

      {/* Subtle grid pattern */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          opacity: 0.03,
          backgroundImage:
            "linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)",
          backgroundSize: "60px 60px",
        }}
      />

      {/* Content */}
      <div
        className="relative z-10 px-4 text-center"
        style={{ maxWidth: "80rem", margin: "0 auto", width: "100%" }}
      >
        {/* Badge */}
        <div
          className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 mb-8"
          style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border)",
            transition: "all 0.7s ease",
            opacity: mounted ? 1 : 0,
            transform: mounted ? "translateY(0)" : "translateY(16px)",
          }}
        >
          <span
            className="w-2 h-2 rounded-full"
            style={{
              background: "#39ff14",
              animation: "pulse 2s infinite",
            }}
          />
          <span
            style={{
              fontSize: "0.7rem",
              fontFamily: "var(--font-display)",
              fontWeight: 700,
              letterSpacing: "0.15em",
              textTransform: "uppercase",
              color: "var(--text-secondary)",
            }}
          >
            Now Serving Kolkata
          </span>
        </div>

        {/* Headline */}
        <div
          style={{
            transition: "all 0.7s ease 0.15s",
            opacity: mounted ? 1 : 0,
            transform: mounted ? "translateY(0)" : "translateY(24px)",
          }}
        >
          <h1
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 900,
              lineHeight: 1,
              textTransform: "uppercase",
            }}
          >
            <span
              className="block"
              style={{
                fontSize: "clamp(3.5rem, 12vw, 8rem)",
                color: "var(--text-primary)",
                letterSpacing: "-0.02em",
              }}
            >
              Spice Up
            </span>
            <span
              className="block"
              style={{
                fontSize: "clamp(3.5rem, 12vw, 8rem)",
                color: "#39ff14",
                letterSpacing: "-0.02em",
                fontStyle: "italic",
                textShadow:
                  "0 0 40px rgba(57,255,20,0.35), 0 0 80px rgba(57,255,20,0.12)",
              }}
            >
              Your Day
            </span>
          </h1>
        </div>

        {/* Subtitle */}
        <p
          className="mx-auto mt-6"
          style={{
            maxWidth: "36rem",
            color: "var(--text-secondary)",
            fontSize: "1.05rem",
            lineHeight: 1.7,
            fontFamily: "var(--font-body)",
            transition: "all 0.7s ease 0.3s",
            opacity: mounted ? 1 : 0,
            transform: mounted ? "translateY(0)" : "translateY(16px)",
          }}
        >
          Experience the authentic heat of Kolkata&apos;s finest veg &amp; non-veg
          delicacies, delivered steaming hot to your doorstep.
        </p>

        {/* CTAs */}
        <div
          className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3"
          style={{
            transition: "all 0.7s ease 0.45s",
            opacity: mounted ? 1 : 0,
            transform: mounted ? "translateY(0)" : "translateY(16px)",
          }}
        >
          <Link href="/menu" className="btn-accent" style={{ fontSize: "1rem", padding: "0.875rem 2rem" }}>
            View Menu <ArrowRight size={16} />
          </Link>
          <Link
            href="/menu"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.5rem",
              background: "#facc15",
              color: "#000",
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              letterSpacing: "0.05em",
              fontSize: "1rem",
              padding: "0.875rem 2rem",
              borderRadius: "9999px",
              transition: "all 0.2s",
            }}
          >
            Order Now
          </Link>
          <Link href="/track" className="btn-outline" style={{ fontSize: "1rem", padding: "0.875rem 2rem" }}>
            Track Order
          </Link>
        </div>

        {/* Stats */}
        <div
          className="mt-16 flex flex-wrap items-center justify-center gap-8 sm:gap-12"
          style={{
            transition: "all 0.7s ease 0.6s",
            opacity: mounted ? 1 : 0,
          }}
        >
          {[
            { value: "500+", label: "Happy Customers" },
            { value: "45 min", label: "Avg Delivery" },
            { value: "4.8 ★", label: "Rating" },
            { value: "COD", label: "Payment Mode" },
          ].map((stat) => (
            <div key={stat.label} className="text-center">
              <div
                style={{
                  fontFamily: "var(--font-display)",
                  fontWeight: 900,
                  fontSize: "1.5rem",
                  color: "var(--text-primary)",
                }}
              >
                {stat.value}
              </div>
              <div
                style={{
                  fontSize: "0.7rem",
                  color: "var(--text-muted)",
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  marginTop: "2px",
                }}
              >
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Scroll cue */}
      <div
        className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1"
        style={{ opacity: 0.35, animation: "bounce 2s infinite" }}
      >
        <span
          style={{
            fontSize: "0.65rem",
            color: "var(--text-muted)",
            letterSpacing: "0.15em",
            textTransform: "uppercase",
          }}
        >
          Scroll
        </span>
        <ChevronDown size={14} style={{ color: "var(--text-muted)" }} />
      </div>

      <style jsx>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
        @keyframes bounce {
          0%, 100% { transform: translateX(-50%) translateY(0); }
          50% { transform: translateX(-50%) translateY(6px); }
        }
      `}</style>
    </section>
  );
}
