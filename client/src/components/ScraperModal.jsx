import React, { useState } from "react";
import { Linkedin, X, Play, Shield, MapPin, ExternalLink, Filter, CheckCircle, Search } from "lucide-react";

export function buildLinkedInSearchUrl(type, roleQuery, lastHours = 24) {
  const role = (roleQuery || "Java Developer").trim();
  const query = `"${role}" "Full-time" -C2C -hotlist -"available consultants" -Bench`;

  if (type === "posts" || type === "content") {
    const dateFilter = lastHours <= 24 ? "%22past-24h%22" : lastHours <= 48 ? "%22past-48h%22" : "%22past-week%22";
    return `https://www.linkedin.com/search/results/content/?datePosted=${dateFilter}&keywords=${encodeURIComponent(query)}&origin=FACETED_SEARCH&sortBy=%22date_posted%22`;
  }

  return `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(role + " recruiter US")}&origin=GLOBAL_SEARCH_HEADER`;
}

export default function ScraperModal({ isOpen, onClose, onLaunchScraper, selectedCandidateObj }) {
  const [roleQuery, setRoleQuery] = useState(selectedCandidateObj?.primaryRole || "Java Developer");
  const [location, setLocation] = useState("United States");
  const [scrollDepth, setScrollDepth] = useState(6);
  const [lastHours, setLastHours] = useState(24);
  const [strictC2CFilter, setStrictC2CFilter] = useState(true);

  const [postUrl, setPostUrl] = useState("");
  const [postContent, setPostContent] = useState("");

  if (!isOpen) return null;

  function handleOpenLinkedInTab(type) {
    const url = buildLinkedInSearchUrl(type, roleQuery, lastHours);
    window.open(url, "_blank", "noopener,noreferrer");
  }

  function handleSubmit(e) {
    e.preventDefault();
    // Open LinkedIn posts search tab automatically as requested by user!
    handleOpenLinkedInTab("posts");
    
    onLaunchScraper({
      roleQuery,
      location,
      scrollDepth: Number(scrollDepth),
      lastHours: Number(lastHours),
      strictC2CFilter,
      postUrl,
      postContent
    });
    onClose();
  }

  return (
    <div className="drawer-backdrop" style={{ display: "grid", placeItems: "center", padding: "20px" }}>
      <div className="acrylic-card" style={{
        width: "100%",
        maxWidth: "600px",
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
            <div style={{ padding: "6px", borderRadius: "6px", background: "rgba(10, 102, 194, 0.15)", color: "#0A66C2" }}>
              <Linkedin size={18} />
            </div>
            <div>
              <h2 style={{ fontSize: "14px", fontWeight: "700", color: "#F8FAFC" }}>
                LinkedIn Scraper & Job Search Engine
              </h2>
              <span style={{ fontSize: "11px", color: "var(--text-dim)" }}>
                Targeted 24h USA Hiring Posts & Recruiter Qualification Interceptor
              </span>
            </div>
          </div>
          <button className="btn-ghost" onClick={onClose} style={{ padding: "4px" }}>
            <X size={16} />
          </button>
        </div>

        {/* Form Content */}
        <form onSubmit={handleSubmit} style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "14px" }}>
          
          {/* Target Role Query */}
          <div>
            <label style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "600", display: "block", marginBottom: "4px" }}>
              Target Role Search Query
            </label>
            <input
              type="text"
              required
              value={roleQuery}
              onChange={(e) => setRoleQuery(e.target.value)}
              placeholder="e.g. Java Developer, Spring Boot Lead"
              style={{ width: "100%" }}
            />
          </div>

          {/* Location & Time Filter */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <div>
              <label style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "600", display: "block", marginBottom: "4px" }}>
                Target Location (geoUrn)
              </label>
              <div style={{ position: "relative" }}>
                <MapPin size={13} color="var(--text-dim)" style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)" }} />
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  style={{ width: "100%", paddingLeft: "28px" }}
                />
              </div>
            </div>

            <div>
              <label style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "600", display: "block", marginBottom: "4px" }}>
                Post Freshness Window
              </label>
              <select value={lastHours} onChange={(e) => setLastHours(e.target.value)} style={{ width: "100%" }}>
                <option value="24">Past 24 Hours (Strict USA)</option>
                <option value="48">Past 48 Hours</option>
                <option value="72">Past 72 Hours</option>
              </select>
            </div>
          </div>

          {/* Quick Open LinkedIn Buttons */}
          <div style={{
            background: "rgba(10, 102, 194, 0.1)",
            border: "1px solid rgba(10, 102, 194, 0.3)",
            borderRadius: "6px",
            padding: "10px 12px",
            display: "flex",
            alignItems: "center",
            justify: "space-between",
            gap: "10px"
          }}>
            <div>
              <span style={{ fontSize: "12px", fontWeight: "600", color: "#38BDF8", display: "block" }}>
                Live LinkedIn Browser Search
              </span>
              <span style={{ fontSize: "10px", color: "var(--text-dim)" }}>
                Opens LinkedIn search tab with strict 24h & C2C exclusion search query
              </span>
            </div>
            <div style={{ display: "flex", gap: "6px" }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => handleOpenLinkedInTab("posts")}
                style={{ padding: "4px 8px", fontSize: "11px" }}
              >
                <Search size={12} color="#0A66C2" />
                <span>Search Posts ↗</span>
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => handleOpenLinkedInTab("people")}
                style={{ padding: "4px 8px", fontSize: "11px" }}
              >
                <Linkedin size={12} color="#0A66C2" />
                <span>Search Recruiters ↗</span>
              </button>
            </div>
          </div>

          {/* Optional Direct Post URL & Content Qualification */}
          <div>
            <label style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "600", display: "block", marginBottom: "4px" }}>
              LinkedIn Job Post URL (Copied via 3-Dots Menu)
            </label>
            <input
              type="text"
              value={postUrl}
              onChange={(e) => setPostUrl(e.target.value)}
              placeholder="https://linkedin.com/posts/recruiter-hiring-java..."
              style={{ width: "100%" }}
            />
          </div>

          <div>
            <label style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "600", display: "block", marginBottom: "4px" }}>
              Job Post Text Content (For Strict USA / W2 / Tech Tag Qualification)
            </label>
            <textarea
              rows={3}
              value={postContent}
              onChange={(e) => setPostContent(e.target.value)}
              placeholder="Paste LinkedIn post text here to extract email, verify W2 / US location, and generate AI hook..."
              style={{ width: "100%", fontSize: "11px", fontFamily: "var(--font-ui)" }}
            />
          </div>

          {/* Strict C2C/Bench Exclusion Toggle */}
          <div style={{
            background: "rgba(15, 23, 42, 0.6)",
            border: "1px solid var(--border-dim)",
            borderRadius: "6px",
            padding: "10px 12px",
            display: "flex",
            alignItems: "center",
            justify: "space-between"
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <Shield size={15} color="var(--accent-emerald)" />
              <div>
                <span style={{ fontSize: "11px", fontWeight: "600", color: "#F8FAFC", display: "block" }}>
                  Strict C2C / Bench / Vendor Exclusion
                </span>
                <span style={{ fontSize: "10px", color: "var(--text-dim)" }}>
                  Auto-drop posts containing "hotlist", "c2c-only", "third-party"
                </span>
              </div>
            </div>
            <input
              type="checkbox"
              checked={strictC2CFilter}
              onChange={(e) => setStrictC2CFilter(e.target.checked)}
            />
          </div>

          {/* Action Buttons */}
          <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", marginTop: "4px" }}>
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              <Play size={14} />
              <span>Launch & Open LinkedIn Search ↗</span>
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}
