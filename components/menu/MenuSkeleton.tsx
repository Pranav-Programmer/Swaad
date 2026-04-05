export function MenuSkeleton() {
  return (
    <div
      style={{
        display: "grid",
        gap: "1.25rem",
        gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
      }}
    >
      {Array.from({ length: 8 }).map((_, i) => (
        <div
          key={i}
          style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border)",
            borderRadius: "1.25rem",
            overflow: "hidden",
          }}
        >
          {/* Image skeleton */}
          <div
            className="skeleton"
            style={{ height: "180px" }}
          />
          {/* Content skeleton */}
          <div style={{ padding: "1rem" }}>
            <div className="skeleton" style={{ height: "12px", width: "40%", borderRadius: "6px", marginBottom: "10px" }} />
            <div className="skeleton" style={{ height: "18px", width: "80%", borderRadius: "6px", marginBottom: "8px" }} />
            <div className="skeleton" style={{ height: "12px", width: "100%", borderRadius: "6px", marginBottom: "6px" }} />
            <div className="skeleton" style={{ height: "12px", width: "70%", borderRadius: "6px", marginBottom: "16px" }} />
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div className="skeleton" style={{ height: "28px", width: "60px", borderRadius: "6px" }} />
              <div className="skeleton" style={{ height: "32px", width: "72px", borderRadius: "9999px" }} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
