import React, { useState, useEffect, useRef } from "react";
import { Terminal, Play, Pause, Trash2, Filter, Activity, ArrowDown } from "lucide-react";

export default function ConsoleTerminal({ logs = [], isBatchRunning = false, batchStatusText = "" }) {
  const [filterTag, setFilterTag] = useState("ALL");
  const [autoScroll, setAutoScroll] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const terminalEndRef = useRef(null);

  useEffect(() => {
    if (autoScroll && !isPaused) {
      terminalEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [logs, autoScroll, isPaused]);

  const filteredLogs = logs.filter(log => {
    if (filterTag === "ALL") return true;
    return log.tag === filterTag;
  });

  function getTagClass(tag) {
    switch (tag) {
      case "INFO": return "log-tag-info";
      case "SCRAPER": return "log-tag-scraper";
      case "AI_CUSTOMIZER": return "log-tag-ai";
      case "SMTP": return "log-tag-smtp";
      case "IMAP": return "log-tag-imap";
      default: return "";
    }
  }

  return (
    <div className="terminal-window" style={{ display: "flex", flexDirection: "column", height: "100%", minHeight: "340px" }}>
      
      {/* Terminal Header */}
      <div className="terminal-header">
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <Terminal size={14} color="var(--accent-cyan)" />
          <span style={{ fontSize: "11px", fontWeight: "600", color: "#F8FAFC" }}>
            Real-Time Execution Console & Streaming Logs
          </span>
          {isBatchRunning && (
            <span className="pulse-dot" style={{ backgroundColor: "var(--accent-amber)" }} title="Batch Execution Active" />
          )}
        </div>

        {/* Console Controls */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          
          {/* Tag Filter */}
          <select 
            value={filterTag} 
            onChange={(e) => setFilterTag(e.target.value)}
            style={{ padding: "2px 6px", fontSize: "10px", height: "24px" }}
          >
            <option value="ALL">All Logs</option>
            <option value="SCRAPER">Scraper</option>
            <option value="AI_CUSTOMIZER">AI Customizer</option>
            <option value="SMTP">SMTP Outreach</option>
            <option value="IMAP">IMAP Sync</option>
            <option value="INFO">Info</option>
          </select>

          {/* Auto Scroll Toggle */}
          <button 
            className="btn-ghost" 
            onClick={() => setAutoScroll(!autoScroll)}
            style={{ padding: "2px 6px", fontSize: "10px", height: "24px" }}
            title="Toggle Auto-Scroll"
          >
            <ArrowDown size={12} color={autoScroll ? "var(--accent-emerald)" : "var(--text-dim)"} />
          </button>

          {/* Pause Stream */}
          <button 
            className="btn-ghost" 
            onClick={() => setIsPaused(!isPaused)}
            style={{ padding: "2px 6px", fontSize: "10px", height: "24px" }}
            title={isPaused ? "Resume Stream" : "Pause Stream"}
          >
            {isPaused ? <Play size={12} color="var(--accent-amber)" /> : <Pause size={12} color="var(--text-dim)" />}
          </button>
        </div>
      </div>

      {/* Live Batch Progress Indicator Banner */}
      {isBatchRunning && (
        <div style={{
          background: "rgba(245, 158, 11, 0.1)",
          borderBottom: "1px solid rgba(245, 158, 11, 0.3)",
          padding: "6px 12px",
          display: "flex",
          alignItems: "center",
          gap: "8px",
          fontSize: "11px",
          color: "#FBBF24"
        }}>
          <Activity size={13} className="animate-spin" />
          <span>{batchStatusText || "Processing batch pipeline operations..."}</span>
        </div>
      )}

      {/* Log Body */}
      <div className="terminal-body" style={{ flex: 1 }}>
        {filteredLogs.length === 0 ? (
          <div style={{ color: "var(--text-dim)", fontStyle: "italic", padding: "16px", textAlign: "center" }}>
            No log events recorded yet.
          </div>
        ) : (
          filteredLogs.map((log, idx) => (
            <div key={log.id || idx} className="log-line">
              <span className="log-num">{(idx + 1).toString().padStart(2, "0")}</span>
              <span className="log-time">[{log.time}]</span>
              <span className={`log-tag ${getTagClass(log.tag)}`} style={{ fontWeight: "700" }}>
                [{log.tag}]
              </span>
              <span style={{ flex: 1, wordBreak: "break-all" }}>{log.text}</span>
            </div>
          ))
        )}
        <div ref={terminalEndRef} />
      </div>

    </div>
  );
}
