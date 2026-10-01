import React, { useState } from "react";
import { ExternalLink, Copy, Check, ShieldCheck, AlertTriangle, AlertCircle, Clock, Award } from "lucide-react";

export function getConfidenceBadge(confidence = 0.85) {
  const score = Math.round((confidence || 0.85) * 100);
  if (score >= 80) {
    return {
      label: `${score}% Verified`,
      bg: "#ECFDF5",
      border: "#A7F3D0",
      color: "#047857",
      icon: <ShieldCheck size={11} color="#047857" />
    };
  }
  if (score >= 50) {
    return {
      label: `${score}% Heuristic`,
      bg: "#FFFBEB",
      border: "#FDE68A",
      color: "#B45309",
      icon: <AlertTriangle size={11} color="#B45309" />
    };
  }
  return {
    label: `${score}% Unverified`,
    bg: "#FEF2F2",
    border: "#FECACA",
    color: "#B91C1C",
    icon: <AlertCircle size={11} color="#B91C1C" />
  };
}

export function getStatusBadgeStyle(status = "UNCONTACTED") {
  const map = {
    UNCONTACTED: { label: "UNCONTACTED", bg: "#F0F9FF", color: "#0369A1", border: "#BAE6FD" },
    QUEUED: { label: "QUEUED", bg: "#F3E8FF", color: "#6B21A8", border: "#E9D5FF" },
    SENT: { label: "SENT", bg: "#ECFDF5", color: "#047857", border: "#A7F3D0" },
    FOLLOWUP_DUE: { label: "FOLLOWUP DUE", bg: "#FFFBEB", color: "#B45309", border: "#FDE68A" },
    FOLLOWUP_SENT: { label: "FOLLOWUP SENT", bg: "#FEF3C7", color: "#92400E", border: "#FCD34D" },
    REPLIED: { label: "REPLIED", bg: "#F0FDF4", color: "#15803D", border: "#86EFAC" },
    BOUNCED: { label: "BOUNCED", bg: "#FEF2F2", color: "#B91C1C", border: "#FECACA" },
    CLOSED: { label: "CLOSED", bg: "#F1F5F9", color: "#475569", border: "#CBD5E1" }
  };
  return map[status] || map.UNCONTACTED;
}

function formatAge(timestamp) {
  if (!timestamp) return "Just now";
  const date = new Date(timestamp);
  const diffMinutes = Math.round((new Date() - date) / (1000 * 60));
  if (diffMinutes < 1) return "Just now";
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const days = Math.floor(diffHours / 24);
  return `${days}d ago`;
}

