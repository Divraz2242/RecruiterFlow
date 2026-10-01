import React, { useState, useMemo } from "react";
import { 
  Search, ExternalLink, Copy, Check, Sparkles, Send, Trash2, 
  Filter, Download, CheckSquare, XCircle, Clock, FileText, Columns3, TableProperties, User, CheckCircle
} from "lucide-react";

export default function RecruiterTable({
  recruiters = [],
  selectedRowId,
  onSelectRow,
  selectedIds = [],
  onToggleSelect,
  onToggleSelectAll,
  onOpenDraft,
  onQuickSend,
  onDeleteRow,
  onBulkDispatch,
  onBulkExclude,
  onExportCsv
}) {
  const [viewMode, setViewMode] = useState("columns"); // "columns" (Kanban Stage Columns) | "table"
  const [activeTab, setActiveTab] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [copiedEmail, setCopiedEmail] = useState(null);

  function handleCopyEmail(email, e) {
    e.stopPropagation();
    navigator.clipboard.writeText(email);
    setCopiedEmail(email);
    setTimeout(() => setCopiedEmail(null), 2000);
  }

  const filteredRecruiters = useMemo(() => {
    return recruiters.filter(r => {
      if (activeTab === "pending" && r.emailSentStatus !== "pending" && r.emailSentStatus !== "ai_ready") return false;
      if (activeTab === "sent" && r.emailSentStatus !== "sent") return false;
      if (activeTab === "followup" && r.emailSentStatus !== "followup_sent") return false;
      if (activeTab === "replied" && r.emailSentStatus !== "replied") return false;
      if (activeTab === "excluded" && r.emailSentStatus !== "mismatched_role" && r.emailSentStatus !== "failed") return false;

      if (!searchTerm.trim()) return true;
      const term = searchTerm.toLowerCase();
      const nameMatch = r.recruiterName?.toLowerCase().includes(term);
      const emailMatch = r.recruiterEmail?.toLowerCase().includes(term);
      const companyMatch = r.company?.toLowerCase().includes(term);
      const roleMatch = r.role?.toLowerCase().includes(term);
      const techMatch = r.extractedTech?.some(t => t.toLowerCase().includes(term));

      return nameMatch || emailMatch || companyMatch || roleMatch || techMatch;
    });
  }, [recruiters, activeTab, searchTerm]);

  const allSelected = filteredRecruiters.length > 0 && filteredRecruiters.every(r => selectedIds.includes(r._id));

  function renderBadge(status) {
    const statusMap = {
      pending: { label: "PENDING", class: "badge-pending" },
      ai_ready: { label: "AI READY", class: "badge-ai_ready" },
      sent: { label: "SENT", class: "badge-sent" },
      followup_sent: { label: "FOLLOWUP 7D", class: "badge-followup_sent" },
      replied: { label: "REPLIED", class: "badge-replied" },
      mismatched_role: { label: "EXCLUDED", class: "badge-mismatched_role" },
      failed: { label: "FAILED", class: "badge-failed" }
    };
    const cfg = statusMap[status] || { label: status, class: "badge-pending" };
    return <span className={`badge ${cfg.class}`}>{cfg.label}</span>;
  }

  function formatAge(timestamp) {
    if (!timestamp) return "Just now";
    const date = new Date(timestamp);
    const diffHours = Math.round((new Date() - date) / (1000 * 60 * 60));
    if (diffHours < 1) return "< 1h ago";
    if (diffHours < 24) return `${diffHours}h ago`;
    const days = Math.floor(diffHours / 24);
    return `${days}d ago`;
  }

  const pipelineColumns = [
    {
      id: "pending_stage",
      title: "1. Pending Approval & AI Ready",
      badgeColor: "#FBBF24",
      items: filteredRecruiters.filter(r => r.emailSentStatus === "pending" || r.emailSentStatus === "ai_ready")
    },
    {
      id: "sent_stage",
      title: "2. Dispatched (Sent)",
      badgeColor: "#818CF8",
      items: filteredRecruiters.filter(r => r.emailSentStatus === "sent")
    },
    {
      id: "followup_stage",
      title: "3. Follow-Up Due (7d)",
      badgeColor: "#A78BFA",
      items: filteredRecruiters.filter(r => r.emailSentStatus === "followup_sent")
    },
    {
      id: "replied_stage",
      title: "4. Replied (IMAP)",
      badgeColor: "#34D399",
      items: filteredRecruiters.filter(r => r.emailSentStatus === "replied")
    },
    {
      id: "excluded_stage",
      title: "5. Excluded / C2C",
      badgeColor: "#FB7185",
      items: filteredRecruiters.filter(r => r.emailSentStatus === "mismatched_role" || r.emailSentStatus === "failed")
    }
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", position: "relative" }}>
      
      {/* Header Toolbar */}
      <div style={{
        padding: "12px 16px",
        borderBottom: "1px solid var(--border-subtle)",
        display: "flex",
        flexDirection: "column",
        gap: "12px",
        background: "rgba(11, 17, 32, 0.6)"
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "600", textTransform: "uppercase" }}>Layout:</span>
            <div style={{ display: "flex", background: "#090E1A", borderRadius: "6px", padding: "2px", border: "1px solid var(--border-dim)" }}>
              <button
                onClick={() => setViewMode("columns")}
                className={viewMode === "columns" ? "btn-primary" : "btn-ghost"}
                style={{ padding: "4px 10px", fontSize: "11px" }}
              >
                <Columns3 size={13} />
                <span>Stage Columns</span>
              </button>

              <button
                onClick={() => setViewMode("table")}
                className={viewMode === "table" ? "btn-primary" : "btn-ghost"}
                style={{ padding: "4px 10px", fontSize: "11px" }}
              >
                <TableProperties size={13} />
                <span>Table View</span>
              </button>
            </div>
          </div>

          {viewMode === "table" && (
            <div style={{ display: "flex", gap: "4px", overflowX: "auto" }}>
              {[
                { id: "all", label: "All", count: recruiters.length },
                { id: "pending", label: "Pending Approval", count: recruiters.filter(r => r.emailSentStatus === "pending" || r.emailSentStatus === "ai_ready").length },
                { id: "sent", label: "Sent", count: recruiters.filter(r => r.emailSentStatus === "sent").length },
                { id: "followup", label: "Follow-Up", count: recruiters.filter(r => r.emailSentStatus === "followup_sent").length },
                { id: "replied", label: "Replied", count: recruiters.filter(r => r.emailSentStatus === "replied").length },
                { id: "excluded", label: "Excluded", count: recruiters.filter(r => r.emailSentStatus === "mismatched_role" || r.emailSentStatus === "failed").length }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={activeTab === tab.id ? "btn-primary" : "btn-ghost"}
                  style={{ padding: "3px 8px", fontSize: "11px" }}
                >
                  <span>{tab.label}</span>
                  <span className="font-mono" style={{ opacity: 0.75, fontSize: "10px", background: "rgba(255, 255, 255, 0.15)", padding: "1px 4px", borderRadius: "3px" }}>
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>
          )}

          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <div style={{ position: "relative", width: "240px" }}>
              <Search size={13} color="var(--text-dim)" style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)" }} />
              <input
                type="text"
                placeholder="Search recruiters, emails, tech..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ width: "100%", paddingLeft: "28px", fontSize: "11px", height: "30px" }}
              />
            </div>
            <button className="btn-secondary" onClick={onExportCsv} title="Export CSV" style={{ height: "30px", padding: "0 8px" }}>
              <Download size={13} />
            </button>
          </div>

        </div>
      </div>

      {/* Stage Columns (Kanban Mode) */}
      {viewMode === "columns" ? (
        <div style={{
          flex: 1,
          display: "grid",
          gridTemplateColumns: "repeat(5, 1fr)",
          gap: "12px",
          padding: "12px",
          overflowX: "auto",
          overflowY: "hidden"
        }}>
          {pipelineColumns.map(col => (
            <div
              key={col.id}
              style={{
                background: "rgba(9, 14, 26, 0.6)",
                border: "1px solid var(--border-dim)",
                borderRadius: "8px",
                display: "flex",
                flexDirection: "column",
                overflow: "hidden"
              }}
            >
              <div style={{
                padding: "8px 12px",
                background: "rgba(15, 23, 42, 0.9)",
                borderBottom: "1px solid var(--border-dim)",
                display: "flex",
                justify: "space-between",
                alignItems: "center"
              }}>
                <span style={{ fontSize: "11px", fontWeight: "700", color: "#F8FAFC" }}>
                  {col.title}
                </span>
                <span className="font-mono" style={{
                  fontSize: "11px",
                  fontWeight: "700",
                  color: col.badgeColor,
                  background: "rgba(15, 23, 42, 0.8)",
                  padding: "2px 6px",
                  borderRadius: "4px",
                  border: "1px solid var(--border-subtle)"
                }}>
                  {col.items.length}
                </span>
              </div>

              <div style={{ flex: 1, overflowY: "auto", padding: "8px", display: "flex", flexDirection: "column", gap: "8px" }}>
                {col.items.length === 0 ? (
                  <div style={{ fontSize: "11px", color: "var(--text-dim)", textAlign: "center", padding: "24px 8px", fontStyle: "italic" }}>
                    No records in this stage
                  </div>
                ) : (
                  col.items.map(r => {
                    const isSelected = selectedIds.includes(r._id);
                    const isActiveRow = selectedRowId === r._id;
                    const isPending = r.emailSentStatus === "pending" || r.emailSentStatus === "ai_ready";

                    return (
                      <div
                        key={r._id}
                        onClick={() => onSelectRow(r._id)}
                        className="acrylic-card"
                        style={{
                          padding: "10px",
                          cursor: "pointer",
                          borderLeft: isActiveRow ? "3px solid var(--accent-primary)" : "1px solid var(--border-subtle)",
                          background: isSelected ? "rgba(99, 102, 241, 0.12)" : "rgba(15, 23, 42, 0.7)",
                          transition: "all 0.15s ease"
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "4px" }}>
                          <strong style={{ fontSize: "12px", color: "#F8FAFC" }}>{r.recruiterName || "Unknown"}</strong>
                          {r.linkedinUrl && (
                            <a
                              href={r.linkedinUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              style={{ color: "#0A66C2" }}
                            >
                              <ExternalLink size={11} />
                            </a>
                          )}
                        </div>

                        <div style={{ fontSize: "11px", color: "var(--text-muted)", marginBottom: "4px" }}>
                          {r.company || "Direct Hire"}
                        </div>
                        <div className="font-mono" style={{ fontSize: "10px", color: "#38BDF8", marginBottom: "6px", wordBreak: "break-all" }}>
                          {r.recruiterEmail}
                        </div>

                        <div style={{ fontSize: "11px", fontWeight: "600", color: "#E2E8F0", marginBottom: "4px" }}>
                          {r.role}
                        </div>
                        <div style={{ marginBottom: "8px" }}>
                          {(r.extractedTech || ["Java"]).slice(0, 2).map(t => (
                            <span key={t} className="tech-pill">{t}</span>
                          ))}
                        </div>

                        {/* Approve Button / Card Actions */}
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid var(--border-dim)", paddingTop: "6px" }}>
                          <span style={{ fontSize: "10px", color: "var(--text-dim)" }}>
                            {formatAge(r.timestamp)}
                          </span>
                          <div style={{ display: "flex", gap: "4px" }}>
                            {isPending ? (
                              <button 
                                className="btn-primary" 
                                onClick={(e) => { e.stopPropagation(); onQuickSend(r._id); }} 
                                style={{ padding: "2px 6px", fontSize: "10px" }}
                                title="Approve & Send Outreach Email Now"
                              >
                                <Send size={10} />
                                <span>Approve & Send</span>
                              </button>
                            ) : (
                              <>
                                <button className="btn-ghost" onClick={(e) => { e.stopPropagation(); onOpenDraft(r); }} style={{ padding: "2px 4px" }} title="Inspect Draft">
                                  <Sparkles size={12} color="var(--accent-cyan)" />
                                </button>
                                <button className="btn-ghost" onClick={(e) => { e.stopPropagation(); onQuickSend(r._id); }} style={{ padding: "2px 4px" }} title="Quick Send">
                                  <Send size={12} color="var(--accent-primary)" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (

        /* Compact Table View */
        <div className="table-container" style={{ flex: 1, overflowY: "auto" }}>
          <table className="cockpit-table">
            <thead>
              <tr>
                <th style={{ width: "36px", textAlign: "center" }}>
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={(e) => onToggleSelectAll(filteredRecruiters.map(r => r._id), e.target.checked)}
                  />
                </th>
                <th>Recruiter / Company</th>
                <th>Contact Email</th>
                <th>Target Role & Matched Tech</th>
                <th>Status</th>
                <th>Age</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredRecruiters.map(r => {
                const isSelected = selectedIds.includes(r._id);
                const isActiveRow = selectedRowId === r._id;
                const isPending = r.emailSentStatus === "pending" || r.emailSentStatus === "ai_ready";

                return (
                  <tr
                    key={r._id}
                    onClick={() => onSelectRow(r._id)}
                    className={`${isSelected ? "selected" : ""} ${isActiveRow ? "active-row" : ""}`}
                    style={{ cursor: "pointer", borderLeft: isActiveRow ? "3px solid var(--accent-primary)" : "3px solid transparent" }}
                  >
                    <td style={{ textAlign: "center" }} onClick={(e) => e.stopPropagation()}>
                      <input type="checkbox" checked={isSelected} onChange={() => onToggleSelect(r._id)} />
                    </td>
                    <td>
                      <strong style={{ color: "var(--text-main)", fontSize: "12px" }}>{r.recruiterName}</strong>
                      <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>{r.company}</div>
                    </td>
                    <td>
                      <span className="font-mono" style={{ fontSize: "11px", color: "#E2E8F0" }}>{r.recruiterEmail}</span>
                    </td>
                    <td>
                      <div style={{ fontWeight: "500", color: "#F1F5F9", fontSize: "12px" }}>{r.role}</div>
                      <div>
                        {(r.extractedTech || ["Java"]).slice(0, 3).map(tech => (
                          <span key={tech} className="tech-pill">{tech}</span>
                        ))}
                      </div>
                    </td>
                    <td>{renderBadge(r.emailSentStatus)}</td>
                    <td><span style={{ fontSize: "11px", color: "var(--text-dim)" }}>{formatAge(r.timestamp)}</span></td>
                    <td style={{ textAlign: "right" }} onClick={(e) => e.stopPropagation()}>
                      {isPending ? (
                        <button className="btn-primary" onClick={() => onQuickSend(r._id)} style={{ padding: "4px 8px", fontSize: "11px" }}>
                          <Send size={11} />
                          <span>Approve & Send</span>
                        </button>
                      ) : (
                        <>
                          <button className="btn-ghost" onClick={() => onOpenDraft(r)}><Sparkles size={13} color="var(--accent-cyan)" /></button>
                          <button className="btn-ghost" onClick={() => onQuickSend(r._id)}><Send size={13} color="var(--accent-primary)" /></button>
                          <button className="btn-ghost" onClick={() => onDeleteRow(r._id)}><Trash2 size={13} color="var(--accent-rose)" /></button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Floating Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="floating-bulk-bar">
          <span className="font-mono" style={{ fontSize: "12px", color: "#F8FAFC", fontWeight: "600" }}>
            {selectedIds.length} Selected
          </span>
          <div style={{ height: "16px", width: "1px", background: "var(--border-subtle)" }} />
          
          <button className="btn-primary" onClick={() => onBulkDispatch(selectedIds)}>
            <Send size={13} />
            <span>Approve & Dispatch Selected ({selectedIds.length})</span>
          </button>

          <button className="btn-secondary" onClick={() => onBulkExclude(selectedIds)}>
            <XCircle size={13} color="var(--accent-rose)" />
            <span>Mark Excluded</span>
          </button>
        </div>
      )}

    </div>
  );
}
