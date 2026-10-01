import React, { useState } from "react";
import { 
  X, Upload, FileSpreadsheet, FileText, CheckCircle2, Sparkles, 
  Linkedin, ArrowRight, AlertCircle, Trash2, Edit3
} from "lucide-react";
import { parseLinkedInCSV, parseRecruiterFromText, parseMultipleLinkedInPosts } from "../../../server/src/utils/filters.js";

export default function ImportRecruiterModal({ isOpen, onClose, onImport }) {
  const [activeTab, setActiveTab] = useState("paste"); // "csv" | "paste"
  const [dragActive, setDragActive] = useState(false);
  const [rawText, setRawText] = useState("");
  const [parsedRecruiters, setParsedRecruiters] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");

  if (!isOpen) return null;

  function handleFileUpload(file) {
    if (!file) return;
    setIsProcessing(true);
    setStatusMessage("Reading and parsing CSV data...");

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target.result;
        const results = parseLinkedInCSV(text);
        if (results.length === 0) {
          setStatusMessage("⚠️ No valid recruiter rows found in the CSV. Please check formatting.");
        } else {
          setParsedRecruiters(results);
          setStatusMessage(`✅ Successfully extracted ${results.length} recruiter record(s) from CSV!`);
        }
      } catch (err) {
        setStatusMessage("❌ Error parsing CSV file: " + err.message);
      } finally {
        setIsProcessing(false);
      }
    };
    reader.readAsText(file);
  }

  function handleDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  }

  function handlePasteParse() {
    if (!rawText.trim()) return;
    setIsProcessing(true);
    setStatusMessage("Extracting recruiter intelligence from LinkedIn text...");

    setTimeout(() => {
      const parsedList = parseMultipleLinkedInPosts(rawText);
      if (parsedList && parsedList.length > 0) {
        setParsedRecruiters(prev => [...parsedList, ...prev]);
        setStatusMessage(`✅ Extracted ${parsedList.length} recruiter(s) from LinkedIn post(s)!`);
        setRawText("");
      } else {
        setStatusMessage("⚠️ Could not extract recruiter information from text.");
      }
      setIsProcessing(false);
    }, 300);
  }

  function handleRemoveItem(index) {
    setParsedRecruiters(prev => prev.filter((_, i) => i !== index));
  }

  function handleConfirmImport() {
    if (parsedRecruiters.length === 0) return;
    onImport(parsedRecruiters);
    setParsedRecruiters([]);
    onClose();
  }

  return (
    <div style={{
      position: "fixed",
      inset: 0,
      zIndex: 9999,
      background: "rgba(15, 23, 42, 0.65)",
      backdropFilter: "blur(6px)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "20px"
    }}>
      <div style={{
        background: "#FFFFFF",
        borderRadius: "16px",
        width: "100%",
        maxWidth: "780px",
        maxHeight: "90vh",
        boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        border: "1px solid #E2E8F0"
      }}>
        {/* Modal Header */}
        <div style={{
          padding: "20px 24px",
          background: "linear-gradient(135deg, #0284C7 0%, #0369A1 100%)",
          color: "#FFFFFF",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center"
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div style={{
              width: "40px",
              height: "40px",
              borderRadius: "10px",
              background: "rgba(255, 255, 255, 0.2)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center"
            }}>
              <Linkedin size={22} color="#FFFFFF" />
            </div>
            <div>
              <h2 style={{ fontSize: "18px", fontWeight: "700", margin: 0, color: "#FFFFFF" }}>
                Import Recruiters from LinkedIn
              </h2>
              <p style={{ fontSize: "12px", margin: "2px 0 0 0", color: "#E0F2FE" }}>
                Import contacts from LinkedIn Recruiter CSV export or paste raw post/profile text.
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            style={{
              background: "rgba(255, 255, 255, 0.15)",
              border: "none",
              borderRadius: "8px",
              width: "32px",
              height: "32px",
              color: "#FFFFFF",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center"
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Navigation Tabs */}
        <div style={{
          display: "flex",
          borderBottom: "1px solid #E2E8F0",
          background: "#F8FAFC",
          padding: "0 24px"
        }}>
          <button
            onClick={() => setActiveTab("csv")}
            style={{
              padding: "14px 20px",
              fontSize: "14px",
              fontWeight: "600",
              border: "none",
              background: "none",
              borderBottom: activeTab === "csv" ? "3px solid #0284C7" : "3px solid transparent",
              color: activeTab === "csv" ? "#0284C7" : "#64748B",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "8px"
            }}
          >
            <FileSpreadsheet size={16} />
            <span>Upload LinkedIn CSV</span>
          </button>
          <button
            onClick={() => setActiveTab("paste")}
            style={{
              padding: "14px 20px",
              fontSize: "14px",
              fontWeight: "600",
              border: "none",
              background: "none",
              borderBottom: activeTab === "paste" ? "3px solid #0284C7" : "3px solid transparent",
              color: activeTab === "paste" ? "#0284C7" : "#64748B",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "8px"
            }}
          >
            <Sparkles size={16} />
            <span>Quick Paste LinkedIn Post</span>
          </button>
        </div>

        {/* Modal Content */}
        <div style={{ padding: "24px", overflowY: "auto", flex: 1, display: "flex", flexDirection: "column", gap: "20px" }}>
          
          {/* TAB 1: CSV Upload */}
          {activeTab === "csv" && (
            <div>
              <div 
                onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                style={{
                  border: dragActive ? "2px dashed #0284C7" : "2px dashed #CBD5E1",
                  borderRadius: "12px",
                  padding: "36px 20px",
                  textAlign: "center",
                  background: dragActive ? "#F0F9FF" : "#F8FAFC",
                  transition: "all 0.2s ease"
                }}
              >
                <div style={{
                  width: "52px",
                  height: "52px",
                  borderRadius: "50%",
                  background: "#E0F2FE",
                  color: "#0284C7",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  margin: "0 auto 12px auto"
                }}>
                  <Upload size={24} />
                </div>
                <h3 style={{ fontSize: "15px", fontWeight: "600", color: "#1E293B", margin: "0 0 6px 0" }}>
                  Drag & Drop LinkedIn Export CSV
                </h3>
                <p style={{ fontSize: "13px", color: "#64748B", margin: "0 0 16px 0" }}>
                  Supports standard LinkedIn CSV exports, candidate sheets, or custom recruiter lists.
                </p>
                <label style={{
                  display: "inline-block",
                  padding: "10px 20px",
                  background: "#0284C7",
                  color: "#FFFFFF",
                  borderRadius: "8px",
                  fontSize: "13px",
                  fontWeight: "600",
                  cursor: "pointer"
                }}>
                  <span>Browse CSV File</span>
                  <input 
                    type="file" 
                    accept=".csv, .txt" 
                    onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
                    style={{ display: "none" }} 
                  />
                </label>
              </div>
            </div>
          )}

          {/* TAB 2: Text Paste */}
          {activeTab === "paste" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <label style={{ fontSize: "13px", fontWeight: "600", color: "#334155" }}>
                Paste LinkedIn Job Post, Profile Text, or Email Signature:
              </label>
              <textarea
                rows={6}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="e.g. Hiring for Senior Java Developer at Stripe! Contact Divit Razdan (divitrazdan1999@gmail.com). Tech stack: Java 17, Spring Boot, Microservices, Kafka..."
                style={{
                  width: "100%",
                  padding: "12px",
                  borderRadius: "10px",
                  border: "1px solid #CBD5E1",
                  fontSize: "13px",
                  fontFamily: "inherit",
                  resize: "vertical"
                }}
              />
              <button
                onClick={handlePasteParse}
                disabled={!rawText.trim() || isProcessing}
                style={{
                  alignSelf: "flex-end",
                  padding: "10px 20px",
                  background: "#0284C7",
                  color: "#FFFFFF",
                  border: "none",
                  borderRadius: "8px",
                  fontSize: "13px",
                  fontWeight: "600",
                  cursor: !rawText.trim() || isProcessing ? "not-allowed" : "pointer",
                  opacity: !rawText.trim() || isProcessing ? 0.6 : 1,
                  display: "flex",
                  alignItems: "center",
                  gap: "8px"
                }}
              >
                <Sparkles size={15} />
                <span>Auto-Parse Recruiter Info</span>
              </button>
            </div>
          )}

          {/* Status Message Banner */}
          {statusMessage && (
            <div style={{
              padding: "12px 16px",
              borderRadius: "8px",
              fontSize: "13px",
              fontWeight: "500",
              background: statusMessage.includes("❌") ? "#FEF2F2" : statusMessage.includes("⚠️") ? "#FFFBEB" : "#F0F9FF",
              color: statusMessage.includes("❌") ? "#991B1B" : statusMessage.includes("⚠️") ? "#92400E" : "#0369A1",
              border: `1px solid ${statusMessage.includes("❌") ? "#FECACA" : statusMessage.includes("⚠️") ? "#FDE68A" : "#BAE6FD"}`
            }}>
              {statusMessage}
            </div>
          )}

          {/* Parsed Recruiters Preview Section */}
          {parsedRecruiters.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h4 style={{ fontSize: "14px", fontWeight: "700", color: "#1E293B", margin: 0 }}>
                  Extracted Recruiters Preview ({parsedRecruiters.length})
                </h4>
                <button
                  onClick={() => setParsedRecruiters([])}
                  style={{
                    background: "none",
                    border: "none",
                    color: "#EF4444",
                    fontSize: "12px",
                    cursor: "pointer",
                    fontWeight: "600"
                  }}
                >
                  Clear All
                </button>
              </div>

              <div style={{
                maxHeight: "220px",
                overflowY: "auto",
                border: "1px solid #E2E8F0",
                borderRadius: "10px",
                background: "#FFFFFF"
              }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                  <thead>
                    <tr style={{ background: "#F8FAFC", borderBottom: "1px solid #E2E8F0", textAlign: "left", color: "#475569" }}>
                      <th style={{ padding: "10px 12px" }}>Recruiter Name</th>
                      <th style={{ padding: "10px 12px" }}>Email</th>
                      <th style={{ padding: "10px 12px" }}>Company</th>
                      <th style={{ padding: "10px 12px" }}>Target Role</th>
                      <th style={{ padding: "10px 12px", textAlign: "right" }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parsedRecruiters.map((r, idx) => (
                      <tr key={idx} style={{ borderBottom: "1px solid #F1F5F9" }}>
                        <td style={{ padding: "10px 12px", fontWeight: "600", color: "#0F172A" }}>
                          {r.recruiterName}
                        </td>
                        <td style={{ padding: "10px 12px", color: "#0284C7", fontFamily: "monospace" }}>
                          {r.recruiterEmail}
                        </td>
                        <td style={{ padding: "10px 12px", color: "#334155" }}>
                          {r.company}
                        </td>
                        <td style={{ padding: "10px 12px", color: "#475569" }}>
                          {r.role}
                        </td>
                        <td style={{ padding: "10px 12px", textAlign: "right" }}>
                          <button
                            onClick={() => handleRemoveItem(idx)}
                            style={{ background: "none", border: "none", color: "#94A3B8", cursor: "pointer" }}
                            title="Remove item"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div style={{
          padding: "16px 24px",
          background: "#F8FAFC",
          borderTop: "1px solid #E2E8F0",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center"
        }}>
          <span style={{ fontSize: "12px", color: "#64748B" }}>
            {parsedRecruiters.length} recruiter(s) ready to import
          </span>
          <div style={{ display: "flex", gap: "12px" }}>
            <button
              onClick={onClose}
              style={{
                padding: "9px 18px",
                background: "#FFFFFF",
                border: "1px solid #CBD5E1",
                borderRadius: "8px",
                fontSize: "13px",
                fontWeight: "600",
                color: "#475569",
                cursor: "pointer"
              }}
            >
              Cancel
            </button>
            <button
              onClick={handleConfirmImport}
              disabled={parsedRecruiters.length === 0}
              style={{
                padding: "9px 20px",
                background: parsedRecruiters.length === 0 ? "#94A3B8" : "linear-gradient(135deg, #0284C7 0%, #0369A1 100%)",
                border: "none",
                borderRadius: "8px",
                fontSize: "13px",
                fontWeight: "600",
                color: "#FFFFFF",
                cursor: parsedRecruiters.length === 0 ? "not-allowed" : "pointer",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                boxShadow: parsedRecruiters.length > 0 ? "0 4px 12px rgba(2, 132, 199, 0.25)" : "none"
              }}
            >
              <span>Import to Workspace</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
