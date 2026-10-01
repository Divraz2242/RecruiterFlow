import React, { useState, useEffect } from "react";
import { Users, X, Save, Sparkles, Building, Mail, Link, MapPin, Briefcase } from "lucide-react";

export default function RecruiterModal({ isOpen, onClose, recruiter, candidateObj, onSaveRecruiter }) {
  const [form, setForm] = useState({
    recruiterName: "",
    recruiterEmail: "",
    company: "",
    role: "",
    location: "United States (Remote)",
    employmentType: "Full-Time W2",
    linkedinUrl: "",
    postUrl: "",
    jobDescription: "",
    emailSentStatus: "ai_ready"
  });

  useEffect(() => {
    if (recruiter) {
      setForm({
        recruiterName: recruiter.recruiterName || "",
        recruiterEmail: recruiter.recruiterEmail || "",
        company: recruiter.company || "",
        role: recruiter.role || candidateObj?.primaryRole || "Senior Java Developer",
        location: recruiter.location || "United States (Remote)",
        employmentType: recruiter.employmentType || "Full-Time W2",
        linkedinUrl: recruiter.linkedinUrl || "",
        postUrl: recruiter.postUrl || "",
        jobDescription: recruiter.jobDescription || "",
        emailSentStatus: recruiter.emailSentStatus || "ai_ready"
      });
    } else {
      setForm({
        recruiterName: "",
        recruiterEmail: "",
        company: "",
        role: candidateObj?.primaryRole || "Senior Java Developer",
        location: "United States (Remote)",
        employmentType: "Full-Time W2",
        linkedinUrl: "",
        postUrl: "",
        jobDescription: "",
        emailSentStatus: "ai_ready"
      });
    }
  }, [recruiter, candidateObj]);

  if (!isOpen) return null;

  // Extract Top 3 Keywords helper
  function extractTop3Keywords(jdText) {
    const list = ["Java", "Spring Boot", "Kafka", "PostgreSQL", "AWS", "Python", "React", "Docker", "Kubernetes", "Redis", "gRPC", "Microservices"];
    const text = (jdText || "").toLowerCase();
    const matches = list.filter(k => text.includes(k.toLowerCase())).slice(0, 3);
    return matches.length > 0 ? matches : ["Java", "Spring Boot", "Microservices"];
  }

  const top3 = extractTop3Keywords(form.jobDescription);

  function handleSubmit(e) {
    e.preventDefault();
    onSaveRecruiter({
      ...recruiter,
      ...form,
      extractedTech: top3,
      generatedHook: `My hands-on experience with ${top3.join(", ")} maps directly to what you are looking for.`,
      subject: `${candidateObj?.primaryRole || form.role || "Senior Java Developer"} – ${candidateObj?.name || "Alex Rivera"}`
    });
    onClose();
  }

  return (
    <div className="drawer-backdrop" style={{ display: "grid", placeItems: "center", padding: "20px" }}>
      <div className="acrylic-card" style={{
        width: "100%",
        maxWidth: "640px",
        background: "rgba(11, 17, 32, 0.98)",
        border: "1px solid var(--accent-primary)",
        boxShadow: "0 20px 40px rgba(0, 0, 0, 0.8), 0 0 20px rgba(99, 102, 241, 0.3)",
        overflow: "hidden"
      }}>
        
        {/* Header */}
        <div style={{
          padding: "16px 20px",
          borderBottom: "1px solid var(--border-subtle)",
          display: "flex",
          justify: "space-between",
          alignItems: "center",
          background: "rgba(15, 23, 42, 0.9)"
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div style={{ padding: "6px", borderRadius: "6px", background: "rgba(99, 102, 241, 0.15)", color: "var(--accent-primary)" }}>
              <Users size={18} />
            </div>
            <div>
              <h2 style={{ fontSize: "14px", fontWeight: "700", color: "#F8FAFC" }}>
                {recruiter ? "Edit Recruiter Record" : "Add Recruiter for Candidate Outreach"}
              </h2>
              <span style={{ fontSize: "11px", color: "var(--text-dim)" }}>
                Target candidate: <strong>{candidateObj?.name || "Alex Rivera"}</strong> ({candidateObj?.primaryRole})
              </span>
            </div>
          </div>
          <button className="btn-ghost" onClick={onClose} style={{ padding: "4px" }}>
            <X size={16} />
          </button>
        </div>

        {/* Body Form */}
        <form onSubmit={handleSubmit} style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "14px" }}>
          
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
            <div>
              <label style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "600", display: "block", marginBottom: "4px" }}>
                Recruiter Full Name *
              </label>
              <input
                type="text"
                required
                value={form.recruiterName}
                onChange={(e) => setForm({ ...form, recruiterName: e.target.value })}
                placeholder="e.g. Marcus Vance"
                style={{ width: "100%" }}
              />
            </div>

            <div>
              <label style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "600", display: "block", marginBottom: "4px" }}>
                Recruiter Contact Email *
              </label>
              <input
                type="email"
                required
                value={form.recruiterEmail}
                onChange={(e) => setForm({ ...form, recruiterEmail: e.target.value })}
                placeholder="m.vance@stripe.com"
                style={{ width: "100%" }}
              />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
            <div>
              <label style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "600", display: "block", marginBottom: "4px" }}>
                Company Name
              </label>
              <input
                type="text"
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
                placeholder="e.g. Stripe, DataComp"
                style={{ width: "100%" }}
              />
            </div>

            <div>
              <label style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "600", display: "block", marginBottom: "4px" }}>
                Target Role Name *
              </label>
              <input
                type="text"
                required
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                placeholder="Senior Java Developer"
                style={{ width: "100%" }}
              />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
            <div>
              <label style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "600", display: "block", marginBottom: "4px" }}>
                LinkedIn Profile URL
              </label>
              <input
                type="text"
                value={form.linkedinUrl}
                onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })}
                placeholder="https://linkedin.com/in/recruiter-profile"
                style={{ width: "100%" }}
              />
            </div>

            <div>
              <label style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "600", display: "block", marginBottom: "4px" }}>
                LinkedIn Job Post URL
              </label>
              <input
                type="text"
                value={form.postUrl}
                onChange={(e) => setForm({ ...form, postUrl: e.target.value })}
                placeholder="https://linkedin.com/posts/stripe-hiring-99210"
                style={{ width: "100%" }}
              />
            </div>
          </div>

          {/* Job Description Text Box */}
          <div>
            <label style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "600", display: "block", marginBottom: "4px" }}>
              Job Description Content (Scanned for Top 3 Tech Keywords)
            </label>
            <textarea
              rows={4}
              required
              value={form.jobDescription}
              onChange={(e) => setForm({ ...form, jobDescription: e.target.value })}
              placeholder="Paste raw job post text here. Engine automatically extracts top 3 tech keywords (e.g. Java, Spring Boot, Kafka) to generate exact PDF email hook..."
              style={{ width: "100%", fontSize: "11px", fontFamily: "var(--font-ui)" }}
            />
          </div>

          {/* Dynamic Keyword Extraction Preview */}
          <div style={{
            background: "rgba(99, 102, 241, 0.1)",
            border: "1px solid rgba(99, 102, 241, 0.3)",
            borderRadius: "6px",
            padding: "10px 12px",
            fontSize: "11px"
          }}>
            <div style={{ color: "var(--accent-cyan)", fontWeight: "600", marginBottom: "4px", display: "flex", alignItems: "center", gap: "6px" }}>
              <Sparkles size={13} />
              Extracted Top 3 Tech Keywords for Email Body:
            </div>
            <div style={{ display: "flex", gap: "6px", marginBottom: "6px" }}>
              {top3.map(k => (
                <span key={k} className="tech-pill" style={{ background: "rgba(99, 102, 241, 0.2)", color: "#818CF8" }}>
                  {k}
                </span>
              ))}
            </div>
            <div style={{ fontSize: "10px", color: "var(--text-dim)", fontStyle: "italic" }}>
              Email Hook: "My hands-on experience with {top3.join(", ")} maps directly to what you are looking for."
            </div>
          </div>

          {/* Footer Actions */}
          <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", marginTop: "4px" }}>
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              <Save size={14} />
              <span>Save Recruiter Record</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
}
