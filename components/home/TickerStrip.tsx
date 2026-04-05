"use client";

export function TickerStrip() {
  const items = [
    "🛵  PAY ON DELIVERY ONLY",
    "✦  GUARANTEED FRESHNESS",
    "🌶️  AUTHENTIC KOLKATA FLAVORS",
    "⏱️  45 MIN DELIVERY",
    "🌿  VEG & NON-VEG OPTIONS",
    "💵  CASH ON DELIVERY",
    "🔥  PIPING HOT TO YOUR DOOR",
  ];

  return (
    <div
      className="overflow-hidden py-3"
      style={{
        background: "#39ff14",
        borderTop: "1px solid rgba(0,0,0,0.1)",
        borderBottom: "1px solid rgba(0,0,0,0.1)",
      }}
    >
      <div
        className="flex whitespace-nowrap"
        style={{ animation: "marquee 28s linear infinite" }}
      >
        {[...items, ...items, ...items].map((item, i) => (
          <span
            key={i}
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 900,
              fontSize: "0.8rem",
              letterSpacing: "0.15em",
              textTransform: "uppercase",
              color: "#000",
              padding: "0 2rem",
              flexShrink: 0,
            }}
          >
            {item}
          </span>
        ))}
      </div>

      <style jsx>{`
        @keyframes marquee {
          from { transform: translateX(0); }
          to   { transform: translateX(-33.333%); }
        }
      `}</style>
    </div>
  );
}
