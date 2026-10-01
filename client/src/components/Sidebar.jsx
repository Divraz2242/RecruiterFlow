import React from "react";
import { 
  Sparkles, LayoutDashboard, Users, UserCheck, Briefcase, Send, 
  GitPullRequest, Clock, BarChart3, Settings, LogOut, ChevronRight
} from "lucide-react";

export default function Sidebar({ activeView, onChangeView, recruitersCount = 0 }) {
  const mainNav = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "recruiters", label: "Recruiters", icon: Users, badge: recruitersCount > 0 ? recruitersCount : undefined },
    { id: "candidates", label: "Candidates", icon: UserCheck },
    { id: "jobs", label: "Jobs", icon: Briefcase },
    { id: "outreach", label: "Outreach", icon: Send },
    { id: "pipeline", label: "Pipeline", icon: GitPullRequest },
    { id: "followups", label: "Follow-ups", icon: Clock },
    { id: "analytics", label: "Analytics", icon: BarChart3 },
    { id: "settings", label: "Settings", icon: Settings }
  ];

  return (
    <aside className="sidebar">
      
      {/* Brand Logo Header */}
      <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "4px 6px", marginBottom: "24px" }}>
        <div style={{
          width: "34px",
          height: "34px",
          borderRadius: "9px",
          background: "#2563EB",
          display: "grid",
          placeItems: "center",
          boxShadow: "0 2px 6px rgba(37, 99, 235, 0.3)",
          flexShrink: 0
        }}>
          <Sparkles size={18} color="#FFFFFF" />
        </div>
        <div>
          <h1 style={{ fontSize: "15px", fontWeight: "800", color: "#0F172A", letterSpacing: "-0.02em", lineHeight: "1.2" }}>
            RecruitFlow <span style={{ color: "#2563EB" }}>AI</span>
          </h1>
          <span style={{ fontSize: "10px", color: "#64748B", display: "block" }}>
            Enterprise Hiring Platform
          </span>
        </div>
      </div>

      {/* Navigation Menu */}
      <div style={{ display: "flex", flexDirection: "column", gap: "2px", flex: 1 }}>
        <span style={{ fontSize: "10px", fontWeight: "700", color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.08em", padding: "0 8px", marginBottom: "6px" }}>
          Navigation
        </span>

        {mainNav.map(item => {
          const Icon = item.icon;
          const isActive = activeView === item.id || (activeView === "inspector" && item.id === "outreach") || (activeView === "scraper" && item.id === "recruiters") || (activeView === "console" && item.id === "dashboard");
          return (
            <button
              key={item.id}
              onClick={() => onChangeView(item.id)}
              className={`sidebar-nav-item ${isActive ? "active" : ""}`}
            >
              <Icon size={16} color={isActive ? "#1D4ED8" : "#64748B"} />
              <span>{item.label}</span>
              {item.badge !== undefined && (
                <span className="sidebar-badge">{item.badge}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* User Profile Footer */}
      <div style={{
        marginTop: "auto",
        background: "#F8FAFC",
        border: "1px solid #E2E8F0",
        borderRadius: "10px",
        padding: "10px 12px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "10px"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
          <div style={{
            width: "32px",
            height: "32px",
            borderRadius: "50%",
            background: "#DBEAFE",
            color: "#1E40AF",
            display: "grid",
            placeItems: "center",
            fontWeight: "700",
            fontSize: "12px",
            flexShrink: 0
          }}>
            DV
          </div>
          <div style={{ overflow: "hidden" }}>
            <h4 style={{ fontSize: "12px", fontWeight: "700", color: "#0F172A", textOverflow: "ellipsis", overflow: "hidden", whiteSpace: "nowrap" }}>
              Divit
            </h4>
            <span style={{ fontSize: "10.5px", color: "#64748B", display: "block" }}>
              Recruiting Lead
            </span>
          </div>
        </div>
        <button className="btn-ghost" title="Logout" style={{ padding: "4px", color: "#94A3B8" }}>
          <LogOut size={15} />
        </button>
      </div>

    </aside>
  );
}
