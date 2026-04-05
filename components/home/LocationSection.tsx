"use client";

import { Bike, Package, Trees, Phone, Clock, MapPin } from "lucide-react";
import { RESTAURANT } from "@/constants/restaurant";

const SERVICES = [
  {
    icon: Bike,
    color: "#39ff14",
    title: "Fast Delivery",
    description: `Hot meals at your door within 45 mins across ${RESTAURANT.deliveryArea}.`,
  },
  {
    icon: Package,
    color: "#facc15",
    title: "Quick Takeaway",
    description: "Order online and pick up fresh from our outlet in 15 mins.",
  },
  {
    icon: Trees,
    color: "#4ade80",
    title: "Outdoor Seating",
    description: "Enjoy your meal under the stars in our vibrant outdoor patio.",
  },
];

export function LocationSection() {
  return (
    <section
      className="section-padding"
      style={{ background: "var(--bg-surface)" }}
    >
      <div className="container-max px-4 sm:px-6 lg:px-8">
        <div
          className="grid gap-12 items-center"
          style={{ gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))" }}
        >
          {/* Left */}
          <div>
            <h2
              style={{
                fontFamily: "var(--font-display)",
                fontWeight: 900,
                fontSize: "clamp(2rem, 5vw, 3.2rem)",
                textTransform: "uppercase",
                lineHeight: 1.1,
                color: "var(--text-primary)",
              }}
            >
              Dine with Us or{" "}
              <span style={{ color: "#39ff14" }}>Order Anywhere</span>
            </h2>

            <div style={{ marginTop: "2rem", display: "flex", flexDirection: "column", gap: "1.5rem" }}>
              {SERVICES.map((s) => (
                <div key={s.title} className="flex items-start gap-4">
                  <div
                    style={{
                      width: "40px",
                      height: "40px",
                      borderRadius: "12px",
                      background: "var(--bg-card)",
                      border: "1px solid var(--border)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <s.icon size={18} style={{ color: s.color }} />
                  </div>
                  <div>
                    <h4
                      style={{
                        fontFamily: "var(--font-display)",
                        fontWeight: 700,
                        fontSize: "1rem",
                        color: "var(--text-primary)",
                      }}
                    >
                      {s.title}
                    </h4>
                    <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)", marginTop: "2px" }}>
                      {s.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* CTA row */}
            <div className="flex flex-wrap gap-4 items-center" style={{ marginTop: "2rem" }}>
              <a
                href={`tel:${RESTAURANT.phoneRaw}`}
                className="btn-accent"
              >
                <Phone size={15} /> Call to Order
              </a>
              <div className="flex items-center gap-2">
                <Clock size={14} style={{ color: "#39ff14" }} />
                <div>
                  <div
                    style={{
                      fontSize: "0.65rem",
                      fontWeight: 700,
                      textTransform: "uppercase",
                      letterSpacing: "0.12em",
                      color: "var(--text-muted)",
                    }}
                  >
                    Opening Hours
                  </div>
                  <div style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>
                    {RESTAURANT.hoursDaily}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right — Map Card */}
          <div style={{ position: "relative" }}>
            <div
              className="card"
              style={{
                overflow: "hidden",
                aspectRatio: "4/3",
                position: "relative",
              }}
            >
              {/* Map background */}
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  background: "radial-gradient(ellipse at center, #1a0a2e 0%, #0d0d0d 70%)",
                }}
              >
                <svg
                  style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.45 }}
                  viewBox="0 0 600 450"
                  fill="none"
                >
                  {[50,100,150,200,250,300,350,400].map((y) => (
                    <line key={y} x1="0" y1={y} x2="600" y2={y}
                      stroke="#7c3aed"
                      strokeWidth={y % 100 === 0 ? 1.5 : 0.6}
                      opacity={y % 100 === 0 ? 0.6 : 0.25}
                    />
                  ))}
                  {[60,120,180,240,300,360,420,480,540].map((x) => (
                    <line key={x} x1={x} y1="0" x2={x} y2="450"
                      stroke="#7c3aed"
                      strokeWidth={x % 120 === 0 ? 1.5 : 0.6}
                      opacity={x % 120 === 0 ? 0.6 : 0.25}
                    />
                  ))}
                  <line x1="0" y1="225" x2="600" y2="225" stroke="#a855f7" strokeWidth={2} opacity={0.5} />
                  <line x1="300" y1="0" x2="300" y2="450" stroke="#a855f7" strokeWidth={2} opacity={0.5} />
                  <circle cx="300" cy="225" r="70" stroke="#39ff14" strokeWidth={1.2} opacity={0.35} fill="none" />
                  <circle cx="300" cy="225" r="30" fill="#39ff14" opacity={0.08} />
                  <circle cx="300" cy="225" r="7" fill="#39ff14" opacity={1} />
                </svg>
              </div>

              {/* Location overlay */}
              <div
                style={{
                  position: "absolute",
                  bottom: "1rem",
                  left: "1rem",
                  right: "1rem",
                  background: "rgba(28,28,28,0.92)",
                  backdropFilter: "blur(8px)",
                  borderRadius: "1rem",
                  padding: "1rem",
                  border: "1px solid var(--border)",
                }}
              >
                <div className="flex items-start gap-3">
                  <div
                    style={{
                      width: "32px",
                      height: "32px",
                      borderRadius: "8px",
                      background: "rgba(57,255,20,0.12)",
                      border: "1px solid rgba(57,255,20,0.25)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <MapPin size={15} style={{ color: "#39ff14" }} />
                  </div>
                  <div>
                    <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "0.875rem", color: "#f5f5f5" }}>
                      Our Location
                    </p>
                    <p style={{ fontSize: "0.75rem", color: "#a3a3a3", marginTop: "2px", lineHeight: 1.4 }}>
                      {RESTAURANT.fullAddress}
                    </p>
                  </div>
                </div>
                <a
                  href={RESTAURANT.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginTop: "0.75rem",
                    padding: "0.5rem",
                    borderRadius: "0.75rem",
                    border: "1px solid rgba(57,255,20,0.25)",
                    color: "#39ff14",
                    fontSize: "0.75rem",
                    fontWeight: 600,
                    textDecoration: "none",
                    transition: "background 0.2s",
                  }}
                  onMouseEnter={(e) =>
                    ((e.currentTarget as HTMLElement).style.background = "rgba(57,255,20,0.08)")
                  }
                  onMouseLeave={(e) =>
                    ((e.currentTarget as HTMLElement).style.background = "transparent")
                  }
                >
                  Open in Google Maps →
                </a>
              </div>
            </div>

            {/* Glow */}
            <div
              style={{
                position: "absolute",
                inset: "-16px",
                background: "rgba(57,255,20,0.04)",
                borderRadius: "2rem",
                filter: "blur(24px)",
                zIndex: -1,
              }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
