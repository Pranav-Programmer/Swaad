"use client";

import Link from "next/link";
import { Clock, AlertTriangle } from "lucide-react";
import { useKitchenStatus } from "@/hooks/useKitchenStatus";
import { RESTAURANT } from "@/constants/restaurant";

export function KitchenClosedBanner() {
  const { isClosed, isBusy, withinHours, loading } = useKitchenStatus();

  if (loading) return null;

  // Show nothing when fully open
  if (!isClosed && !isBusy) return null;

  if (isClosed) {
    return (
      <div
        style={{
          background: "rgba(239,68,68,0.08)",
          border: "1px solid rgba(239,68,68,0.25)",
          borderRadius: "1rem",
          padding: "1rem 1.25rem",
          display: "flex",
          alignItems: "flex-start",
          gap: "0.875rem",
          marginBottom: "1.5rem",
        }}
      >
        <div
          style={{
            width: "36px",
            height: "36px",
            borderRadius: "50%",
            background: "rgba(239,68,68,0.12)",
            border: "1px solid rgba(239,68,68,0.25)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <Clock size={16} style={{ color: "#f87171" }} />
        </div>
        <div>
          <p
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              fontSize: "1rem",
              color: "#f87171",
              marginBottom: "3px",
            }}
          >
            {withinHours
              ? "Kitchen is Currently Closed"
              : "We're Closed for the Day"}
          </p>
          <p style={{ fontSize: "0.82rem", color: "#a3a3a3", lineHeight: 1.5 }}>
            {withinHours
              ? "The kitchen has paused orders temporarily. Please check back shortly."
              : `Our kitchen opens at ${RESTAURANT.breakfastSlot.split("–")[0].trim()} daily. Come back tomorrow!`}
          </p>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              marginTop: "0.5rem",
              fontSize: "0.8rem",
              color: "#6b6b6b",
            }}
          >
            <Clock size={12} />
            Operating hours: {RESTAURANT.hours}
          </div>
        </div>
      </div>
    );
  }

  // Busy state — can still order but show warning
  if (isBusy) {
    return (
      <div
        style={{
          background: "rgba(250,204,21,0.07)",
          border: "1px solid rgba(250,204,21,0.2)",
          borderRadius: "1rem",
          padding: "0.875rem 1.25rem",
          display: "flex",
          alignItems: "center",
          gap: "0.75rem",
          marginBottom: "1.5rem",
        }}
      >
        <AlertTriangle size={16} style={{ color: "#facc15", flexShrink: 0 }} />
        <p style={{ fontSize: "0.82rem", color: "#fbbf24", lineHeight: 1.4 }}>
          🔥 Kitchen is very busy right now. Delivery may take longer than usual.
          You can still place an order!
        </p>
      </div>
    );
  }

  return null;
}

// Fullscreen block used on checkout page when kitchen is closed
export function KitchenClosedBlock() {
  const { isClosed, withinHours, loading } = useKitchenStatus();

  if (loading || !isClosed) return null;

  return (
    <div
      style={{
        background: "var(--bg-card)",
        border: "1px solid rgba(239,68,68,0.25)",
        borderRadius: "1.5rem",
        padding: "2.5rem 2rem",
        textAlign: "center",
        maxWidth: "480px",
        margin: "4rem auto",
      }}
    >
      <div
        style={{
          fontSize: "3.5rem",
          marginBottom: "1rem",
        }}
      >
        🍳
      </div>
      <h2
        style={{
          fontFamily: "var(--font-display)",
          fontWeight: 900,
          fontSize: "1.75rem",
          color: "var(--text-primary)",
          marginBottom: "0.75rem",
        }}
      >
        Kitchen is Closed
      </h2>
      <p
        style={{
          color: "var(--text-secondary)",
          fontSize: "0.9rem",
          lineHeight: 1.6,
          marginBottom: "1.5rem",
        }}
      >
        {withinHours
          ? "Orders are paused at the moment. Please try again shortly."
          : `We're closed for the day. Our kitchen reopens at 10:30 AM tomorrow.`}
      </p>
      <div
        style={{
          padding: "0.75rem",
          background: "rgba(239,68,68,0.07)",
          border: "1px solid rgba(239,68,68,0.15)",
          borderRadius: "0.75rem",
          fontSize: "0.82rem",
          color: "#f87171",
          marginBottom: "1.5rem",
        }}
      >
        ⏰ Operating hours: {RESTAURANT.hours} daily
      </div>
      <Link
        href="/menu"
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "0.5rem",
          padding: "0.75rem 1.75rem",
          borderRadius: "9999px",
          background: "var(--bg-card-hover)",
          border: "1px solid var(--border)",
          color: "var(--text-primary)",
          textDecoration: "none",
          fontFamily: "var(--font-display)",
          fontWeight: 700,
          fontSize: "0.9rem",
          transition: "all 0.2s",
        }}
      >
        ← Back to Menu
      </Link>
    </div>
  );
}
