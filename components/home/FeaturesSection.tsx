"use client";

import { Leaf, Zap, Users } from "lucide-react";

const FEATURES = [
  {
    icon: Leaf,
    iconColor: "#4ade80",
    iconBg: "rgba(34,197,94,0.1)",
    iconBorder: "rgba(34,197,94,0.2)",
    title: "100% Veg Options",
    description:
      "Dedicated kitchens and separate prep areas for pure vegetarian delights.",
  },
  {
    icon: Zap,
    iconColor: "#facc15",
    iconBg: "rgba(234,179,8,0.1)",
    iconBorder: "rgba(234,179,8,0.2)",
    title: "Quick Bites",
    description:
      "On-the-go snacks that don't compromise on the authentic Garma Garam flavor.",
  },
  {
    icon: Users,
    iconColor: "#f472b6",
    iconBg: "rgba(244,114,182,0.1)",
    iconBorder: "rgba(244,114,182,0.2)",
    title: "Family Friendly",
    description:
      "Spacious seating and platters designed for sharing memories and meals.",
  },
];

export function FeaturesSection() {
  return (
    <section
      className="section-padding"
      style={{ background: "var(--bg-surface)" }}
    >
      <div className="container-max px-4 sm:px-6 lg:px-8">
        <div
          className="grid gap-5"
          style={{
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
          }}
        >
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="card p-6 group"
              style={{ cursor: "default" }}
            >
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4"
                style={{
                  background: f.iconBg,
                  border: `1px solid ${f.iconBorder}`,
                  transition: "transform 0.3s",
                }}
              >
                <f.icon size={22} style={{ color: f.iconColor }} />
              </div>
              <h3
                style={{
                  fontFamily: "var(--font-display)",
                  fontWeight: 700,
                  fontSize: "1.25rem",
                  color: "var(--text-primary)",
                  marginBottom: "0.5rem",
                }}
              >
                {f.title}
              </h3>
              <p
                style={{
                  fontSize: "0.875rem",
                  color: "var(--text-secondary)",
                  lineHeight: 1.6,
                }}
              >
                {f.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