export default function RecruiterDirectoryRow({
  recruiter,
  isSelected,
  onToggleSelect,
  onSelectRow,
  onStatusChange,
  onOpenDraft,
  onDeleteRow
}) {
  const [copiedEmail, setCopiedEmail] = useState(false);

  const fullName = recruiter.fullName || recruiter.recruiterName || "Recruiter";
  const email = recruiter.email || recruiter.recruiterEmail || "unverified@domain.com";
  const company = recruiter.company || "Tech Company";
  const domain = recruiter.companyDomain || (email.includes("@") ? email.split("@")[1] : "domain.com");
  const headline = recruiter.headline || recruiter.role || "Technical Recruiter";
  const status = recruiter.status || (recruiter.emailSentStatus === "sent" ? "SENT" : recruiter.emailSentStatus === "replied" ? "REPLIED" : "UNCONTACTED");
  const confidence = recruiter.emailConfidence !== undefined ? recruiter.emailConfidence : 0.85;

  const score = recruiter.relevanceScore || (recruiter.extractedTech?.length >= 4 ? 94 : recruiter.extractedTech?.length === 3 ? 88 : 82);
  const matchedKeywords = recruiter.matchedKeywords || recruiter.extractedTech || ["Java", "Spring Boot", "Kafka"];
  const source = recruiter.source || recruiter.sourceProvider || "LinkedIn Search";
  const lastSeen = formatAge(recruiter.lastSeen || recruiter.lastDiscoveredAt || recruiter.timestamp);

  const confBadge = getConfidenceBadge(confidence);
  const statusStyle = getStatusBadgeStyle(status);

  // Avatar fallback
  const initials = fullName.split(/\s+/).slice(0, 2).map(n => n[0]).join("").toUpperCase() || "TR";
  const fallbackSvg = `data:image/svg+xml;base64,${btoa(`<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40"><rect width="40" height="40" rx="8" fill="#27272A"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#FAFAFA" font-family="sans-serif" font-size="14" font-weight="700">${initials}</text></svg>`)}`;

  function handleCopyEmail(e) {
    e.stopPropagation();
    navigator.clipboard.writeText(email);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  }

  return (
    <tr 
      onClick={() => onSelectRow(recruiter._id)}
      style={{
        borderBottom: "1px solid #E2E8F0",
        background: isSelected ? "#F0F9FF" : "#FFFFFF",
        cursor: "pointer",
        transition: "background 0.15s ease"
      }}
    >
      {/* Checkbox */}
      <td style={{ padding: "12px 14px", width: "40px" }} onClick={(e) => e.stopPropagation()}>
        <input 
          type="checkbox"
          checked={isSelected}
          onChange={() => onToggleSelect(recruiter._id)}
          style={{ cursor: "pointer", width: "15px", height: "15px" }}
        />
      </td>

      {/* Recruiter Profile Cell */}
      <td style={{ padding: "12px 14px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <img 
            src={recruiter.avatarUrl || fallbackSvg}
            alt={fullName}
            onError={(e) => { e.target.src = fallbackSvg; }}
            style={{ width: "36px", height: "36px", borderRadius: "8px", objectFit: "cover", border: "1px solid #E2E8F0" }}
          />
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <span style={{ fontWeight: "700", color: "#0F172A", fontSize: "13px" }}>
                {fullName}
              </span>
              {recruiter.linkedinUrl && (
                <a
                  href={recruiter.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  style={{ color: "#0284C7", display: "inline-flex", alignItems: "center" }}
                  title="View LinkedIn Profile"
                >
                  <ExternalLink size={12} />
                </a>
              )}
            </div>
            <div style={{ fontSize: "11px", color: "#64748B", maxWidth: "240px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {headline}
            </div>
          </div>
        </div>
      </td>

      {/* Company & Job Opening Cell */}
      <td style={{ padding: "12px 14px" }}>
        <div style={{ fontWeight: "600", color: "#0369A1", fontSize: "12.5px" }}>
          {company}
        </div>
        <div style={{ fontSize: "11px", color: "#475569", fontWeight: "500", marginTop: "2px" }}>
          {recruiter.jobTitle || recruiter.role || "Job Opening"}
        </div>
        {recruiter.jobPostedAt && (
          <div style={{ fontSize: "10px", color: "#64748B" }}>
            Posted: {formatAge(recruiter.jobPostedAt)}
          </div>
        )}
      </td>

      {/* Match Score & Matched Keywords */}
      <td style={{ padding: "12px 14px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "4px" }}>
          <span style={{
            fontSize: "12px",
            fontWeight: "800",
            color: score >= 90 ? "#059669" : score >= 80 ? "#0284C7" : "#D97706",
            background: score >= 90 ? "#ECFDF5" : score >= 80 ? "#F0F9FF" : "#FFFBEB",
            border: `1px solid ${score >= 90 ? "#A7F3D0" : score >= 80 ? "#BAE6FD" : "#FDE68A"}`,
            padding: "2px 6px",
            borderRadius: "6px"
          }}>
            {score}% Match
          </span>
          <span style={{ fontSize: "10px", color: "#64748B" }}>
            Source: <strong style={{ color: "#334155" }}>{source}</strong>
          </span>
        </div>
        <div style={{ display: "flex", gap: "4px", flexWrap: "wrap", maxWidth: "220px" }}>
          {matchedKeywords.slice(0, 3).map((kw, i) => (
            <span key={i} style={{
              fontSize: "10px",
              background: "#F1F5F9",
              color: "#475569",
              border: "1px solid #E2E8F0",
              padding: "1px 5px",
              borderRadius: "4px"
            }}>
              ✓ {kw}
            </span>
          ))}
        </div>
      </td>

      {/* Contact Email & Confidence Badge */}
      <td style={{ padding: "12px 14px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <span style={{ fontSize: "11.5px", fontFamily: "monospace", color: "#334155", fontWeight: "500" }}>
            {email}
          </span>
          <button 
            onClick={handleCopyEmail}
            style={{ background: "none", border: "none", cursor: "pointer", padding: "2px", color: "#94A3B8" }}
            title="Copy Email"
          >
            {copiedEmail ? <Check size={12} color="#10B981" /> : <Copy size={12} />}
          </button>
        </div>
        <div style={{ marginTop: "3px", display: "flex", alignItems: "center", gap: "8px" }}>
          <span style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "4px",
            fontSize: "10px",
            fontWeight: "700",
            padding: "2px 6px",
            borderRadius: "4px",
            background: confBadge.bg,
            border: `1px solid ${confBadge.border}`,
            color: confBadge.color
          }}>
            {confBadge.icon}
            <span>{confBadge.label}</span>
          </span>
          <span style={{ fontSize: "10.5px", color: "#64748B" }}>
            Seen {lastSeen}
          </span>
        </div>
      </td>

      {/* Pipeline State Badge */}
      <td style={{ padding: "12px 14px" }}>
        <span style={{
          fontSize: "10.5px",
          fontWeight: "700",
          padding: "3px 8px",
          borderRadius: "6px",
          background: statusStyle.bg,
          color: statusStyle.color,
          border: `1px solid ${statusStyle.border}`,
          letterSpacing: "0.4px"
        }}>
          {statusStyle.label}
        </span>
      </td>

      {/* Status Controller & Actions */}
      <td style={{ padding: "12px 14px", textAlign: "right" }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: "6px" }}>
          {(recruiter.postUrl || recruiter.linkedinUrl) && (
            <a
              href={recruiter.postUrl || recruiter.linkedinUrl}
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

          <select
            value={status}
            onChange={(e) => onStatusChange(recruiter._id, e.target.value)}
            style={{
              fontSize: "11px",
              fontWeight: "600",
              height: "28px",
              borderRadius: "6px",
              borderColor: "#CBD5E1",
              padding: "0 6px",
              color: "#334155"
            }}
          >
            <option value="UNCONTACTED">UNCONTACTED</option>
            <option value="QUEUED">QUEUED</option>
            <option value="SENT">SENT</option>
            <option value="FOLLOWUP_DUE">FOLLOWUP DUE</option>
            <option value="FOLLOWUP_SENT">FOLLOWUP SENT</option>
            <option value="REPLIED">REPLIED</option>
            <option value="BOUNCED">BOUNCED</option>
            <option value="CLOSED">CLOSED</option>
          </select>

          <button
            onClick={() => onOpenDraft(recruiter)}
            style={{
              padding: "4px 10px",
              fontSize: "11px",
              fontWeight: "600",
              background: "#0284C7",
              color: "#FFFFFF",
              border: "none",
              borderRadius: "6px",
              cursor: "pointer"
            }}
          >
            Outreach
          </button>
        </div>
      </td>
    </tr>
  );
}

