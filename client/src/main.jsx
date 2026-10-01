import React from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import App from "./App.jsx";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("React Error Boundary Caught Error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          padding: "40px",
          fontFamily: "system-ui, sans-serif",
          maxWidth: "600px",
          margin: "40px auto",
          background: "#FFFFFF",
          borderRadius: "12px",
          border: "1px solid #FCA5A5",
          boxShadow: "0 10px 25px rgba(0,0,0,0.08)"
        }}>
          <h2 style={{ color: "#DC2626", marginBottom: "10px" }}>UI Rendering Exception</h2>
          <p style={{ color: "#475569", fontSize: "14px", marginBottom: "16px" }}>
            A runtime component error occurred. Details below:
          </p>
          <pre style={{
            background: "#FEF2F2",
            color: "#991B1B",
            padding: "12px",
            borderRadius: "6px",
            fontSize: "12px",
            whiteSpace: "pre-wrap"
          }}>
            {this.state.error?.toString()}
          </pre>
          <button
            onClick={() => window.location.reload()}
            style={{
              marginTop: "16px",
              padding: "8px 16px",
              background: "#2563EB",
              color: "#FFFFFF",
              border: "none",
              borderRadius: "6px",
              cursor: "pointer"
            }}
          >
            Reload Application
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
