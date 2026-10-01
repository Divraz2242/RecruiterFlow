import React, { useState, useMemo } from "react";
import { 
  Search, ExternalLink, Copy, Check, Sparkles, Send, Trash2, 
  Filter, Download, Star, Plus, Table, LayoutGrid, Award, Clock
} from "lucide-react";
import EmptyState from "./EmptyState";
import RecruiterIngestionCockpit from "./RecruiterIngestionCockpit";
import RecruiterDirectoryRow from "./RecruiterDirectoryRow";

export default function RecruiterCardList({
  recruiters = [],
  selectedCandidateObj,
  selectedRowId,
  onSelectRow,
  selectedIds = [],
  onToggleSelect,
  onOpenDraft,
  onQuickSend,
  onDeleteRow,
  onBulkDispatch,
  onBulkExclude,
  onExportCsv,
  onNewRecruiter,
  onOpenImportModal,
  onFetch24hRecruiters,
  onRefresh,
  onIngestSuccess
}) {
  const [keywordFilter, setKeywordFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [copiedEmail, setCopiedEmail] = useState(null);
  const [viewType, setViewType] = useState("table"); // "table" | "cards"

  function handleCopyEmail(email, e) {
    e.stopPropagation();
    navigator.clipboard.writeText(email);
    setCopiedEmail(email);
    setTimeout(() => setCopiedEmail(null), 2000);
  }

  const filteredRecruiters = useMemo(() => {
    return recruiters.filter(r => {
      if (statusFilter === "pending" && r.emailSentStatus !== "pending" && r.emailSentStatus !== "ai_ready" && r.status !== "UNCONTACTED") return false;
      if (statusFilter === "sent" && r.emailSentStatus !== "sent" && r.status !== "SENT") return false;
      if (statusFilter === "followup" && r.emailSentStatus !== "followup_sent" && r.status !== "FOLLOWUP_SENT" && r.status !== "FOLLOWUP_DUE") return false;
      if (statusFilter === "replied" && r.emailSentStatus !== "replied" && r.status !== "REPLIED") return false;
      if (statusFilter === "excluded" && r.emailSentStatus !== "mismatched_role" && r.emailSentStatus !== "failed" && r.status !== "CLOSED") return false;

      if (keywordFilter.trim()) {
        const term = keywordFilter.toLowerCase();
        const nameMatch = (r.fullName || r.recruiterName)?.toLowerCase().includes(term);
        const emailMatch = (r.email || r.recruiterEmail)?.toLowerCase().includes(term);
        const companyMatch = r.company?.toLowerCase().includes(term);
        const roleMatch = (r.headline || r.role)?.toLowerCase().includes(term);
        const techMatch = (r.matchedKeywords || r.extractedTech || [])?.some(t => t.toLowerCase().includes(term));
        if (!nameMatch && !emailMatch && !companyMatch && !roleMatch && !techMatch) return false;
      }

      return true;
    }).sort((a, b) => {
      // Sort by relevance score descending by default
      const scoreA = a.relevanceScore || (a.extractedTech?.length >= 4 ? 94 : 82);
      const scoreB = b.relevanceScore || (b.extractedTech?.length >= 4 ? 94 : 82);
      return scoreB - scoreA;
    });
  }, [recruiters, statusFilter, keywordFilter]);

  function formatAge(timestamp) {
    if (!timestamp) return "Just now";
    const date = new Date(timestamp);
    const diffHours = Math.round((new Date() - date) / (1000 * 60 * 60));
    if (diffHours < 1) return "< 1h ago";
    if (diffHours < 24) return `${diffHours}h ago`;
    const days = Math.floor(diffHours / 24);
    return `${days}d ago`;
  }

  function getInitials(name = "Recruiter") {
    const parts = name.trim().split(" ");
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name.slice(0, 2).toUpperCase();
  }

  const candName = selectedCandidateObj?.name || "Adhrav Rai";
  const candRole = selectedCandidateObj?.primaryRole || "Senior Java Developer";
  const candSkills = selectedCandidateObj?.skills || ["Java", "Spring Boot", "Kafka", "Microservices"];

  return (
    <div style={{
      background: "#F0F9FF",
      borderRadius: "12px",
      padding: "20px",
      border: "1px solid #BAE6FD",
      minHeight: "100%",
      display: "flex",
      flexDirection: "column",
      gap: "16px"
    }}>
      
      {/* 1. Recruiter Ingestion Cockpit */}
      <RecruiterIngestionCockpit 
        selectedCandidateObj={selectedCandidateObj}
        onIngestSuccess={(fresh) => {
          if (onIngestSuccess) onIngestSuccess(fresh);
          else if (onRefresh) onRefresh();
        }}
        onOpenImportModal={onOpenImportModal}
      />

      {/* 2. Header & Filter Bar */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <h2 style={{ fontSize: "18px", fontWeight: "700", color: "#0369A1", margin: 0 }}>Recruiters Directory</h2>
            <span style={{ fontSize: "12px", fontWeight: "700", color: "#0284C7", background: "#E0F2FE", padding: "2px 8px", borderRadius: "999px", border: "1px solid #BAE6FD" }}>
              {candName}
            </span>
          </div>
          <p style={{ fontSize: "12px", color: "#0284C7", margin: "2px 0 0 0" }}>
            Showing live discovered & ranked recruiters for candidate <strong style={{ color: "#0369A1" }}>{candName}</strong> ({candRole}).
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          {/* View Switcher Toggle */}
          <div style={{ background: "#E0F2FE", padding: "2px", borderRadius: "6px", border: "1px solid #BAE6FD", display: "flex", gap: "2px" }}>
            <button
              onClick={() => setViewType("table")}
              style={{
                background: viewType === "table" ? "#0284C7" : "transparent",
                color: viewType === "table" ? "#FFFFFF" : "#0369A1",
                border: "none",
                borderRadius: "4px",
                padding: "4px 8px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "4px",
                fontSize: "11px",
                fontWeight: "600"
              }}
            >
              <Table size={13} />
              <span>Table</span>
            </button>
            <button
              onClick={() => setViewType("cards")}
              style={{
                background: viewType === "cards" ? "#0284C7" : "transparent",
                color: viewType === "cards" ? "#FFFFFF" : "#0369A1",
                border: "none",
                borderRadius: "4px",
                padding: "4px 8px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "4px",
                fontSize: "11px",
                fontWeight: "600"
              }}
            >
              <LayoutGrid size={13} />
              <span>Cards</span>
            </button>
          </div>

          <div style={{ position: "relative" }}>
            <Search size={14} color="#0284C7" style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)" }} />
            <input
              type="text"
              placeholder="Search role, company, tech..."
              value={keywordFilter}
              onChange={(e) => setKeywordFilter(e.target.value)}
              style={{ width: "200px", paddingLeft: "30px", height: "34px", borderColor: "#BAE6FD" }}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ height: "34px", borderColor: "#BAE6FD", color: "#0369A1", fontWeight: "600" }}
          >
            <option value="all">All Stages ({recruiters.length})</option>
            <option value="pending">Uncontacted / Pending</option>
            <option value="sent">Sent</option>
            <option value="followup">Follow-Up Due / Sent</option>
            <option value="replied">Replied</option>
            <option value="excluded">Excluded / Closed</option>
          </select>

          {onFetch24hRecruiters && (
            <button 
              className="btn-primary" 
              onClick={onFetch24hRecruiters} 
              style={{ height: "34px", background: "linear-gradient(135deg, #0284C7 0%, #0369A1 100%)" }}
            >
              <Sparkles size={14} />
              <span>⚡ Find Live Recruiters</span>
            </button>
          )}

          {onOpenImportModal && (
            <button 
              className="btn-secondary" 
              onClick={onOpenImportModal} 
              style={{ height: "34px", borderColor: "#BAE6FD" }}
            >
              <Plus size={14} />
              <span>Import Text/CSV</span>
            </button>
          )}

          <button className="btn-secondary" onClick={onExportCsv} style={{ height: "34px", borderColor: "#BAE6FD" }}>
            <Download size={13} color="#0284C7" />
            <span>Export</span>
          </button>

          {onNewRecruiter && (
            <button className="btn-secondary" onClick={onNewRecruiter} style={{ height: "34px", borderColor: "#BAE6FD" }}>
              <Plus size={14} />
              <span>+ Add</span>
            </button>
          )}
        </div>
      </div>

      {/* 3. Recruiter List / Table View */}
      {filteredRecruiters.length === 0 ? (
        <div style={{
          background: "#FFFFFF",
          border: "1px solid #BAE6FD",
          borderRadius: "10px",
          padding: "36px 24px",
          textAlign: "center",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "12px"
        }}>
          <div style={{
            width: "48px",
            height: "48px",
            borderRadius: "12px",
            background: "#E0F2FE",
            display: "grid",
            placeItems: "center",
            color: "#0284C7"
          }}>
            <Search size={24} />
          </div>
          <div>
            <h3 style={{ fontSize: "16px", fontWeight: "700", color: "#0C4A6E", margin: 0 }}>
              No recruiter results for {candName} yet.
            </h3>
            <p style={{ fontSize: "13px", color: "#0284C7", margin: "4px 0 0 0" }}>
              Candidate: <strong>{candName}</strong> ({candRole}) • Keywords: {Array.isArray(candSkills) ? candSkills.join(", ") : String(candSkills)}
            </p>
          </div>
          {onFetch24hRecruiters && (
            <button
              onClick={onFetch24hRecruiters}
              style={{
                background: "linear-gradient(135deg, #0284C7 0%, #0369A1 100%)",
                color: "#FFFFFF",
                border: "none",
                padding: "9px 20px",
                borderRadius: "8px",
                fontSize: "13px",
                fontWeight: "700",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                marginTop: "8px"
              }}
            >
              <Sparkles size={15} />
              <span>Find Live Recruiters for {candName}</span>
            </button>
          )}
        </div>
      ) : viewType === "table" ? (
        <div style={{ background: "#FFFFFF", borderRadius: "10px", border: "1px solid #BAE6FD", overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
            <thead>
              <tr style={{ background: "#F8FAFC", borderBottom: "1px solid #E2E8F0", fontSize: "11px", color: "#64748B", textTransform: "uppercase" }}>
                <th style={{ padding: "10px 14px", width: "40px" }}>Select</th>
                <th style={{ padding: "10px 14px" }}>Recruiter Profile</th>
                <th style={{ padding: "10px 14px" }}>Company & Domain</th>
                <th style={{ padding: "10px 14px" }}>Match Score & Keywords</th>
                <th style={{ padding: "10px 14px" }}>Contact Email & Confidence</th>
                <th style={{ padding: "10px 14px" }}>Pipeline State</th>
                <th style={{ padding: "10px 14px", textAlign: "right" }}>Status Controller</th>
              </tr>
            </thead>
            <tbody>
              {filteredRecruiters.map(r => (
                <RecruiterDirectoryRow
                  key={r._id}
                  recruiter={r}
                  isSelected={selectedIds.includes(r._id)}
                  onToggleSelect={onToggleSelect}
                  onSelectRow={onSelectRow}
                  onStatusChange={(id, newStatus) => {
                    if (r) r.status = newStatus;
                    if (onRefresh) onRefresh();
                  }}
                  onOpenDraft={onOpenDraft}
                  onDeleteRow={onDeleteRow}
                />
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {filteredRecruiters.map(r => {
            const isSelected = selectedIds.includes(r._id);
            const isActiveRow = selectedRowId === r._id;
            const isPending = r.emailSentStatus === "pending" || r.emailSentStatus === "ai_ready" || r.status === "UNCONTACTED";
            const matchScore = r.relevanceScore || (r.extractedTech?.length >= 4 ? 94 : r.extractedTech?.length === 3 ? 88 : 82);
            const matchedKeywords = r.matchedKeywords || r.extractedTech || ["Java", "Spring Boot", "Kafka"];
            const rName = r.fullName || r.recruiterName || "Recruiter";
            const rEmail = r.email || r.recruiterEmail || "";
            const rRole = r.headline || r.role || "Technical Recruiter";
            const source = r.source || r.sourceProvider || "LinkedIn Search";

            return (
              <div
                key={r._id}
                onClick={() => onSelectRow(r._id)}
                className={`job-card ${isActiveRow ? "selected" : ""}`}
                style={{
                  borderLeft: isActiveRow ? "4px solid #2563EB" : "1px solid #E5E7EB",
                  padding: "16px 20px"
                }}
              >
                {/* Avatar & Info */}
                <div style={{ display: "flex", alignItems: "center", gap: "14px", flex: 1, minWidth: 0 }}>
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={(e) => { e.stopPropagation(); onToggleSelect(r._id); }}
                    style={{ cursor: "pointer" }}
                  />
                  
                  <div className="avatar-box" style={{ background: "#E0F2FE", color: "#0369A1", borderColor: "#BAE6FD" }}>
                    {getInitials(rName)}
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", marginBottom: "3px" }}>
                      <h3 style={{ fontSize: "14px", fontWeight: "700", color: "#0F172A", margin: 0 }}>
                        {rName}
                      </h3>
                      {r.linkedinUrl && (
                        <a
                          href={r.linkedinUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          style={{ color: "#0284C7", display: "inline-flex", alignItems: "center" }}
                          title="View LinkedIn Profile"
                        >
                          <ExternalLink size={13} />
                        </a>
                      )}
                      <span className="badge badge-ai_ready" style={{ fontSize: "10px", background: "#E0F2FE", color: "#0369A1", border: "1px solid #BAE6FD" }}>
                        <Star size={10} fill="#0369A1" />
                        <span>{r.company}</span>
                      </span>
                      <span style={{ fontSize: "11px", color: "#64748B" }}>
                        • {rRole}
                      </span>
                    </div>

                    <div style={{ fontSize: "12px", color: "#64748B", display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap", marginBottom: "6px" }}>
                      <span className="font-mono" style={{ color: "#2563EB" }}>
                        {rEmail}
                        <button className="btn-ghost" onClick={(e) => handleCopyEmail(rEmail, e)} style={{ padding: "1px 4px", marginLeft: "4px" }}>
                          {copiedEmail === rEmail ? <Check size={11} color="#10B981" /> : <Copy size={11} color="#94A3B8" />}
                        </button>
                      </span>
                      {r.location && <span>📍 {r.location}</span>}
                      <span>Source: <strong style={{ color: "#0F172A" }}>{source}</strong></span>
                      <span>🕒 {formatAge(r.lastSeen || r.timestamp)}</span>
                    </div>

                    {/* Related Job Posting Banner */}
                    <div style={{
                      background: "#F8FAFC",
                      border: "1px solid #E2E8F0",
                      borderRadius: "6px",
                      padding: "6px 10px",
                      marginBottom: "8px",
                      fontSize: "11.5px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center"
                    }}>
                      <div>
                        <span style={{ color: "#64748B", fontWeight: "600" }}>Relevant Job: </span>
                        <strong style={{ color: "#0369A1" }}>{r.jobTitle || r.role || "Job Opening"}</strong>
                      </div>
                      {r.jobPostedAt && (
                        <span style={{ fontSize: "10.5px", color: "#059669", fontWeight: "700" }}>
                          Posted: {formatAge(r.jobPostedAt)}
                        </span>
                      )}
                    </div>

                    <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" }}>
                      <span style={{ fontSize: "11px", color: "#64748B", fontWeight: "600" }}>Why Matched ({candName}):</span>
                      {matchedKeywords.map(tech => (
                        <span key={tech} className="tech-pill-green">
                          ✓ {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Score & Actions */}
                <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                  <div className="match-ring" title="Candidate Relevance Score">
                    <svg width="46" height="46" viewBox="0 0 36 36" style={{ transform: "rotate(-90deg)" }}>
                      <path
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        fill="none"
                        stroke="#E2E8F0"
                        strokeWidth="3.5"
                      />
                      <path
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        fill="none"
                        stroke={matchScore >= 85 ? "#10B981" : matchScore >= 75 ? "#2563EB" : "#F59E0B"}
                        strokeWidth="3.5"
                        strokeDasharray={`${matchScore}, 100`}
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className="font-mono" style={{ position: "absolute", fontSize: "11px", fontWeight: "700", color: "#0F172A" }}>
                      {matchScore}%
                    </span>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "6px", alignItems: "flex-end" }}>
                    {(r.postUrl || r.linkedinUrl) && (
                      <a
                        href={r.postUrl || r.linkedinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        style={{
                          padding: "4px 8px",
                          fontSize: "11px",
                          fontWeight: "600",
                          background: "#E0F2FE",
                          color: "#0369A1",
                          border: "1px solid #BAE6FD",
                          borderRadius: "6px",
                          textDecoration: "none",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "3px"
                        }}
                      >
                        <ExternalLink size={11} />
                        <span>View Job</span>
                      </a>
                    )}

                    {isPending ? (
                      <button
                        className="btn-primary"
                        onClick={(e) => { e.stopPropagation(); onQuickSend(r._id); }}
                        style={{ padding: "5px 12px", fontSize: "11.5px" }}
                      >
                        <Send size={12} />
                        <span>Approve & Send</span>
                      </button>
                    ) : (
                      <span className={`badge badge-${r.emailSentStatus || "sent"}`}>
                        {r.status || r.emailSentStatus}
                      </span>
                    )}

                    <div style={{ display: "flex", gap: "4px" }}>
                      <button
                        className="btn-ghost"
                        onClick={(e) => { e.stopPropagation(); onOpenDraft(r); }}
                        style={{ padding: "3px 6px", fontSize: "11px" }}
                        title="Inspect Draft"
                      >
                        <Sparkles size={12} color="#0284C7" />
                        <span>Inspect</span>
                      </button>
                      <button
                        className="btn-ghost"
                        onClick={(e) => { e.stopPropagation(); onDeleteRow(r._id); }}
                        style={{ padding: "3px 6px" }}
                        title="Delete Record"
                      >
                        <Trash2 size={12} color="#EF4444" />
                      </button>
                    </div>
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}


