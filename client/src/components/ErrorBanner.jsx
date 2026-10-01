import React from "react";
import { AlertCircle, RefreshCw } from "lucide-react";

export default function ErrorBanner({ message = "Unable to load data. Please try again.", onRetry }) {
  return (
    <div style={{
      background: "#FEF2F2",
      border: "1px solid #FCA5A5",
      borderRadius: "8px",
      padding: "12px 16px",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: "12px",
      marginBottom: "16px",
      color: "#991B1B",
      fontSize: "13px"
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
        <AlertCircle size={18} color="#DC2626" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button className="btn-secondary" onClick={onRetry} style={{ padding: "4px 10px", fontSize: "12px" }}>
          <RefreshCw size={12} />
          <span>Retry</span>
        </button>
      )}
    </div>
  );
}
