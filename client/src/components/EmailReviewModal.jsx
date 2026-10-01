import React, { useState } from "react";
import { Mail, X, Send, Paperclip, AlertTriangle, ShieldCheck } from "lucide-react";

export default function EmailReviewModal({ isOpen, onClose, recruiter, candidateObj, onConfirmSend }) {
  if (!isOpen || !recruiter) return null;

  const [isTestMode, setIsTestMode] = useState(false);

  const candidateName = candidateObj?.name || "Adhrav Rai";
  const candidateEmail = candidateObj?.email || "adhrav.rai.dev@gmail.com";
  const candidateRole = candidateObj?.primaryRole || recruiter.role || "Senior Java Developer";
  
  const keywordsList = recruiter.extractedTech || ["Java", "Spring Boot", "PostgreSQL"];
  const formattedHook = keywordsList.length <= 1 
    ? (keywordsList[0] || "Java") 
    : keywordsList.length === 2 
      ? `${keywordsList[0]} and ${keywordsList[1]}` 
      : `${keywordsList.slice(0, 2).join(", ")}, and ${keywordsList[2]}`;

  const subject = recruiter.subject || `${candidateRole} – ${candidateName}`;
  const resumePath = recruiter.tailoredResumePath || candidateObj?.tailoredResumePath || candidateObj?.resumePath;
  const hasResume = Boolean(resumePath && !resumePath.includes("Master_Resume"));
  const attachmentName = hasResume ? resumePath.split("/").pop() : null;

  return (
    <div className="drawer-backdrop" style={{ display: "grid", placeItems: "center", padding: "20px" }}>
      <div style={{
        width: "100%",
        maxWidth: "640px",
        background: "#FFFFFF",
        borderRadius: "12px",
        border: "1px solid #E5E7EB",
        boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)",
        overflow: "hidden"
      }}>
        
        {/* TEST MODE Banner */}
        {isTestMode ? (
          <div style={{ background: "#FEF3C7", borderBottom: "1px solid #FDE68A", padding: "8px 16px", display: "flex", alignItems: "center", gap: "8px", color: "#B45309", fontSize: "12px", fontWeight: "600" }}>
            <AlertTriangle size={15} />
            <span>TEST MODE ACTIVE – Emails will be simulated and will NOT be sent to real recipients.</span>
          </div>
        ) : (
          <div style={{ background: "#F0FDF4", borderBottom: "1px solid #BBF7D0", padding: "8px 16px", display: "flex", alignItems: "center", gap: "8px", color: "#15803D", fontSize: "12px", fontWeight: "600" }}>
            <ShieldCheck size={15} />
            <span>LIVE DISPATCH MODE – Real email will be dispatched via Gmail SMTP:587.</span>
          </div>
        )}

        {/* Header */}
        <div style={{
          padding: "16px 20px",
          borderBottom: "1px solid #E5E7EB",
          display: "flex",
          justify: "space-between",
          alignItems: "center"
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div style={{ padding: "8px", borderRadius: "8px", background: "#EFF6FF", color: "#2563EB" }}>
              <Mail size={18} />
            </div>
            <div>
              <h2 style={{ fontSize: "15px", fontWeight: "700", color: "#0F172A" }}>
                Email Composer & Inspector Sheet
              </h2>
              <span style={{ fontSize: "11.5px", color: "#64748B" }}>
                Strict Section 5.2 Cold Outreach Blueprint Template
              </span>
            </div>
          </div>
          <button className="btn-ghost" onClick={onClose} style={{ padding: "4px" }}>
            <X size={16} />
          </button>
        </div>

        {/* Content Body */}
        <div style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "14px" }}>
          
          {/* Metadata Bar */}
          <div style={{
            background: "#F8FAFC",
            border: "1px solid #E2E8F0",
            borderRadius: "8px",
            padding: "12px 14px",
            display: "grid",
            gap: "8px",
            fontSize: "12px"
          }}>
            <div style={{ display: "flex" }}>
              <span style={{ width: "80px", color: "#64748B", fontWeight: "600" }}>To:</span>
              <span className="font-mono" style={{ color: "#0F172A", fontWeight: "600" }}>
                {recruiter.recruiterName} &lt;{recruiter.recruiterEmail}&gt;
              </span>
            </div>

            <div style={{ display: "flex" }}>
              <span style={{ width: "80px", color: "#64748B", fontWeight: "600" }}>CC:</span>
              <span className="font-mono" style={{ color: "#475569" }}>
                {candidateName} &lt;{candidateEmail}&gt;
              </span>
            </div>

            <div style={{ display: "flex", borderTop: "1px solid #E2E8F0", paddingTop: "6px" }}>
              <span style={{ width: "80px", color: "#64748B", fontWeight: "600" }}>Subject:</span>
              <span className="font-mono" style={{ color: "#2563EB", fontWeight: "700" }}>
                {subject}
              </span>
            </div>
          </div>

          {/* Email Body */}
          <div>
            <label style={{ fontSize: "11.5px", fontWeight: "700", color: "#475569", textTransform: "uppercase", display: "block", marginBottom: "4px" }}>
              Email Body Content
            </label>
            <div style={{
              background: "#FAFAFA",
              border: "1px solid #CBD5E1",
              borderRadius: "8px",
              padding: "14px",
              fontSize: "12.5px",
              fontFamily: "var(--font-mono)",
              color: "#1E293B",
              lineHeight: "1.7",
              maxHeight: "180px",
              overflowY: "auto",
              whiteSpace: "pre-wrap"
            }}>
{`Hi ${recruiter.recruiterName || "Recruiter"},

I'm reaching out regarding the ${candidateRole} opportunity. My hands-on experience with ${formattedHook} maps directly to what you are looking for.

${hasResume ? "I've attached my resume for your review. Please let me know if the profile could be a fit." : "Please let me know if the profile could be a fit for your active hiring needs."}

Best regards,
${candidateName}
${candidateEmail}`}
            </div>
          </div>

          {/* Attachment Box */}
          {hasResume ? (
            <div style={{
              background: "#EFF6FF",
              border: "1px solid #BFDBFE",
              borderRadius: "8px",
              padding: "10px 14px",
              display: "flex",
              alignItems: "center",
              justify: "space-between",
              fontSize: "12px"
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Paperclip size={15} color="#2563EB" />
                <span className="font-mono" style={{ color: "#1D4ED8", fontWeight: "600" }}>
                  {attachmentName}
                </span>
              </div>
              <span style={{ color: "#64748B", fontSize: "11px" }}>
                Uploaded Resume Attached
              </span>
            </div>
          ) : (
            <div style={{
              background: "#F8FAFC",
              border: "1px dashed #CBD5E1",
              borderRadius: "8px",
              padding: "10px 14px",
              display: "flex",
              alignItems: "center",
              justify: "space-between",
              fontSize: "12px",
              color: "#64748B"
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Paperclip size={15} color="#94A3B8" />
                <span>No uploaded resume attached</span>
              </div>
              <span style={{ fontSize: "11px" }}>
                (Email will send without attachment)
              </span>
            </div>
          )}

          {/* Toggle Mode & Action Buttons */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "8px", paddingTop: "12px", borderTop: "1px solid #E5E7EB" }}>
            <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", color: "#475569", cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={isTestMode}
                onChange={(e) => setIsTestMode(e.target.checked)}
              />
              <span>Simulate in Test Mode</span>
            </label>

            <div style={{ display: "flex", gap: "8px" }}>
              <button className="btn-secondary" onClick={onClose}>
                Cancel
              </button>

              <button
                className="btn-primary"
                onClick={() => { onConfirmSend(recruiter._id); onClose(); }}
                style={{ background: isTestMode ? "#D97706" : "#2563EB", borderColor: isTestMode ? "#B45309" : "#1D4ED8" }}
              >
                <Send size={14} />
                <span>{isTestMode ? "Send Test Email (Simulation)" : "Send Live Outreach"}</span>
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
