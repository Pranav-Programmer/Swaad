"use client";

import { Leaf } from "lucide-react";

interface CategoryFilterProps {
  categories: string[];
  active: string;
  onChange: (cat: string) => void;
  vegOnly: boolean;
  onVegToggle: () => void;
}

export function CategoryFilter({
  categories,
  active,
  onChange,
  vegOnly,
  onVegToggle,
}: CategoryFilterProps) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: "0.75rem",
        marginBottom: "2rem",
      }}
    >
      {/* Category pills */}
      <div
        style={{
          display: "flex",
          gap: "0.5rem",
          flexWrap: "wrap",
        }}
      >
        {categories.map((cat) => {
          const isActive = active === cat;
          return (
            <button
              key={cat}
              onClick={() => onChange(cat)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                padding: "0.45rem 1rem",
                borderRadius: "9999px",
                fontFamily: "var(--font-display)",
                fontWeight: 700,
                fontSize: "0.875rem",
                letterSpacing: "0.03em",
                cursor: "pointer",
                transition: "all 0.2s",
                border: isActive
                  ? "1px solid #39ff14"
                  : "1px solid var(--border)",
                background: isActive ? "#39ff14" : "var(--bg-card)",
                color: isActive ? "#000" : "var(--text-secondary)",
              }}
            >
              {cat === "Veg" && <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#4ade80", flexShrink: 0 }} />}
              {cat === "Non-Veg" && <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#f87171", flexShrink: 0 }} />}
              {cat}
            </button>
          );
        })}
      </div>

      {/* Veg Only toggle */}
      <button
        onClick={onVegToggle}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "0.5rem",
          padding: "0.45rem 1rem",
          borderRadius: "9999px",
          border: vegOnly
            ? "1px solid rgba(74,222,128,0.5)"
            : "1px solid var(--border)",
          background: vegOnly ? "rgba(74,222,128,0.1)" : "var(--bg-card)",
          cursor: "pointer",
          transition: "all 0.2s",
        }}
      >
        <span
          style={{
            fontSize: "0.8rem",
            fontFamily: "var(--font-display)",
            fontWeight: 700,
            color: vegOnly ? "#4ade80" : "var(--text-secondary)",
            letterSpacing: "0.05em",
          }}
        >
          VEG ONLY
        </span>
        {/* Toggle switch */}
        <div
          style={{
            width: "36px",
            height: "20px",
            borderRadius: "9999px",
            background: vegOnly ? "#4ade80" : "var(--border-strong)",
            position: "relative",
            transition: "background 0.25s",
            flexShrink: 0,
          }}
        >
          <div
            style={{
              position: "absolute",
              top: "2px",
              left: vegOnly ? "18px" : "2px",
              width: "16px",
              height: "16px",
              borderRadius: "50%",
              background: "#fff",
              transition: "left 0.25s",
              boxShadow: "0 1px 3px rgba(0,0,0,0.3)",
            }}
          />
        </div>
      </button>
    </div>
  );
}
