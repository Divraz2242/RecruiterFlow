import React, { useState, useEffect } from "react";
import { User, X, Upload, FileText, Save } from "lucide-react";

export default function CandidateDrawer({ isOpen, onClose, candidate, onSaveCandidate }) {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    linkedin: "",
    location: "",
    relocation: "Yes (USA)",
    workAuth: "H1B",
    availability: "2 Weeks Notice",
    experience: "5+ Years",
    primaryRole: "",
    searchRoles: "",
    exclusionKeywords: ""
  });
  const [resumeFile, setResumeFile] = useState(null);

  useEffect(() => {
    if (candidate) {
      setForm({
        name: candidate.name || "",
        email: candidate.email || "",
        phone: candidate.phone || "",
        linkedin: candidate.linkedin || "",
        location: candidate.location || "",
        relocation: candidate.relocation || "Yes (USA)",
        workAuth: candidate.workAuth || "H1B",
        availability: candidate.availability || "2 Weeks Notice",
        experience: candidate.experience || "5+ Years",
        primaryRole: candidate.primaryRole || "",
        searchRoles: Array.isArray(candidate.searchRoles) ? candidate.searchRoles.join(", ") : (candidate.searchRoles || ""),
        exclusionKeywords: Array.isArray(candidate.exclusionKeywords) ? candidate.exclusionKeywords.join(", ") : (candidate.exclusionKeywords || "")
      });
    }
  }, [candidate]);

  if (!isOpen) return null;

  function handleSubmit(e) {
    e.preventDefault();
    const candidateId = (candidate?._id && candidate._id.trim()) ? candidate._id : ("cand_" + Date.now());
    
    onSaveCandidate({
      _id: candidateId,
      ...form,
      searchRoles: form.searchRoles.split(",").map(s => s.trim()).filter(Boolean),
      exclusionKeywords: form.exclusionKeywords.split(",").map(s => s.trim()).filter(Boolean),
      resumeFile,
      resumePath: resumeFile ? `uploads/${resumeFile.name}` : (candidate?.resumePath || "uploads/Master_Resume.docx"),
      resumeUpdated: new Date().toISOString()
    });
    onClose();
  }

  return (
    <div className="drawer-backdrop" style={{ display: "flex", justifyContent: "flex-end" }}>
      <div style={{
        width: "100%",
        maxWidth: "480px",
        height: "100%",
        background: "#FFFFFF",
        borderLeft: "1px solid #E5E7EB",
        boxShadow: "-10px 0 25px rgba(0, 0, 0, 0.1)",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden"
      }}>
        
        {/* Header */}
        <div style={{
          padding: "16px 20px",
          borderBottom: "1px solid #E5E7EB",
          display: "flex",
          justify: "space-between",
          alignItems: "center"
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div style={{ padding: "8px", borderRadius: "8px", background: "#FAF5FF", color: "#8B5CF6" }}>
              <User size={18} />
            </div>
            <div>
              <h2 style={{ fontSize: "15px", fontWeight: "700", color: "#0F172A" }}>
                {candidate?._id ? "Edit Candidate Profile" : "Add Candidate Profile"}
              </h2>
              <span style={{ fontSize: "11.5px", color: "#64748B" }}>
                Configure skills, target roles, and master resume
              </span>
            </div>
          </div>
          <button className="btn-ghost" onClick={onClose} style={{ padding: "4px" }}>
            <X size={16} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} style={{ flex: 1, overflowY: "auto", padding: "20px", display: "flex", flexDirection: "column", gap: "14px" }}>
          
          <div>
            <label style={{ fontSize: "11.5px", color: "#475569", fontWeight: "600", display: "block", marginBottom: "4px" }}>
              Candidate Full Name *
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Alex Rivera"
              style={{ width: "100%" }}
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
            <div>
              <label style={{ fontSize: "11.5px", color: "#475569", fontWeight: "600", display: "block", marginBottom: "4px" }}>
                Email Address *
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="alex.rivera@gmail.com"
                style={{ width: "100%" }}
              />
            </div>
            <div>
              <label style={{ fontSize: "11.5px", color: "#475569", fontWeight: "600", display: "block", marginBottom: "4px" }}>
                Work Authorization
              </label>
              <select value={form.workAuth} onChange={(e) => setForm({ ...form, workAuth: e.target.value })} style={{ width: "100%" }}>
                <option value="H1B">H1B Transfer Ready</option>
                <option value="US Citizen">US Citizen</option>
                <option value="Green Card">Green Card</option>
                <option value="OPT / CPT">OPT / CPT</option>
                <option value="TN Visa">TN Visa</option>
              </select>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
            <div>
              <label style={{ fontSize: "11.5px", color: "#475569", fontWeight: "600", display: "block", marginBottom: "4px" }}>
                Primary Role *
              </label>
              <input
                type="text"
                required
                value={form.primaryRole}
                onChange={(e) => setForm({ ...form, primaryRole: e.target.value })}
                placeholder="e.g. Senior Java Developer"
                style={{ width: "100%" }}
              />
            </div>

            <div>
              <label style={{ fontSize: "11.5px", color: "#475569", fontWeight: "600", display: "block", marginBottom: "4px" }}>
                Total Experience (Years) *
              </label>
              <input
                type="text"
                required
                value={form.experience}
                onChange={(e) => setForm({ ...form, experience: e.target.value })}
                placeholder="e.g. 7+ Years"
                style={{ width: "100%" }}
              />
            </div>
          </div>

          <div>
            <label style={{ fontSize: "11.5px", color: "#475569", fontWeight: "600", display: "block", marginBottom: "4px" }}>
              Target Search Roles (Comma Separated)
            </label>
            <input
              type="text"
              value={form.searchRoles}
              onChange={(e) => setForm({ ...form, searchRoles: e.target.value })}
              placeholder="Java Developer, Spring Boot Architect, Backend Lead"
              style={{ width: "100%" }}
            />
          </div>

          <div>
            <label style={{ fontSize: "11.5px", color: "#475569", fontWeight: "600", display: "block", marginBottom: "4px" }}>
              Exclusion Keywords (Comma Separated)
            </label>
            <input
              type="text"
              value={form.exclusionKeywords}
              onChange={(e) => setForm({ ...form, exclusionKeywords: e.target.value })}
              placeholder="c2c, bench, 3rd-party, hotlist"
              style={{ width: "100%" }}
            />
          </div>

          {/* Modern Drag and Drop Area */}
          <div>
            <label style={{ fontSize: "11.5px", color: "#475569", fontWeight: "600", display: "block", marginBottom: "4px" }}>
              Upload Candidate Resume
            </label>
            <div className="drop-zone">
              <Upload size={22} color="#3B82F6" style={{ marginBottom: "8px" }} />
              <div style={{ fontSize: "13px", fontWeight: "600", color: "#0F172A" }}>
                Drag & drop PDF or DOCX here
              </div>
              <div style={{ fontSize: "11.5px", color: "#64748B", marginTop: "2px" }}>
                or click to browse files
              </div>
              <input
                type="file"
                accept=".docx,.pdf"
                onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
                style={{ marginTop: "10px", fontSize: "12px" }}
              />
              {resumeFile && (
                <div style={{ fontSize: "12px", color: "#15803D", marginTop: "8px", fontWeight: "600" }}>
                  ✓ Selected: {resumeFile.name}
                </div>
              )}
            </div>
          </div>

          {/* Footer Actions */}
          <div style={{
            display: "flex",
            gap: "10px",
            justify: "flex-end",
            marginTop: "auto",
            paddingTop: "16px",
            borderTop: "1px solid #E5E7EB"
          }}>
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              <Save size={14} />
              <span>Save & Set Active</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
}
