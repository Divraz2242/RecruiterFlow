import React, { useState } from "react";
import { Sparkles, Terminal, Send, RefreshCw, Eye, FileText, CheckCircle, AlertCircle, Copy, Check } from "lucide-react";
import ConsoleTerminal from "./ConsoleTerminal";

export default function InspectorPanel({
  selectedRecruiter,
  selectedCandidateObj,
  terminalLogs = [],
  isBatchRunning = false,
  batchStatusText = "",
  onRegenerateHook,
  onSendNow
}) {
  const [activeTab, setActiveTab] = useState("draft"); // "draft" | "console"
  const [viewResumeMode, setViewResumeMode] = useState("tailored"); // "tailored" | "original"
  const [copiedHook, setCopiedHook] = useState(false);

  if (!selectedRecruiter) {
    return (
      <div className="acrylic-card" style={{ height: "100%", display: "grid", placeItems: "center", padding: "32px", textAlign: "center" }}>
        <div>
          <Sparkles size={32} color="var(--text-dim)" style={{ marginBottom: "12px" }} />
          <h3 style={{ fontSize: "14px", fontWeight: "600", color: "var(--text-muted)", marginBottom: "4px" }}>
            No Recruiter Selected
          </h3>
          <p style={{ fontSize: "12px", color: "var(--text-dim)" }}>
            Select a recruiter row from the pipeline workspace to inspect job description tech tags, strict email format preview, and telemetry logs.
          </p>
        </div>
      </div>
    );
  }

  const candidateName = selectedCandidateObj?.name || "Adhrav Rai";
  const candidateEmail = selectedCandidateObj?.email || "adhrav.rai.dev@gmail.com";
  const candidateRole = selectedCandidateObj?.primaryRole || selectedRecruiter.role || "Senior Java Developer";
  const topTechKeywords = (selectedRecruiter.extractedTech || ["Java 17", "Spring Boot", "Kafka"]).slice(0, 3).join(", ");

  const resumePath = selectedRecruiter.tailoredResumePath || selectedCandidateObj?.tailoredResumePath || selectedCandidateObj?.resumePath;
  const hasResume = Boolean(resumePath && !resumePath.includes("Master_Resume"));
  const attachmentName = hasResume ? resumePath.split("/").pop() : null;

  const strictSubject = `${candidateRole} – ${candidateName}`;
  const strictBody = `Hi ${selectedRecruiter.recruiterName || "Recruiter"},

I'm reaching out regarding the ${candidateRole} opportunity. My hands-on experience with ${topTechKeywords} maps directly to what you are looking for.

${hasResume ? "I've attached my resume for your review. Please let me know if the profile could be a fit." : "Please let me know if the profile could be a fit for your active hiring needs."}

Best regards,
${candidateName}
${candidateEmail}`;

  // Highlight keywords in raw JD
  function renderHighlightedJD(jdText, techArray = []) {
    if (!jdText) return <span style={{ fontStyle: "italic", color: "var(--text-dim)" }}>No job description recorded for this recruiter.</span>;

    const keywords = techArray.length > 0 ? techArray : ["Java", "Spring Boot", "AWS", "Kafka", "PostgreSQL"];
    const regex = new RegExp(`(${keywords.map(k => k.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')).join("|")})`, "gi");

    const parts = jdText.split(regex);

    return parts.map((part, index) => {
      const isMatch = keywords.some(k => k.toLowerCase() === part.toLowerCase());
      if (isMatch) {
        return (
          <mark key={index} style={{
            background: "rgba(99, 102, 241, 0.25)",
            color: "#818CF8",
            border: "1px solid rgba(99, 102, 241, 0.4)",
            borderRadius: "3px",
            padding: "0 3px",
            fontWeight: "600"
          }}>
            {part}
          </mark>
        );
      }
      return part;
    });
  }

  function handleCopyHook() {
    navigator.clipboard.writeText(strictBody);
    setCopiedHook(true);
    setTimeout(() => setCopiedHook(false), 2000);
  }

  return (
    <div className="acrylic-card" style={{ display: "flex", flexDirection: "column", height: "100%", overflow: "hidden" }}>
      
      {/* Header Tabs */}
      <div style={{
        display: "flex",
        borderBottom: "1px solid var(--border-subtle)",
        background: "rgba(11, 17, 32, 0.8)",
        padding: "8px 12px",
        gap: "8px"
      }}>
        <button
          onClick={() => setActiveTab("draft")}
          className={activeTab === "draft" ? "btn-primary" : "btn-ghost"}
          style={{ flex: 1, padding: "6px 12px", fontSize: "11px" }}
        >
          <Sparkles size={13} color={activeTab === "draft" ? "#FFFFFF" : "var(--accent-cyan)"} />
          <span>Strict Email Format & JD Inspector</span>
        </button>

        <button
          onClick={() => setActiveTab("console")}
          className={activeTab === "console" ? "btn-primary" : "btn-ghost"}
          style={{ flex: 1, padding: "6px 12px", fontSize: "11px" }}
        >
          <Terminal size={13} color={activeTab === "console" ? "#FFFFFF" : "var(--accent-amber)"} />
          <span>Live Console & Stream Logs</span>
        </button>
      </div>

      {/* Tab 1: Strict Email Format & JD Inspector */}
      {activeTab === "draft" && (
        <div style={{ display: "flex", flexDirection: "column", flex: 1, overflowY: "auto", padding: "16px", gap: "14px" }}>
          
          {/* Top Section: Raw Job Description Excerpt with Highlighted Keywords */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
              <span style={{ fontSize: "11px", fontWeight: "600", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                Raw Job Description (Extracted Top 3 Tech Keywords)
              </span>
              <div style={{ display: "flex", gap: "4px" }}>
                {(selectedRecruiter.extractedTech || ["Java", "Spring Boot"]).slice(0, 3).map(tag => (
                  <span key={tag} className="tech-pill">{tag}</span>
                ))}
              </div>
            </div>

            <div style={{
              background: "#070C18",
              border: "1px solid var(--border-dim)",
              borderRadius: "6px",
              padding: "10px 12px",
              fontSize: "11px",
              color: "#CBD5E1",
              maxHeight: "110px",
              overflowY: "auto",
              whiteSpace: "pre-wrap",
              lineHeight: "1.6"
            }}>
              {renderHighlightedJD(selectedRecruiter.jobDescription, selectedRecruiter.extractedTech)}
            </div>
          </div>

          {/* Middle Section: Strict Cold Email Format Preview (Blueprint Section 5.2) */}
          <div style={{ background: "rgba(15, 23, 42, 0.6)", border: "1px solid var(--border-bright)", borderRadius: "8px", padding: "12px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
              <span style={{ fontSize: "11px", fontWeight: "600", color: "var(--accent-cyan)", display: "flex", alignItems: "center", gap: "6px" }}>
                <Sparkles size={13} />
                Strict Cold Outreach Template (gmail_sender.py Section 5.2)
              </span>
              <button className="btn-ghost" onClick={handleCopyHook} style={{ padding: "2px 6px", fontSize: "11px" }}>
                {copiedHook ? <Check size={12} color="var(--accent-emerald)" /> : <Copy size={12} color="var(--text-dim)" />}
                <span>{copiedHook ? "Copied" : "Copy Body"}</span>
              </button>
            </div>

            {/* Subject Line */}
            <div style={{ marginBottom: "6px" }}>
              <span style={{ fontSize: "10px", color: "var(--text-dim)", textTransform: "uppercase", display: "block" }}>
                Subject Line Format:
              </span>
              <span className="font-mono" style={{ fontSize: "11px", color: "#F8FAFC", fontWeight: "600" }}>
                {strictSubject}
              </span>
            </div>

            {/* Email Body */}
            <div>
              <span style={{ fontSize: "10px", color: "var(--text-dim)", textTransform: "uppercase", display: "block" }}>
                Strict Body Format:
              </span>
              <pre className="font-mono" style={{
                fontSize: "11px",
                color: "#E2E8F0",
                background: "#050912",
                padding: "8px 10px",
                borderRadius: "5px",
                whiteSpace: "pre-wrap",
                lineHeight: "1.6",
                marginTop: "4px"
              }}>
                {strictBody}
              </pre>
            </div>
          </div>

          {/* Bottom Section: Split-Toggle Preview of Tailored PDF vs Original Candidate Template */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
              <span style={{ fontSize: "11px", fontWeight: "600", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                Style-Preserving Resume Alignment
              </span>
              
              <div style={{ display: "flex", background: "#090E1A", borderRadius: "5px", padding: "2px", border: "1px solid var(--border-dim)" }}>
                <button
                  onClick={() => setViewResumeMode("tailored")}
                  className={viewResumeMode === "tailored" ? "btn-primary" : "btn-ghost"}
                  style={{ padding: "3px 8px", fontSize: "10px" }}
                >
                  Tailored PDF (AI)
                </button>
                <button
                  onClick={() => setViewResumeMode("original")}
                  className={viewResumeMode === "original" ? "btn-primary" : "btn-ghost"}
                  style={{ padding: "3px 8px", fontSize: "10px" }}
                >
                  Original DOCX Template
                </button>
              </div>
            </div>

            <div style={{
              flex: 1,
              background: "#050912",
              border: "1px solid var(--border-dim)",
              borderRadius: "6px",
              padding: "10px 12px",
              fontSize: "11px",
              fontFamily: "var(--font-mono)",
              color: "#CBD5E1",
              maxHeight: "150px",
              overflowY: "auto",
              lineHeight: "1.6"
            }}>
              {viewResumeMode === "tailored" ? (
                <div>
                  <div style={{ color: "var(--accent-emerald)", fontWeight: "600", marginBottom: "4px" }}>
                    ✓ Candidate: {candidateName} ({candidateEmail})
                  </div>
                  {hasResume ? (
                    <div style={{ color: "#38BDF8", marginBottom: "4px" }}>
                      📎 Attached Resume: <strong>{attachmentName}</strong>
                    </div>
                  ) : (
                    <div style={{ color: "#F59E0B", marginBottom: "4px" }}>
                      ⚠️ No uploaded resume file attached for candidate {candidateName}
                    </div>
                  )}
                  <div style={{ color: "#A78BFA" }}>
                    + Target Tech Stack: {topTechKeywords}
                  </div>
                </div>
              ) : (
                <div>
                  <div style={{ color: "var(--text-dim)", marginBottom: "4px" }}>
                    Candidate Resume File Path: {resumePath || "No resume uploaded"}
                  </div>
                  <div style={{ color: "#94A3B8" }}>
                    Base candidate profile content loaded for candidate {candidateName}.
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Action Footer */}
          <div style={{
            display: "flex",
            gap: "10px",
            borderTop: "1px solid var(--border-dim)",
            paddingTop: "10px"
          }}>
            <button className="btn-secondary" onClick={() => onRegenerateHook(selectedRecruiter._id)} style={{ flex: 1 }}>
              <RefreshCw size={13} color="var(--accent-cyan)" />
              <span>Extract Top 3 JD Keywords</span>
            </button>

            <button className="btn-primary" onClick={() => onSendNow(selectedRecruiter._id)} style={{ flex: 1 }}>
              <Send size={14} />
              <span>Direct Approve & Send Now</span>
            </button>
          </div>

        </div>
      )}

      {/* Tab 2: Real-Time Execution Console & Streaming Logs */}
      {activeTab === "console" && (
        <div style={{ flex: 1, height: "100%" }}>
          <ConsoleTerminal
            logs={terminalLogs}
            isBatchRunning={isBatchRunning}
            batchStatusText={batchStatusText}
          />
        </div>
      )}

    </div>
  );
}
