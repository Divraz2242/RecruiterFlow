import React from "react";
import { Users, FileCheck, Send, TrendingUp, ShieldCheck, Clock, Award, MessageSquare } from "lucide-react";

export default function MetricsGrid({ metrics = {} }) {
  const scraped = metrics.scrapedContacts24h || { total: 42, eligibleW2: 38, excludedC2C: 4 };
  const tailored = metrics.resumesTailored || { count: 31, comLockedPdfs: 31, avgMatchScore: 94.2 };
  const outreach = metrics.outreachDispatched || { sentToday: 18, limitToday: 50, pendingQueue: 6 };
  const conversion = metrics.conversionRate || { rate: 14.8, positiveReplies: 5, activeFollowups: 8 };

  const quotaPercentage = Math.round((outreach.sentToday / outreach.limitToday) * 100);

  return (
    <div style={{
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
      gap: "16px",
      padding: "16px 24px"
    }}>
      {/* Card 1: Scraped Contacts (24h) */}
      <div className="acrylic-card" style={{ padding: "16px", position: "relative" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "8px" }}>
          <div>
            <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.05em" }}>
              Scraped Contacts (24h)
            </span>
            <div style={{ fontSize: "24px", fontWeight: "700", color: "var(--text-main)", marginTop: "2px" }} className="font-mono">
              {scraped.total}
            </div>
          </div>
          <div style={{ padding: "8px", borderRadius: "8px", background: "rgba(245, 158, 11, 0.12)", color: "var(--accent-amber)" }}>
            <Users size={20} />
          </div>
        </div>
        <div style={{ display: "flex", gap: "12px", fontSize: "11px", borderTop: "1px solid var(--border-dim)", paddingTop: "8px", marginTop: "8px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "4px", color: "var(--accent-emerald)" }}>
            <ShieldCheck size={13} />
            <span>{scraped.eligibleW2} US W2 Eligible</span>
          </div>
          <div style={{ color: "var(--text-dim)" }}>
            {scraped.excludedC2C} Excluded (C2C)
          </div>
        </div>
      </div>

      {/* Card 2: Resumes Tailored */}
      <div className="acrylic-card" style={{ padding: "16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "8px" }}>
          <div>
            <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.05em" }}>
              Resumes Tailored
            </span>
            <div style={{ fontSize: "24px", fontWeight: "700", color: "#38BDF8", marginTop: "2px" }} className="font-mono">
              {tailored.count}
            </div>
          </div>
          <div style={{ padding: "8px", borderRadius: "8px", background: "rgba(6, 182, 212, 0.12)", color: "var(--accent-cyan)" }}>
            <FileCheck size={20} />
          </div>
        </div>
        <div style={{ display: "flex", gap: "12px", fontSize: "11px", borderTop: "1px solid var(--border-dim)", paddingTop: "8px", marginTop: "8px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "4px", color: "var(--text-muted)" }}>
            <Award size={13} color="var(--accent-amber)" />
            <span>Avg Match: <strong style={{ color: "#F8FAFC" }}>{tailored.avgMatchScore}%</strong></span>
          </div>
          <div style={{ color: "var(--text-dim)" }}>
            {tailored.comLockedPdfs} COM PDF Locks
          </div>
        </div>
      </div>

      {/* Card 3: Outreach Dispatched (with Radial Ring) */}
      <div className="acrylic-card" style={{ padding: "16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.05em" }}>
            Outreach Dispatched
          </span>
          <div style={{ fontSize: "24px", fontWeight: "700", color: "#818CF8", marginTop: "2px" }} className="font-mono">
            {outreach.sentToday} <span style={{ fontSize: "14px", color: "var(--text-dim)" }}>/ {outreach.limitToday}</span>
          </div>
          <div style={{ fontSize: "11px", color: "var(--accent-amber)", marginTop: "4px" }}>
            {outreach.pendingQueue} Pending Dispatches
          </div>
        </div>

        {/* Radial Progress Ring SVG */}
        <div style={{ position: "relative", width: "54px", height: "54px" }}>
          <svg width="54" height="54" viewBox="0 0 36 36" style={{ transform: "rotate(-90deg)" }}>
            <path
              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              fill="none"
              stroke="#1E293B"
              strokeWidth="3.5"
            />
            <path
              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              fill="none"
              stroke="url(#indigoGradient)"
              strokeWidth="3.5"
              strokeDasharray={`${quotaPercentage}, 100`}
              strokeLinecap="round"
            />
            <defs>
              <linearGradient id="indigoGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#6366F1" />
                <stop offset="100%" stopColor="#8B5CF6" />
              </linearGradient>
            </defs>
          </svg>
          <div style={{
            position: "absolute",
            inset: 0,
            display: "grid",
            placeItems: "center",
            fontSize: "11px",
            fontWeight: "700",
            color: "#F8FAFC"
          }} className="font-mono">
            {quotaPercentage}%
          </div>
        </div>
      </div>

      {/* Card 4: Reply & Conversion Rate */}
      <div className="acrylic-card" style={{ padding: "16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "8px" }}>
          <div>
            <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.05em" }}>
              Reply & Conversion Rate
            </span>
            <div style={{ fontSize: "24px", fontWeight: "700", color: "#34D399", marginTop: "2px" }} className="font-mono">
              {conversion.rate}%
            </div>
          </div>
          <div style={{ padding: "8px", borderRadius: "8px", background: "rgba(16, 185, 129, 0.12)", color: "var(--accent-emerald)" }}>
            <TrendingUp size={20} />
          </div>
        </div>
        <div style={{ display: "flex", gap: "12px", fontSize: "11px", borderTop: "1px solid var(--border-dim)", paddingTop: "8px", marginTop: "8px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "4px", color: "var(--accent-emerald)" }}>
            <MessageSquare size={13} />
            <span>{conversion.positiveReplies} IMAP Replies</span>
          </div>
          <div style={{ color: "var(--text-dim)" }}>
            {conversion.activeFollowups} Active Threads
          </div>
        </div>
      </div>
    </div>
  );
}
