import React, { useState, useRef, useEffect } from "react";
import { 
  Search, Bell, User, Plus, UserPlus, Linkedin, Send, RefreshCw, Menu, 
  Settings, LogOut, CheckCircle2, ShieldCheck, Mail, Sparkles, Clock, X, ChevronRight 
} from "lucide-react";
import { buildLinkedInSearchUrl } from "./ScraperModal";

export default function TopHeader({
  title = "Dashboard",
  subtitle = "Overview of your recruitment pipeline.",
  candidates = [],
  selectedCandidate,
  onSelectCandidate,
  onOpenCandidateDrawer,
  onNewCandidate,
  onNewRecruiter,
  onOpenScraperModal,
  onSyncReplies,
  onRunFollowups,
  onRefresh,
  onToggleMobileMenu,
  onChangeView,
  onOpenImportModal,
  onFetch24hRecruiters
}) {
  const selectedCandidateObj = candidates.find(c => c._id === selectedCandidate) || candidates[0];

  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState([
    {
      id: 1,
      title: "Gmail OAuth 2.0 Connected",
      desc: "divitrazdan1999@gmail.com authenticated for production dispatches.",
      time: "2m ago",
      type: "success"
    },
    {
      id: 2,
      title: "Cold Email Dispatched",
      desc: "Sent to Marcus Vance (Stripe) following Section 5.2 blueprint.",
      time: "15m ago",
      type: "mail"
    },
    {
      id: 3,
      title: "Gemini 2.0 Keyword Engine",
      desc: "Extracted top 3 tech keywords from job description.",
      time: "1h ago",
      type: "ai"
    },
    {
      id: 4,
      title: "7-Day Follow-Up Sweep Ready",
      desc: "1 thread eligible for automated thread follow-up sweep.",
      time: "3h ago",
      type: "clock"
    }
  ]);

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  // Close dropdowns when clicking outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setIsNotificationsOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setIsProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function handleOpenLinkedInDirect(type = "posts") {
    const role = selectedCandidateObj?.primaryRole || "Java Developer";
    const url = buildLinkedInSearchUrl(type, role, 24);
    window.open(url, "_blank", "noopener,noreferrer");
  }

  function handleClearNotifications() {
    setNotifications([]);
  }

  return (
    <header style={{
      padding: "14px 28px",
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      borderBottom: "1px solid #E5E7EB",
      background: "#FFFFFF",
      position: "sticky",
      top: 0,
      zIndex: 40,
      boxShadow: "0 1px 2px rgba(0, 0, 0, 0.03)"
    }}>
      {/* Title & Subtitle */}
      <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
        <button 
          className="btn-ghost mobile-menu-btn" 
          onClick={onToggleMobileMenu} 
          style={{ display: "none", padding: "6px" }}
        >
          <Menu size={18} />
        </button>
        <div>
          <h2 style={{ fontSize: "18px", fontWeight: "700", color: "#0F172A", letterSpacing: "-0.01em" }}>
            {title}
          </h2>
          <p style={{ fontSize: "12px", color: "#64748B", marginTop: "1px" }}>
            {subtitle}
          </p>
        </div>
      </div>

      {/* Right Controls */}
      <div style={{ display: "flex", alignItems: "center", gap: "8px", overflowX: "auto", flexShrink: 0, paddingBottom: "2px" }}>
        
        {/* Global Search */}
        <div style={{ position: "relative", flexShrink: 0 }}>
          <Search size={14} color="#94A3B8" style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)" }} />
          <input
            type="text"
            placeholder="Search..."
            style={{ width: "160px", paddingLeft: "30px", height: "34px", fontSize: "12px" }}
          />
        </div>

        {/* Candidate & Recruiter Add Actions */}
        <div style={{ display: "flex", alignItems: "center", gap: "6px", flexShrink: 0 }}>
          <User size={14} color="#64748B" />
          <select
            value={selectedCandidate}
            onChange={(e) => onSelectCandidate(e.target.value)}
            style={{ fontWeight: "600", fontSize: "12px", height: "34px", borderRadius: "7px", maxWidth: "220px", textOverflow: "ellipsis" }}
          >
            {candidates.map(c => (
              <option key={c._id} value={c._id}>
                {c.name} ({c.primaryRole}{c.experience ? ` • ${c.experience}` : ""})
              </option>
            ))}
          </select>

          <button className="btn-secondary" onClick={onNewCandidate} style={{ height: "34px", padding: "0 10px", fontSize: "12px", whiteSpace: "nowrap", flexShrink: 0 }}>
            <UserPlus size={13} color="#10B981" />
            <span style={{ whiteSpace: "nowrap" }}>Candidate</span>
          </button>

          <button className="btn-secondary" onClick={onNewRecruiter} style={{ height: "34px", padding: "0 10px", fontSize: "12px", whiteSpace: "nowrap", flexShrink: 0 }}>
            <Plus size={13} color="#2563EB" />
            <span style={{ whiteSpace: "nowrap" }}>Recruiter</span>
          </button>
        </div>

        {/* Quick Actions */}
        <div style={{ display: "flex", alignItems: "center", gap: "6px", flexShrink: 0 }}>
          {onFetch24hRecruiters && (
            <button 
              className="btn-primary" 
              onClick={onFetch24hRecruiters} 
              style={{ height: "34px", padding: "0 11px", fontSize: "12px", background: "linear-gradient(135deg, #0284C7 0%, #0369A1 100%)", whiteSpace: "nowrap", flexShrink: 0, fontWeight: "600" }}
              title="Fetch fresh LinkedIn recruiter posts from the last 24 hours for target role"
            >
              <Sparkles size={13} color="#FFFFFF" />
              <span style={{ whiteSpace: "nowrap" }}>⚡ Find Live Recruiters</span>
            </button>
          )}

          {onOpenImportModal && (
            <button 
              className="btn-secondary" 
              onClick={onOpenImportModal} 
              style={{ height: "34px", padding: "0 10px", fontSize: "12px", background: "#F0F9FF", borderColor: "#BAE6FD", color: "#0284C7", whiteSpace: "nowrap", flexShrink: 0, fontWeight: "600" }}
            >
              <Sparkles size={13} color="#0284C7" />
              <span style={{ whiteSpace: "nowrap" }}>Import LinkedIn</span>
            </button>
          )}

          <button className="btn-secondary" onClick={() => handleOpenLinkedInDirect("posts")} style={{ height: "34px", padding: "0 10px", fontSize: "12px", whiteSpace: "nowrap", flexShrink: 0 }}>
            <Linkedin size={13} color="#0A66C2" />
            <span style={{ whiteSpace: "nowrap" }}>Search LinkedIn ↗</span>
          </button>

          <button className="btn-primary" onClick={onRunFollowups} style={{ height: "34px", padding: "0 12px", fontSize: "12px", whiteSpace: "nowrap", flexShrink: 0 }}>
            <Send size={13} />
            <span style={{ whiteSpace: "nowrap" }}>Follow-Ups</span>
          </button>
        </div>

        {/* Notification Bell & User Avatar Controls */}
        <div style={{ display: "flex", alignItems: "center", gap: "10px", borderLeft: "1px solid #E2E8F0", paddingLeft: "10px", flexShrink: 0, position: "relative" }}>
          
          {/* Notification Bell */}
          <div ref={notifRef} style={{ position: "relative" }}>
            <button 
              className="btn-ghost" 
              onClick={() => { setIsNotificationsOpen(!isNotificationsOpen); setIsProfileOpen(false); }}
              style={{ padding: "6px", position: "relative", borderRadius: "8px", background: isNotificationsOpen ? "#F1F5F9" : "transparent" }} 
              title="Notifications"
            >
              <Bell size={17} color={isNotificationsOpen ? "#2563EB" : "#64748B"} />
              {notifications.length > 0 && (
                <span style={{
                  position: "absolute",
                  top: "4px",
                  right: "4px",
                  width: "7px",
                  height: "7px",
                  background: "#EF4444",
                  borderRadius: "50%",
                  border: "1px solid #FFFFFF"
                }} />
              )}
            </button>

            {/* Notification Popover Dropdown */}
            {isNotificationsOpen && (
              <div style={{
                position: "absolute",
                top: "44px",
                right: 0,
                width: "320px",
                background: "#FFFFFF",
                borderRadius: "12px",
                border: "1px solid #E5E7EB",
                boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.05)",
                zIndex: 100,
                overflow: "hidden"
              }}>
                <div style={{
                  padding: "12px 16px",
                  borderBottom: "1px solid #F1F5F9",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  background: "#F8FAFC"
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <Bell size={14} color="#2563EB" />
                    <span style={{ fontSize: "13px", fontWeight: "700", color: "#0F172A" }}>
                      Notifications
                    </span>
                    <span style={{ fontSize: "10px", background: "#EFF6FF", color: "#2563EB", fontWeight: "700", padding: "1px 6px", borderRadius: "10px" }}>
                      {notifications.length}
                    </span>
                  </div>

                  {notifications.length > 0 && (
                    <button 
                      onClick={handleClearNotifications}
                      style={{ background: "none", border: "none", fontSize: "11px", color: "#64748B", cursor: "pointer", fontWeight: "500" }}
                    >
                      Clear all
                    </button>
                  )}
                </div>

                <div style={{ maxHeight: "280px", overflowY: "auto" }}>
                  {notifications.length === 0 ? (
                    <div style={{ padding: "24px", textAlign: "center", color: "#94A3B8", fontSize: "12px" }}>
                      No new notifications
                    </div>
                  ) : (
                    notifications.map(item => (
                      <div key={item.id} style={{
                        padding: "12px 16px",
                        borderBottom: "1px solid #F1F5F9",
                        display: "flex",
                        gap: "10px",
                        alignItems: "flex-start",
                        transition: "background 0.15s ease",
                        cursor: "pointer"
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = "#F8FAFC"}
                      onMouseLeave={(e) => e.currentTarget.style.background = "#FFFFFF"}
                      >
                        <div style={{ marginTop: "2px" }}>
                          {item.type === "success" && <ShieldCheck size={15} color="#10B981" />}
                          {item.type === "mail" && <Mail size={15} color="#2563EB" />}
                          {item.type === "ai" && <Sparkles size={15} color="#8B5CF6" />}
                          {item.type === "clock" && <Clock size={15} color="#F59E0B" />}
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <span style={{ fontSize: "12px", fontWeight: "700", color: "#0F172A" }}>{item.title}</span>
                            <span style={{ fontSize: "10px", color: "#94A3B8" }}>{item.time}</span>
                          </div>
                          <p style={{ fontSize: "11.5px", color: "#475569", marginTop: "2px", lineHeight: "1.4" }}>
                            {item.desc}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* User Profile Avatar */}
          <div ref={profileRef} style={{ position: "relative" }}>
            <button
              onClick={() => { setIsProfileOpen(!isProfileOpen); setIsNotificationsOpen(false); }}
              style={{
                background: "none",
                border: "none",
                padding: 0,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "4px"
              }}
              title="User Profile & Settings"
            >
              <div style={{
                width: "34px",
                height: "34px",
                borderRadius: "50%",
                background: "linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)",
                display: "grid",
                placeItems: "center",
                fontWeight: "700",
                fontSize: "12px",
                color: "#FFFFFF",
                flexShrink: 0,
                boxShadow: isProfileOpen ? "0 0 0 3px rgba(37, 99, 235, 0.3)" : "none",
                transition: "all 0.15s ease"
              }}>
                DV
              </div>
            </button>

            {/* Profile Popover Dropdown */}
            {isProfileOpen && (
              <div style={{
                position: "absolute",
                top: "44px",
                right: 0,
                width: "260px",
                background: "#FFFFFF",
                borderRadius: "12px",
                border: "1px solid #E5E7EB",
                boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.05)",
                zIndex: 100,
                overflow: "hidden"
              }}>
                {/* Profile Card Header */}
                <div style={{
                  padding: "16px",
                  background: "linear-gradient(135deg, #EFF6FF 0%, #F8FAFC 100%)",
                  borderBottom: "1px solid #E2E8F0"
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <div style={{
                      width: "40px",
                      height: "40px",
                      borderRadius: "50%",
                      background: "linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)",
                      display: "grid",
                      placeItems: "center",
                      fontWeight: "700",
                      fontSize: "14px",
                      color: "#FFFFFF"
                    }}>
                      DV
                    </div>
                    <div>
                      <h4 style={{ fontSize: "14px", fontWeight: "700", color: "#0F172A" }}>
                        Divit
                      </h4>
                      <span style={{ fontSize: "11px", color: "#64748B", display: "block" }}>
                        Recruiting Operations Lead
                      </span>
                    </div>
                  </div>

                  <div style={{
                    marginTop: "12px",
                    background: "#FFFFFF",
                    border: "1px solid #BBF7D0",
                    borderRadius: "6px",
                    padding: "6px 10px",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    fontSize: "11px",
                    color: "#15803D"
                  }}>
                    <ShieldCheck size={14} />
                    <span style={{ fontWeight: "600" }}>Gmail OAuth 2.0 Connected</span>
                  </div>
                </div>

                {/* Profile Menu Items */}
                <div style={{ padding: "6px" }}>
                  <button
                    onClick={() => {
                      if (onChangeView) onChangeView("settings");
                      setIsProfileOpen(false);
                    }}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      background: "none",
                      border: "none",
                      borderRadius: "6px",
                      fontSize: "12px",
                      color: "#334155",
                      cursor: "pointer",
                      textAlign: "left"
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = "#F1F5F9"}
                    onMouseLeave={(e) => e.currentTarget.style.background = "none"}
                  >
                    <Settings size={15} color="#64748B" />
                    <span style={{ flex: 1, fontWeight: "500" }}>System & Gmail Settings</span>
                    <ChevronRight size={13} color="#94A3B8" />
                  </button>

                  <button
                    onClick={() => {
                      onRefresh && onRefresh();
                      setIsProfileOpen(false);
                    }}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      background: "none",
                      border: "none",
                      borderRadius: "6px",
                      fontSize: "12px",
                      color: "#334155",
                      cursor: "pointer",
                      textAlign: "left"
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = "#F1F5F9"}
                    onMouseLeave={(e) => e.currentTarget.style.background = "none"}
                  >
                    <RefreshCw size={15} color="#64748B" />
                    <span style={{ flex: 1, fontWeight: "500" }}>Refresh Telemetry</span>
                  </button>

                  <div style={{ height: "1px", background: "#F1F5F9", margin: "4px 0" }} />

                  <button
                    onClick={() => {
                      alert("Cockpit session active as Divit (Recruiting Lead).");
                      setIsProfileOpen(false);
                    }}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      background: "none",
                      border: "none",
                      borderRadius: "6px",
                      fontSize: "12px",
                      color: "#DC2626",
                      cursor: "pointer",
                      textAlign: "left"
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = "#FEF2F2"}
                    onMouseLeave={(e) => e.currentTarget.style.background = "none"}
                  >
                    <LogOut size={15} color="#DC2626" />
                    <span style={{ fontWeight: "600" }}>Sign Out</span>
                  </button>
                </div>

              </div>
            )}
          </div>

        </div>

      </div>
    </header>
  );
}
