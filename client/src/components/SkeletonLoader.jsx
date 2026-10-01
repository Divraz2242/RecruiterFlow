import React from "react";

export function TableSkeleton({ rows = 4, cols = 5 }) {
  return (
    <div style={{ background: "#FFFFFF", borderRadius: "10px", border: "1px solid #E5E7EB", overflow: "hidden", padding: "16px" }}>
      <div style={{ display: "flex", gap: "12px", marginBottom: "16px" }}>
        {Array.from({ length: cols }).map((_, i) => (
          <div key={i} style={{ flex: 1, height: "14px", background: "#E2E8F0", borderRadius: "4px", animation: "pulse 1.5s infinite ease-in-out" }} />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} style={{ display: "flex", gap: "12px", marginTop: "12px" }}>
          {Array.from({ length: cols }).map((_, c) => (
            <div key={c} style={{ flex: 1, height: "20px", background: "#F1F5F9", borderRadius: "4px", animation: "pulse 1.5s infinite ease-in-out" }} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function CardSkeleton({ count = 3 }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px" }}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} style={{ background: "#FFFFFF", border: "1px solid #E5E7EB", borderRadius: "10px", padding: "20px" }}>
          <div style={{ width: "40%", height: "16px", background: "#E2E8F0", borderRadius: "4px", marginBottom: "12px" }} />
          <div style={{ width: "70%", height: "24px", background: "#CBD5E1", borderRadius: "4px", marginBottom: "16px" }} />
          <div style={{ width: "50%", height: "12px", background: "#F1F5F9", borderRadius: "4px" }} />
        </div>
      ))}
    </div>
  );
}

export default function SkeletonLoader({ type = "table" }) {
  if (type === "card") return <CardSkeleton />;
  return <TableSkeleton />;
}
