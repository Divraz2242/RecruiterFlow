import React from "react";
import { 
  Activity, Linkedin, Mail, Sparkles, RefreshCw, Plus, 
  Send, User, ShieldCheck, CheckCircle2, AlertCircle, ChevronDown, ExternalLink, UserPlus, Users,
  LayoutDashboard, TableProperties, Terminal, Sliders, FileText, Columns3, UserCheck
} from "lucide-react";
import { buildLinkedInSearchUrl } from "./ScraperModal";

export default function GlobalHeader({
  activeView = "pipeline",
  onChangeView,
  telemetry,
  candidates,
  selectedCandidate,
  onSelectCandidate,
  onOpenCandidateDrawer,
  onNewCandidate,
  onOpenNewRecruiter,
  onOpenScraperModal,
  onSyncReplies,
  onRunFollowups,
  onRefresh
}) {
  const selectedCandidateObj = candidates.find(c => c._id === selectedCandidate) || candidates[0];

  const linkedinStatus = telemetry?.linkedinSession || {};
  const gmailStatus = telemetry?.gmailEngine || {};
  const aiStatus = telemetry?.aiEngine || {};
  const dailySent = gmailStatus.dailySent ?? 18;
  const dailyLimit = gmailStatus.dailyLimit ?? 50;
  const sentPercent = Math.min(Math.round((dailySent / dailyLimit) * 100), 100);

  function handleOpenLinkedInDirect(type = "posts") {
    const role = selectedCandidateObj?.primaryRole || "Java Developer";
    const url = buildLinkedInSearchUrl(type, role, 24);
    window.open(url, "_blank", "noopener,noreferrer");
  }

  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "pipeline", label: "Pipeline Stage Columns", icon: Columns3 },
    { id: "recruiters", label: "Recruiter Directory", icon: Users },
    { id: "inspector", label: "AI Email Inspector", icon: Sparkles },
    { id: "scraper", label: "LinkedIn Scraper", icon: Linkedin },
    { id: "console", label: "Streaming Console", icon: Terminal },
    { id: "candidates", label: "Candidate Profiles", icon: User }
  ];

  return (
    <header style={{
      background: "rgba(11, 17, 32, 0.95)",
      borderBottom: "1px solid var(--border-subtle)",
      padding: "12px 24px",
      display: "flex",
      flexDirection: "column",
      gap: "10px",
      position: "sticky",
      top: 0,
      zIndex: 30,
      backdropFilter: "blur(12px)"
    }}>
      {/* Top Bar: Brand, Heartbeat, Navigation Tabs */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "16px" }}>
        
        {/* Brand & Heartbeat */}
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div style={{
            width: "36px",
            height: "36px",
            borderRadius: "8px",
            background: "linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)",
            display: "grid",
            placeItems: "center",
            boxShadow: "0 0 15px rgba(99, 102, 241, 0.4)"
          }}>
            <Activity size={20} color="#FFFFFF" />
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span style={{ fontSize: "16px", fontWeight: "700", letterSpacing: "-0.02em", color: "#F8FAFC" }}>
                RecruitFlow
              </span>
              <span className="font-mono" style={{ fontSize: "12px", color: "var(--accent-primary)", fontWeight: "600" }}>
                // Ops Cockpit
              </span>
              <span className="pulse-dot" title="Live Heartbeat Active" />
            </div>
            <span style={{ fontSize: "11px", color: "var(--text-dim)" }}>
              Enterprise Autonomous Recruitment Engine
            </span>
          </div>
        </div>

        {/* Primary Workspace View Switcher Tabs */}
        <div style={{ display: "flex", gap: "4px", background: "rgba(15, 23, 42, 0.8)", padding: "4px", borderRadius: "8px", border: "1px solid var(--border-dim)" }}>
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onChangeView(item.id)}
                className={isActive ? "btn-primary" : "btn-ghost"}
                style={{ padding: "6px 12px", fontSize: "11px", borderRadius: "6px" }}
              >
                <Icon size={14} color={isActive ? "#FFFFFF" : "var(--text-muted)"} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* System Service Health Badges */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <div 
            className="acrylic-card" 
            onClick={() => handleOpenLinkedInDirect("posts")}
            style={{ padding: "4px 8px", display: "flex", alignItems: "center", gap: "6px", cursor: "pointer" }}
            title="Click to Open LinkedIn Search in New Tab"
          >
            <Linkedin size={13} color="#0A66C2" />
            <span className="font-mono" style={{ fontSize: "10px", color: "#34D399", fontWeight: "600" }}>
              Headless Ready
            </span>
            <ExternalLink size={10} color="var(--text-dim)" />
          </div>

          <div className="acrylic-card" style={{ padding: "4px 8px", display: "flex", alignItems: "center", gap: "6px" }}>
            <Mail size={13} color="#EA4335" />
            <span className="font-mono" style={{ fontSize: "10px", color: "#38BDF8", fontWeight: "600" }}>
              SMTP Connected
            </span>
          </div>

          <div className="acrylic-card" style={{ padding: "4px 8px", display: "flex", alignItems: "center", gap: "6px" }}>
            <Sparkles size={13} color="#C084FC" />
            <span className="font-mono" style={{ fontSize: "10px", color: "#FBBF24", fontWeight: "600" }}>
              Gemini 2.0 (142ms)
            </span>
          </div>

          <button className="btn-ghost" onClick={onRefresh} style={{ padding: "4px" }} title="Refresh All Telemetry & Data">
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      {/* Bottom Bar: Candidate Switcher & Quick Actions */}
      <div style={{
        display: "flex",
        justify: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: "12px",
        paddingTop: "6px",
        borderTop: "1px solid var(--border-dim)"
      }}>
        {/* Candidate Selector */}
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <User size={14} color="var(--text-muted)" />
            <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "500" }}>Active Candidate:</span>
          </div>
          
          <select 
            value={selectedCandidate} 
            onChange={(e) => onSelectCandidate(e.target.value)}
            style={{ fontWeight: "600", paddingRight: "28px", fontSize: "11px" }}
          >
            {candidates.map(c => (
              <option key={c._id} value={c._id}>
                {c.name} — {c.primaryRole}{c.experience ? ` (${c.experience})` : ""}
              </option>
            ))}
          </select>

          {selectedCandidateObj && (
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span className="tech-pill" style={{ background: "rgba(99, 102, 241, 0.15)", color: "#818CF8", borderColor: "rgba(99, 102, 241, 0.3)" }}>
                {selectedCandidateObj.workAuth || "H1B"}
              </span>
              <button 
                className="btn-ghost" 
                onClick={onOpenCandidateDrawer} 
                style={{ padding: "2px 6px", fontSize: "10px" }}
                title="Edit Current Candidate Profile"
              >
                Config Profile
              </button>
              <button 
                className="btn-secondary" 
                onClick={onNewCandidate} 
                style={{ padding: "2px 6px", fontSize: "10px" }}
                title="Add New Candidate Profile"
              >
                <UserPlus size={12} color="var(--accent-emerald)" />
                <span>+ Candidate</span>
              </button>
              <button 
                className="btn-primary" 
                onClick={onOpenNewRecruiter} 
                style={{ padding: "2px 8px", fontSize: "10px" }}
                title="Add Recruiter Record for Candidate"
              >
                <Plus size={12} />
                <span>+ Add Recruiter</span>
              </button>
            </div>
          )}
        </div>

        {/* Daily Send Capacity Progress Tracker & Action Buttons */}
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <div style={{ textAlign: "right" }}>
              <div className="font-mono" style={{ fontSize: "11px", fontWeight: "600", color: "var(--text-main)" }}>
                {dailySent} / {dailyLimit} sent
              </div>
            </div>
            <div style={{
              width: "50px",
              height: "5px",
              background: "#1E293B",
              borderRadius: "3px",
              overflow: "hidden"
            }}>
              <div style={{
                width: `${sentPercent}%`,
                height: "100%",
                background: "linear-gradient(90deg, #6366F1, #10B981)"
              }} />
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <button className="btn-secondary" onClick={() => handleOpenLinkedInDirect("posts")} style={{ fontSize: "11px", padding: "4px 8px" }}>
              <Linkedin size={13} color="#0A66C2" />
              <span>LinkedIn Search ↗</span>
            </button>

            <button className="btn-secondary" onClick={onOpenScraperModal} style={{ fontSize: "11px", padding: "4px 8px" }}>
              <Plus size={13} color="var(--accent-amber)" />
              <span>Scraper Config</span>
            </button>

            <button className="btn-secondary" onClick={onSyncReplies} style={{ fontSize: "11px", padding: "4px 8px" }}>
              <RefreshCw size={13} color="var(--accent-cyan)" />
              <span>Sync IMAP</span>
            </button>

            <button className="btn-primary" onClick={onRunFollowups} style={{ fontSize: "11px", padding: "4px 8px" }}>
              <Send size={13} />
              <span>Follow-Up Sweep</span>
            </button>
          </div>
        </div>

      </div>
    </header>
  );
}
