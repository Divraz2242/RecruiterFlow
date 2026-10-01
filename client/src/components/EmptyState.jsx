import React from "react";
import { FolderOpen, Plus } from "lucide-react";

export default function EmptyState({ 
  title = "No data found", 
  description = "Get started by adding new records or adjusting your filters.", 
  actionLabel = "Add Record", 
  onAction 
}) {
  return (
    <div style={{
      background: "#FFFFFF",
      border: "1px dashed #CBD5E1",
      borderRadius: "12px",
      padding: "48px 24px",
      textAlign: "center",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      margin: "16px 0"
    }}>
      <div style={{
        width: "56px",
        height: "56px",
        borderRadius: "50%",
        background: "#EFF6FF",
        color: "#2563EB",
        display: "grid",
        placeItems: "center",
        marginBottom: "16px"
      }}>
        <FolderOpen size={26} />
      </div>
      <h3 style={{ fontSize: "16px", fontWeight: "700", color: "#1E293B", marginBottom: "6px" }}>
        {title}
      </h3>
      <p style={{ fontSize: "13px", color: "#64748B", maxWidth: "420px", marginBottom: "20px", lineHeight: "1.5" }}>
        {description}
      </p>
      {actionLabel && onAction && (
        <button className="btn-primary" onClick={onAction}>
          <Plus size={14} />
          <span>{actionLabel}</span>
        </button>
      )}
    </div>
  );
}
