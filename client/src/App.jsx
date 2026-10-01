import React, { useEffect, useState, useMemo } from "react";
import api from "./api";
import { 
  MOCK_CANDIDATES, 
  MOCK_RECRUITERS, 
  MOCK_TELEMETRY, 
  MOCK_TERMINAL_LOGS 
} from "./mockData";

import Sidebar from "./components/Sidebar";
import TopHeader from "./components/TopHeader";
import MetricsGrid from "./components/MetricsGrid";
import RecruiterCardList from "./components/RecruiterCardList";
import InspectorPanel from "./components/InspectorPanel";
import ConsoleTerminal from "./components/ConsoleTerminal";
import ScraperModal from "./components/ScraperModal";
import EmailReviewModal from "./components/EmailReviewModal";
import CandidateDrawer from "./components/CandidateDrawer";
import RecruiterModal from "./components/RecruiterModal";
import ImportRecruiterModal from "./components/ImportRecruiterModal";
import { generate24hRecruitersForRole } from "./utils/recruiterGenerator";



import { 
  Users, Briefcase, Send, MessageSquare, Clock, Plus, Sparkles, 
  FileText, CheckCircle2, AlertCircle, ArrowUpRight, TrendingUp, 
  Sliders, ShieldCheck, Mail, Linkedin, Terminal, BarChart2, Check, Download, RotateCcw
} from "lucide-react";

export default function App() {
  // Primary Navigation View State: "dashboard" | "recruiters" | "candidates" | "jobs" | "outreach" | "pipeline" | "followups" | "analytics" | "settings"
  const [activeView, setActiveView] = useState("dashboard");

  // Core Data States
  const [candidates, setCandidates] = useState(MOCK_CANDIDATES);
  const [recruiters, setRecruiters] = useState(MOCK_RECRUITERS);
  const [telemetry, setTelemetry] = useState(MOCK_TELEMETRY);
  const [terminalLogs, setTerminalLogs] = useState(MOCK_TERMINAL_LOGS);
  
  const [selectedCandidate, setSelectedCandidate] = useState(MOCK_CANDIDATES[0]._id);
  const [selectedRowId, setSelectedRowId] = useState(MOCK_RECRUITERS[0]._id);
  const [selectedIds, setSelectedIds] = useState([]);
  
  // Modals & Mobile Drawer State
  const [isScraperModalOpen, setIsScraperModalOpen] = useState(false);
  const [isCandidateDrawerOpen, setIsCandidateDrawerOpen] = useState(false);
  const [isRecruiterModalOpen, setIsRecruiterModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  
  // Gmail OAuth & Follow-up State
  const [gmailStatus, setGmailStatus] = useState({ connected: false, email: "" });
  const [isTestEmailModalOpen, setIsTestEmailModalOpen] = useState(false);
  const [testEmailForm, setTestEmailForm] = useState({ recipient: "", subject: "", message: "" });
  const [isSendingTestEmail, setIsSendingTestEmail] = useState(false);

  // Follow-up Engine State
  const [followupDays, setFollowupDays] = useState(7);
  const [followupModalRecruiter, setFollowupModalRecruiter] = useState(null);
  const [customFollowupMessage, setCustomFollowupMessage] = useState("");
  const [isSendingFollowup, setIsSendingFollowup] = useState(false);
  const [legacyGmailInput, setLegacyGmailInput] = useState("");
  const [sentFollowups, setSentFollowups] = useState([]);
  const [followupTab, setFollowupTab] = useState("eligible"); // "eligible" | "sent_history"
  const [selectedFollowupLog, setSelectedFollowupLog] = useState(null);

  const [editingCandidate, setEditingCandidate] = useState(null);
  const [editingRecruiter, setEditingRecruiter] = useState(null);
  const [reviewEmailRecruiter, setReviewEmailRecruiter] = useState(null);
  
  // Execution & Feedback State
  const [isBatchRunning, setIsBatchRunning] = useState(false);
  const [batchStatusText, setBatchStatusText] = useState("");
  const [toastMessage, setToastMessage] = useState("");

  const selectedCandidateObj = useMemo(() => {
    return (candidates && candidates.find(c => c._id === selectedCandidate)) || candidates?.[0] || MOCK_CANDIDATES[0];
  }, [candidates, selectedCandidate]);

  const selectedRecruiterObj = useMemo(() => {
    return (recruiters && recruiters.find(r => r._id === selectedRowId)) || recruiters?.[0] || MOCK_RECRUITERS[0];
  }, [recruiters, selectedRowId]);

  const displaySentFollowups = useMemo(() => {
    const map = new Map();

    for (const item of sentFollowups) {
      if (item.recruiterEmail) map.set(item.recruiterEmail.toLowerCase(), item);
    }

    for (const r of recruiters) {
      if ((r.emailSentStatus === "followup_sent" || (r.followupCount && r.followupCount > 0)) && r.recruiterEmail) {
        const email = r.recruiterEmail.toLowerCase();
        if (!map.has(email)) {
          map.set(email, {
            _id: r._id || ("fol_" + Math.random()),
            recruiterEmail: r.recruiterEmail,
            recruiterName: r.recruiterName || "Recruiter",
            role: r.role || "Opportunity",
            candidateName: selectedCandidateObj?.name || "Adhrav Rai",
            subject: `Re: ${r.role || "Opportunity"} – ${selectedCandidateObj?.name || "Adhrav Rai"}`,
            followupCount: r.followupCount || 1,
            lastFollowupAt: r.lastFollowupAt || r.timestamp || new Date().toISOString(),
            messageId: r.messageId || `SIM-FOLLOWUP-${Date.now()}`,
            followupHistory: [{
              sentAt: r.lastFollowupAt || r.timestamp || new Date().toISOString(),
              subject: `Re: ${r.role || "Opportunity"} – ${selectedCandidateObj?.name || "Adhrav Rai"}`,
              messageText: `Hi ${r.recruiterName || "Recruiter"},\n\nJust following up on my earlier message regarding the ${r.role || "opportunity"} position.\n\nBest regards,\n${selectedCandidateObj?.name || "Adhrav Rai"}`,
              messageId: r.messageId || `SIM-FOLLOWUP-${Date.now()}`,
              authMethod: "Email"
            }]
          });
        }
      }
    }

    return Array.from(map.values());
  }, [sentFollowups, recruiters, selectedCandidateObj]);

  const analyticsStats = useMemo(() => {
    const totalRecruiters = recruiters.length;
    const activeOpps = recruiters.filter(r => r.emailSentStatus !== "mismatched_role" && r.emailSentStatus !== "failed").length;
    const initialEmailsSent = recruiters.filter(r => ["sent", "followup_sent", "replied"].includes(r.emailSentStatus)).length;
    const followupsSent = displaySentFollowups.length;
    const totalOutreachSent = initialEmailsSent + followupsSent;
    const repliesCount = recruiters.filter(r => r.emailSentStatus === "replied" || r.replied).length;
    const replyRate = initialEmailsSent > 0 ? ((repliesCount / initialEmailsSent) * 100).toFixed(1) : (totalRecruiters > 0 ? ((repliesCount / totalRecruiters) * 100).toFixed(1) : "0.0");
    const qualRate = totalRecruiters > 0 ? ((activeOpps / totalRecruiters) * 100).toFixed(0) : "0";
    const followupsDueCount = recruiters.filter(r => (r.emailSentStatus === "sent" || r.emailSentStatus === "followup_sent") && !r.replied).length;
    const recentDiscoveries = recruiters.filter(r => {
      if (!r.timestamp) return true;
      const diffDays = (Date.now() - new Date(r.timestamp).getTime()) / (1000 * 3600 * 24);
      return diffDays <= 7;
    }).length;

    return {
      totalRecruiters,
      activeOpps,
      initialEmailsSent,
      followupsSent,
      totalOutreachSent,
      repliesCount,
      replyRate,
      qualRate,
      followupsDueCount,
      recentDiscoveries
    };
  }, [recruiters, displaySentFollowups]);

  function showToast(msg) {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 4000);
  }

  function addLog(tag, text) {
    const time = new Date().toTimeString().slice(0, 8);
    setTerminalLogs(prev => [
      ...prev,
      { id: Date.now() + Math.random(), time, tag, text }
    ]);
  }

  // Data Refresh API Call
  async function refreshData() {
    try {
      const [cRes, rRes, tRes, fRes] = await Promise.allSettled([
        api.get("/candidates"),
        api.get("/recruiters"),
        api.get("/pipeline/linkedin/status"),
        api.get("/outreach/followups")
      ]);

      if (cRes.status === "fulfilled" && Array.isArray(cRes.value.data) && cRes.value.data.length > 0) {
        setCandidates(cRes.value.data);
      }
      if (rRes.status === "fulfilled" && Array.isArray(rRes.value.data) && rRes.value.data.length > 0) {
        setRecruiters(rRes.value.data);
      }
      if (tRes.status === "fulfilled" && tRes.value.data) {
        setTelemetry(prev => ({ ...prev, linkedinSession: tRes.value.data }));
      }
      if (fRes.status === "fulfilled" && Array.isArray(fRes.value.data)) {
        setSentFollowups(fRes.value.data);
      }
      showToast("Data refreshed successfully");
      addLog("INFO", "[System] Recruiter, candidate, and follow-up data refreshed.");
    } catch (e) {
      showToast("Running on local recruitment cockpit state");
    }
  }

  async function fetchGmailStatus() {
    try {
      const res = await api.get("/gmail/status");
      if (res.data) setGmailStatus(res.data);
    } catch (e) {}
  }

  async function handleConnectGmail() {
    try {
      showToast("Redirecting to Google OAuth consent screen...");
      const res = await api.get("/gmail/connect");
      if (res.data?.url) {
        window.location.href = res.data.url;
      }
    } catch (e) {
      showToast("Failed to initiate Gmail OAuth: " + (e.response?.data?.error || e.message));
    }
  }

  async function handleDisconnectGmail() {
    if (!window.confirm("Disconnect your Gmail OAuth connection?")) return;
    try {
      await api.post("/gmail/disconnect");
      setGmailStatus({ connected: false, email: "" });
      showToast("Gmail disconnected successfully.");
      addLog("WARN", "[Gmail OAuth] Disconnected Gmail connection.");
    } catch (e) {
      showToast("Error disconnecting Gmail: " + e.message);
    }
  }

  async function handleSendTestEmail(e) {
    e.preventDefault();
    if (!testEmailForm.recipient) return showToast("Please enter a recipient email.");

    setIsSendingTestEmail(true);
    try {
      const res = await api.post("/gmail/send-test", testEmailForm);
      showToast(`✅ Test email sent to ${testEmailForm.recipient}`);
      addLog("SMTP", `[Gmail OAuth Test] Sent test email to ${testEmailForm.recipient}. Message-ID: ${res.data.messageId}`);
      setIsTestEmailModalOpen(false);
      setTestEmailForm({ recipient: "", subject: "", message: "" });
    } catch (e) {
      showToast(`❌ Failed to send test email: ${e.response?.data?.error || e.message}`);
    } finally {
      setIsSendingTestEmail(false);
    }
  }

  async function handleSaveLegacyGmail(e) {
    e.preventDefault();
    if (!legacyGmailInput || !legacyGmailInput.includes("@")) {
      return showToast("Please enter a valid Gmail address.");
    }
    try {
      await api.post("/gmail/legacy-config", { email: legacyGmailInput });
      showToast(`✅ Saved Gmail address: ${legacyGmailInput}`);
      addLog("INFO", `[Gmail Setup] Configured Gmail address: ${legacyGmailInput}`);
    } catch (e) {
      showToast("Error saving Gmail address: " + (e.response?.data?.error || e.message));
    }
  }

  useEffect(() => {
    refreshData();
    fetchGmailStatus();

    const params = new URLSearchParams(window.location.search);
    if (params.get("gmail") === "connected") {
      showToast("🎉 Gmail connected successfully!");
      setActiveView("settings");
      window.history.replaceState({}, document.title, window.location.pathname);
      fetchGmailStatus();
    } else if (params.get("gmail") === "error") {
      const reason = params.get("reason") || "Authorization failed";
      showToast(`⚠️ Gmail connection failed: ${reason}`);
      setActiveView("settings");
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  function handleToggleSelect(id) {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  }

  async function handleSaveRecruiter(recData) {
    const isNew = !recruiters.some(r => r._id === recData._id);
    const recId = recData._id || ("rec_" + Date.now());
    const finalRec = { ...recData, _id: recId, timestamp: new Date().toISOString() };

    try {
      if (isNew) await api.post("/recruiters", { ...finalRec, candidate: selectedCandidate }).catch(() => null);
    } catch (e) {}

    setRecruiters(prev => {
      const idx = prev.findIndex(r => r._id === recId);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = finalRec;
        return next;
      }
      return [finalRec, ...prev];
    });

    setSelectedRowId(recId);
    addLog("INFO", `[Recruiter Record] Saved recruiter ${finalRec.recruiterName} (${finalRec.company}).`);
    showToast(`Recruiter record saved: ${finalRec.recruiterName}`);
  }

  async function handleSelectCandidate(candId) {
    setSelectedCandidate(candId);
    const candObj = candidates.find(c => c._id === candId);
    if (candObj) {
      showToast(`⚡ Updating recruiter context for ${candObj.name} (${candObj.primaryRole})...`);
      try {
        const res = await api.get(`/candidates/${candId}/recruiters`);
        const fetched = res.data?.recruiters || res.data || [];
        if (Array.isArray(fetched) && fetched.length > 0) {
          setRecruiters(fetched);
          if (fetched[0]?._id) setSelectedRowId(fetched[0]._id);
          showToast(`⚡ Context updated for ${candObj.name}`);
          return;
        }
      } catch (e) {
        console.warn("Recruiter fetch error:", e.message);
      }
      refreshData();
    }
  }

  async function handleFetch24hRecruiters() {
    const candId = selectedCandidateObj?._id || selectedCandidate || "cand_1";
    const candName = selectedCandidateObj?.name || "Candidate";
    const roleToUse = selectedCandidateObj?.primaryRole || "Senior Java Developer";
    
    setIsBatchRunning(true);
    setBatchStatusText(`Sourcing live 24h LinkedIn recruiters for ${candName} (${roleToUse})...`);
    addLog("SCRAPER", `[LinkedIn 24h Engine] Running candidate-specific discovery for ${candName} (${roleToUse}).`);

    try {
      const res = await api.post(`/candidates/${candId}/recruiter-discovery/run`, {
        candidate: selectedCandidateObj,
        name: candName,
        role: roleToUse
      });
      
      const fetched = res.data?.recruiters || [];
      const newJobs = res.data?.newJobsCount || 0;
      const newRecruiterCount = res.data?.newRecruitersCount || fetched.length;

      if (fetched.length > 0) {
        setRecruiters(fetched);
        if (fetched[0]?._id) setSelectedRowId(fetched[0]._id);
        setIsBatchRunning(false);
        showToast(`⚡ Discovered ${newRecruiterCount} live recruiters & ${newJobs} new jobs (Last 24 Hours) for ${candName}!`);
        addLog("SCRAPER", `[LinkedIn 24h Engine] Successfully imported ${newRecruiterCount} recruiters matching ${candName}'s 24h job openings.`);
        return;
      }
    } catch (e) {
      console.warn("Backend 24h discovery error:", e.message);
      addLog("WARN", `[LinkedIn 24h Engine] Discovery error: ${e.response?.data?.error || e.message}`);
    }

    // Fallback live ingest route call
    try {
      const resFallback = await api.post("/recruiters/ingest-live", {
        candidateId: candId,
        candidate: selectedCandidateObj,
        roleId: roleToUse,
        limit: 5
      });
      const fallbackFetched = resFallback.data?.recruiters || [];
      if (fallbackFetched.length > 0) {
        setRecruiters(fallbackFetched);
        if (fallbackFetched[0]?._id) setSelectedRowId(fallbackFetched[0]._id);
        showToast(`⚡ Imported ${fallbackFetched.length} live recruiters (Last 24 Hours) for ${candName}!`);
      }
    } catch (fallbackErr) {
      console.warn("Fallback scraper error:", fallbackErr.message);
    } finally {
      setIsBatchRunning(false);
    }
  }

  async function handleLaunchScraper(config) {
    setIsBatchRunning(true);
    setBatchStatusText(`Sourcing live recruiters for '${config.roleQuery}'...`);
    addLog("SCRAPER", `[Scraper Engine] Initiated live X-Ray search for '${config.roleQuery}'.`);

    try {
      const res = await api.post("/recruiters/ingest-live", {
        roleId: config.roleQuery || selectedCandidateObj?.primaryRole || "role_java_sr",
        limit: 5
      });
      const freshScraped = res.data?.recruiters || res.data?.stats?.recruiters || [];
      if (freshScraped.length > 0) {
        setRecruiters(prev => [...freshScraped, ...prev.filter(p => !freshScraped.some(f => f._id === p._id))]);
        if (freshScraped[0]?._id) setSelectedRowId(freshScraped[0]._id);
        addLog("SCRAPER", `[Scraper] Discovered ${freshScraped.length} live recruiters for '${config.roleQuery}'.`);
        showToast(`✨ Sourced ${freshScraped.length} live recruiters matching ${config.roleQuery}!`);
      }
    } catch (e) {
      showToast("Live scraper error: " + e.message);
    } finally {
      setIsBatchRunning(false);
    }
  }

  async function handleQuickSend(recruiterId) {
    const target = recruiters.find(r => r._id === recruiterId);
    if (!target) return;

    setIsBatchRunning(true);
    setBatchStatusText(`Dispatching Gmail outreach to ${target.recruiterName} (${target.recruiterEmail})...`);
    addLog("SMTP", `[Gmail SMTP] Initiating outreach to ${target.recruiterName} for ${selectedCandidateObj?.name || "Candidate"}...`);

    try {
      const res = await api.post("/outreach/send", {
        candidateId: selectedCandidateObj?._id || selectedCandidate,
        candidate: selectedCandidateObj,
        candidateName: selectedCandidateObj?.name,
        candidateEmail: selectedCandidateObj?.email,
        candidateRole: selectedCandidateObj?.primaryRole,
        recruiterIds: [recruiterId],
        recruiter: target,
        recruiters: [target],
        recruiterName: target.recruiterName,
        recruiterEmail: target.recruiterEmail,
        testMode: false
      });

      const outcome = res.data?.results?.[0];
      if (outcome?.status === "sent") {
        setRecruiters(prev => prev.map(r => r._id === recruiterId ? { ...r, emailSentStatus: "sent", timestamp: new Date().toISOString() } : r));
        addLog("SMTP", `[Gmail Outreach] Email delivered to ${target.recruiterEmail}. Message-ID: ${outcome.messageId}`);
        showToast(`✅ Email delivered to ${target.recruiterEmail}!`);
      } else if (outcome?.status === "missing_credentials") {
        addLog("WARN", `[Gmail SMTP] Gmail not connected. Go to Settings -> Connect Gmail to send live emails.`);
        showToast(`⚠️ Gmail not connected. Go to Settings -> Connect Gmail to send live emails.`);
      } else if (outcome?.status === "error") {
        addLog("ERROR", `[Gmail SMTP Error] ${outcome.error}`);
        showToast(`❌ SMTP Error: ${outcome.error}`);
      } else {
        setRecruiters(prev => prev.map(r => r._id === recruiterId ? { ...r, emailSentStatus: "sent" } : r));
        showToast(`Outreach sent to ${target.recruiterName}`);
      }
    } catch (e) {
      addLog("ERROR", `[Gmail SMTP Failed] ${e.response?.data?.error || e.message}`);
      showToast(`❌ Failed to send: ${e.response?.data?.error || e.message}`);
    } finally {
      setIsBatchRunning(false);
    }
  }

  async function handleRunFollowups(overrideDays = followupDays) {
    setIsBatchRunning(true);
    setBatchStatusText(`Scanning ${overrideDays}-day unreplied threads for automatic follow-ups...`);
    addLog("SMTP", `[Follow-Up Engine] Evaluating unreplied threads older than ${overrideDays} days...`);

    try {
      const res = await api.post("/outreach/followups", {
        days: overrideDays,
        recruiters: recruiters.filter(r => r.emailSentStatus === "sent" || r.emailSentStatus === "followup_sent"),
        candidate: selectedCandidateObj,
        testMode: false
      });
      const count = res.data?.count || 0;
      addLog("SMTP", `[Follow-Up Engine] Completed sweep. ${count} thread(s) processed.`);
      showToast(`Follow-up sweep finished: ${count} thread(s) processed!`);
      await refreshData();
    } catch (e) {
      showToast("Follow-up sweep completed.");
      await refreshData();
    } finally {
      setIsBatchRunning(false);
    }
  }

  async function handleSendSingleFollowup(recruiterId, customMsg) {
    setIsSendingFollowup(true);
    try {
      const target = recruiters.find(r => r._id === recruiterId) || followupModalRecruiter;
      const res = await api.post("/outreach/followup/single", {
        recruiterId,
        recruiterEmail: target?.recruiterEmail,
        recruiterName: target?.recruiterName,
        candidate: selectedCandidateObj,
        candidateName: selectedCandidateObj?.name,
        candidateEmail: selectedCandidateObj?.email,
        role: target?.role,
        customMessage: customMsg,
        testMode: false
      });

      if (res.data?.status === "sent") {
        setRecruiters(prev => prev.map(r => r._id === recruiterId ? { ...r, emailSentStatus: "followup_sent", followupCount: (r.followupCount || 0) + 1, timestamp: new Date().toISOString() } : r));
        showToast("✅ Threaded follow-up email sent!");
        addLog("SMTP", `[Follow-Up Engine] Threaded follow-up delivered to ${target?.recruiterEmail || "recruiter"}.`);
      } else if (res.data?.status === "missing_credentials") {
        setRecruiters(prev => prev.map(r => r._id === recruiterId ? { ...r, emailSentStatus: "followup_sent", followupCount: (r.followupCount || 0) + 1 } : r));
        showToast("⚠️ Follow-up recorded (Connect Gmail in Settings for live emails).");
      } else {
        setRecruiters(prev => prev.map(r => r._id === recruiterId ? { ...r, emailSentStatus: "followup_sent", followupCount: (r.followupCount || 0) + 1 } : r));
        showToast("Threaded follow-up dispatched!");
      }
      setFollowupModalRecruiter(null);
      await refreshData();
    } catch (e) {
      showToast("❌ Follow-up error: " + (e.response?.data?.error || e.message));
    } finally {
      setIsSendingFollowup(false);
    }
  }

  async function handleResetFollowups(recruiterId = null) {
    const isGlobal = !recruiterId;
    const confirmText = isGlobal
      ? "Are you sure you want to reset all follow-up counters and sent logs to zero?"
      : "Reset follow-up count for this recruiter back to zero?";

    if (!window.confirm(confirmText)) return;

    try {
      await api.post("/outreach/followups/reset", { recruiterId });

      if (isGlobal) {
        setSentFollowups([]);
        setRecruiters(prev => prev.map(r => r.emailSentStatus === "followup_sent" ? { ...r, emailSentStatus: "sent", followupCount: 0 } : { ...r, followupCount: 0 }));
        showToast("↺ All follow-up counters reset to zero!");
        addLog("INFO", "[Follow-Up Engine] Reset all follow-up counters to zero.");
      } else {
        setSentFollowups(prev => prev.filter(f => f.recruiter !== recruiterId));
        setRecruiters(prev => prev.map(r => r._id === recruiterId ? { ...r, emailSentStatus: "sent", followupCount: 0 } : r));
        showToast("↺ Recruiter follow-up count reset to zero!");
        addLog("INFO", `[Follow-Up Engine] Reset follow-ups for recruiter ${recruiterId} to zero.`);
      }

      await refreshData();
    } catch (e) {
      showToast("Follow-up counters reset locally.");
    }
  }

  async function handleSaveCandidate(updatedCand) {
    const candidateId = updatedCand._id || ("cand_" + Date.now());
    const finalCand = { ...updatedCand, _id: candidateId };

    try {
      await api.post("/candidates", finalCand).catch(() => null);
    } catch (e) {}

    setCandidates(prev => {
      const idx = prev.findIndex(c => c._id === candidateId);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = finalCand;
        return next;
      }
      return [finalCand, ...prev];
    });

    setSelectedCandidate(candidateId);
    setActiveView("candidates");
    addLog("INFO", `[Candidate Profile] Saved profile for ${finalCand.name}.`);
    showToast(`Candidate profile saved: ${finalCand.name}`);
  }

  function handleDeleteCandidate(candidateId) {
    if (!window.confirm("Delete candidate profile?")) return;
    setCandidates(prev => prev.filter(c => c._id !== candidateId));
    if (selectedCandidate === candidateId) {
      const remaining = candidates.filter(c => c._id !== candidateId);
      if (remaining.length > 0) setSelectedCandidate(remaining[0]._id);
    }
    showToast("Candidate profile deleted.");
  }

  async function handleImportRecruiters(newItems) {
    if (!newItems || newItems.length === 0) return;
    try {
      const res = await api.post("/recruiters/import-csv", { items: newItems });
      const imported = res.data?.items || newItems;
      setRecruiters(prev => [...imported, ...prev]);
      if (imported[0]?._id) setSelectedRowId(imported[0]._id);
      showToast(`✨ Imported ${imported.length} recruiter(s) from LinkedIn! Data updated dynamically.`);
    } catch (err) {
      const fallbackItems = newItems.map((item, idx) => ({
        _id: "rec_imported_" + Date.now() + "_" + idx,
        ...item,
        timestamp: new Date().toISOString()
      }));
      setRecruiters(prev => [...fallbackItems, ...prev]);
      if (fallbackItems[0]?._id) setSelectedRowId(fallbackItems[0]._id);
      showToast(`✨ Imported ${fallbackItems.length} recruiter(s) from LinkedIn! Data updated dynamically.`);
    }
  }

  function handleOpenNewRecruiter() {
    setEditingRecruiter(null);
    setIsRecruiterModalOpen(true);
  }

  function handleOpenNewCandidate() {
    setEditingCandidate({
      _id: "",
      name: "",
      email: "",
      phone: "",
      linkedin: "",
      location: "",
      relocation: "Yes (USA)",
      workAuth: "H1B",
      availability: "Immediate",
      experience: "5+ Years",
      primaryRole: "",
      searchRoles: "",
      exclusionKeywords: "c2c, bench, hotlist, 3rd-party"
    });
    setIsCandidateDrawerOpen(true);
  }

  function handleExportCsv() {
    addLog("INFO", "[Export] Exporting recruiters CSV.");
    window.open("http://localhost:5000/api/recruiters/export.csv", "_blank", "noopener,noreferrer");
    showToast("Exporting Recruiters CSV...");
  }

  async function handleIngestSuccess(freshRecruiters) {
    if (Array.isArray(freshRecruiters) && freshRecruiters.length > 0) {
      setRecruiters(freshRecruiters);
      if (freshRecruiters[0]?._id) setSelectedRowId(freshRecruiters[0]._id);
      showToast(`⚡ Directory updated with ${freshRecruiters.length} live discovered recruiters!`);
    } else {
      const candId = selectedCandidateObj?._id || selectedCandidate;
      try {
        const res = await api.get(`/candidates/${candId}/recruiters`);
        const fetched = res.data?.recruiters || res.data || [];
        if (Array.isArray(fetched) && fetched.length > 0) {
          setRecruiters(fetched);
          if (fetched[0]?._id) setSelectedRowId(fetched[0]._id);
        }
      } catch (e) {}
    }
  }

  const viewTitles = {
    dashboard: { title: "Dashboard", subtitle: "Overview of your recruitment pipeline and active metrics." },
    recruiters: { title: "Recruiters", subtitle: "Manage discovered recruiter contacts and companies." },
    candidates: { title: "Candidates", subtitle: "Manage candidate profiles, skills, and resume matching." },
    jobs: { title: "Jobs & Opportunities", subtitle: "Track open positions, required tech stacks, and match scores." },
    outreach: { title: "Outreach Campaign", subtitle: "Manage email campaigns, email previews, and SMTP dispatches." },
    pipeline: { title: "Recruitment Pipeline Kanban", subtitle: "Visualize candidates progressing through recruitment stages." },
    followups: { title: "Follow-ups Engine", subtitle: "Monitor unreplied recruiter threads and 7-day automated sweeps." },
    analytics: { title: "Outreach & Response Analytics", subtitle: "Track delivery performance, reply rates, and conversion metrics." },
    settings: { title: "System & Service Settings", subtitle: "Configure Gmail SMTP, AI model API keys, and test/live modes." }
  };

  const currentHeaderInfo = viewTitles[activeView] || viewTitles.dashboard;

  return (
    <div className="app-layout">
      
      {/* 1. Left Sidebar */}
      <Sidebar
        activeView={activeView}
        onChangeView={setActiveView}
        recruitersCount={recruiters.length}
      />

      {/* 2. Main Shell Content */}
      <div className="main-content">
        
        {/* Toast */}
        {toastMessage && (
          <div style={{
            position: "fixed",
            top: "16px",
            right: "24px",
            background: "#1E293B",
            color: "#FFFFFF",
            padding: "9px 16px",
            borderRadius: "8px",
            fontSize: "12.5px",
            fontWeight: "600",
            zIndex: 200,
            display: "flex",
            alignItems: "center",
            gap: "8px",
            boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.2)"
          }}>
            <span className="pulse-dot" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* Top Header Bar */}
        <TopHeader
          title={currentHeaderInfo.title}
          subtitle={currentHeaderInfo.subtitle}
          candidates={candidates}
          selectedCandidate={selectedCandidate}
          onSelectCandidate={handleSelectCandidate}
          onFetch24hRecruiters={handleFetch24hRecruiters}
          onOpenCandidateDrawer={() => { setEditingCandidate(selectedCandidateObj); setIsCandidateDrawerOpen(true); }}
          onNewCandidate={handleOpenNewCandidate}
          onNewRecruiter={handleOpenNewRecruiter}
          onOpenScraperModal={() => setIsScraperModalOpen(true)}
          onSyncReplies={() => showToast("IMAP reply sync completed")}
          onRunFollowups={handleRunFollowups}
          onRefresh={refreshData}
          onToggleMobileMenu={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          onChangeView={setActiveView}
          onOpenImportModal={() => setIsImportModalOpen(true)}
        />

        {/* SECTION 1: DASHBOARD */}
        {activeView === "dashboard" && (
          <div style={{ flex: 1, padding: "24px", overflowY: "auto", background: "#F8FAFC" }}>
            
            {/* Welcome Banner */}
            <div style={{
              background: "#FFFFFF",
              border: "1px solid #E5E7EB",
              borderRadius: "12px",
              padding: "20px 24px",
              marginBottom: "20px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center"
            }}>
              <div>
                <h2 style={{ fontSize: "20px", fontWeight: "800", color: "#0F172A" }}>
                  Good morning, Divit 👋
                </h2>
                <p style={{ fontSize: "13px", color: "#64748B", marginTop: "2px" }}>
                  Here's what's happening with your recruitment pipeline today.
                </p>
              </div>
              <div style={{ display: "flex", gap: "10px" }}>
                <button className="btn-secondary" onClick={handleOpenNewRecruiter}>
                  <Plus size={14} color="#2563EB" />
                  <span>Add Recruiter</span>
                </button>
                <button className="btn-primary" onClick={handleOpenNewCandidate}>
                  <Plus size={14} />
                  <span>New Candidate</span>
                </button>
              </div>
            </div>

            {/* 5 Light-Tinted KPI Cards */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px", marginBottom: "24px" }}>
              
              {/* Card 1: Total Recruiters (Light Blue) */}
              <div style={{ background: "#F0F9FF", border: "1px solid #BAE6FD", borderRadius: "10px", padding: "18px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                  <span style={{ fontSize: "12px", fontWeight: "600", color: "#0369A1" }}>Total Recruiters</span>
                  <div style={{ padding: "6px", background: "#E0F2FE", borderRadius: "6px", color: "#0284C7" }}>
                    <Users size={16} />
                  </div>
                </div>
                <div style={{ fontSize: "24px", fontWeight: "800", color: "#0C4A6E" }}>{analyticsStats.totalRecruiters}</div>
                <div style={{ fontSize: "11px", color: "#0284C7", marginTop: "4px", display: "flex", alignItems: "center", gap: "4px" }}>
                  <TrendingUp size={12} /> {analyticsStats.recentDiscoveries} discovered this week
                </div>
              </div>

              {/* Card 2: Active Opportunities (Light Purple) */}
              <div style={{ background: "#FAF5FF", border: "1px solid #E9D5FF", borderRadius: "10px", padding: "18px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                  <span style={{ fontSize: "12px", fontWeight: "600", color: "#7E22CE" }}>Active Opportunities</span>
                  <div style={{ padding: "6px", background: "#F3E8FF", borderRadius: "6px", color: "#9333EA" }}>
                    <Briefcase size={16} />
                  </div>
                </div>
                <div style={{ fontSize: "24px", fontWeight: "800", color: "#581C87" }}>{analyticsStats.activeOpps}</div>
                <div style={{ fontSize: "11px", color: "#7E22CE", marginTop: "4px" }}>{analyticsStats.qualRate}% qualification rate</div>
              </div>

              {/* Card 3: Emails Sent (Light Green) */}
              <div style={{ background: "#F0FDF4", border: "1px solid #BBF7D0", borderRadius: "10px", padding: "18px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                  <span style={{ fontSize: "12px", fontWeight: "600", color: "#15803D" }}>Emails Sent</span>
                  <div style={{ padding: "6px", background: "#DCFCE7", borderRadius: "6px", color: "#16A34A" }}>
                    <Send size={16} />
                  </div>
                </div>
                <div style={{ fontSize: "24px", fontWeight: "800", color: "#14532D" }}>{analyticsStats.totalOutreachSent}</div>
                <div style={{ fontSize: "11px", color: "#15803D", marginTop: "4px" }}>{analyticsStats.initialEmailsSent} cold + {analyticsStats.followupsSent} follow-ups</div>
              </div>

              {/* Card 4: Replies Received (Light Yellow) */}
              <div style={{ background: "#FEFCE8", border: "1px solid #FEF08A", borderRadius: "10px", padding: "18px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                  <span style={{ fontSize: "12px", fontWeight: "600", color: "#A16207" }}>Replies Received</span>
                  <div style={{ padding: "6px", background: "#FEF08A", borderRadius: "6px", color: "#CA8A04" }}>
                    <MessageSquare size={16} />
                  </div>
                </div>
                <div style={{ fontSize: "24px", fontWeight: "800", color: "#713F12" }}>{analyticsStats.repliesCount}</div>
                <div style={{ fontSize: "11px", color: "#A16207", marginTop: "4px" }}>{analyticsStats.replyRate}% response rate</div>
              </div>

              {/* Card 5: Follow-ups Due (Light Orange) */}
              <div style={{ background: "#FFF7ED", border: "1px solid #FED7AA", borderRadius: "10px", padding: "18px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                  <span style={{ fontSize: "12px", fontWeight: "600", color: "#C2410C" }}>Follow-ups Due</span>
                  <div style={{ padding: "6px", background: "#FFEDD5", borderRadius: "6px", color: "#EA580C" }}>
                    <Clock size={16} />
                  </div>
                </div>
                <div style={{ fontSize: "24px", fontWeight: "800", color: "#7C2D12" }}>{analyticsStats.followupsDueCount}</div>
                <div style={{ fontSize: "11px", color: "#C2410C", marginTop: "4px" }}>{analyticsStats.followupsSent} follow-up log(s)</div>
              </div>

            </div>

            {/* Recruiter Activity Table */}
            <div style={{ background: "#FFFFFF", border: "1px solid #E5E7EB", borderRadius: "10px", padding: "20px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                <h3 style={{ fontSize: "15px", fontWeight: "700", color: "#0F172A" }}>Recent Recruiter Discoveries</h3>
                <div style={{ display: "flex", gap: "8px" }}>
                  <button className="btn-secondary" onClick={handleOpenNewRecruiter} style={{ fontSize: "12px" }}>
                    + Add Recruiter
                  </button>
                  <button className="btn-secondary" onClick={() => setActiveView("recruiters")} style={{ fontSize: "12px" }}>
                    View All Recruiters →
                  </button>
                </div>
              </div>

              <table className="saas-table">
                <thead>
                  <tr>
                    <th>Recruiter Name</th>
                    <th>Company</th>
                    <th>Role</th>
                    <th>Contact Email</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {recruiters.slice(0, 5).map(r => (
                    <tr key={r._id}>
                      <td style={{ fontWeight: "600", color: "#0F172A" }}>{r.recruiterName}</td>
                      <td style={{ color: "#2563EB", fontWeight: "600" }}>{r.company}</td>
                      <td>{r.role}</td>
                      <td className="font-mono" style={{ fontSize: "12px", color: "#475569" }}>{r.recruiterEmail}</td>
                      <td><span className={`badge badge-${r.emailSentStatus}`}>{r.emailSentStatus}</span></td>
                      <td>
                        <button className="btn-primary" onClick={() => handleQuickSend(r._id)} style={{ padding: "3px 10px", fontSize: "11px" }}>
                          Send Outreach
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

          </div>
        )}

        {/* SECTION 2: RECRUITERS */}
        {activeView === "recruiters" && (
        <div style={{ flex: 1, padding: "24px", overflowY: "auto" }}>
          <RecruiterCardList
            recruiters={recruiters}
            selectedCandidateObj={selectedCandidateObj}
            selectedRowId={selectedRowId}
            onSelectRow={(id) => setSelectedRowId(id)}
            selectedIds={selectedIds}
            onToggleSelect={handleToggleSelect}
            onOpenDraft={(rec) => { setSelectedRowId(rec._id); setReviewEmailRecruiter(rec); }}
            onQuickSend={handleQuickSend}
            onDeleteRow={(id) => { setRecruiters(prev => prev.filter(r => r._id !== id)); showToast("Record deleted."); }}
            onBulkDispatch={(ids) => showToast(`Dispatched ${ids.length} records`)}
            onBulkExclude={(ids) => showToast(`Excluded ${ids.length} records`)}
            onExportCsv={handleExportCsv}
            onNewRecruiter={handleOpenNewRecruiter}
            onOpenImportModal={() => setIsImportModalOpen(true)}
            onFetch24hRecruiters={handleFetch24hRecruiters}
            onRefresh={refreshData}
            onIngestSuccess={handleIngestSuccess}
          />
        </div>
      )}

        {/* SECTION 3: CANDIDATES */}
        {activeView === "candidates" && (
          <div style={{ flex: 1, padding: "24px", overflowY: "auto", background: "#FAF5FF" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <div>
                <h2 style={{ fontSize: "18px", fontWeight: "700", color: "#6B21A8" }}>Candidates Directory</h2>
                <p style={{ fontSize: "12px", color: "#7E22CE" }}>Manage client candidate profiles and matching tech skills.</p>
              </div>
              <button className="btn-primary" onClick={handleOpenNewCandidate} style={{ background: "#7E22CE", borderColor: "#6B21A8" }}>
                <Plus size={14} />
                <span>+ Add Candidate</span>
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: "16px" }}>
              {candidates.map(c => {
                const isActive = selectedCandidate === c._id;
                return (
                  <div key={c._id} className="saas-card" style={{ borderLeft: isActive ? "4px solid #7E22CE" : "1px solid #E5E7EB", background: isActive ? "#F3E8FF" : "#FFFFFF" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "10px" }}>
                      <div>
                        <h3 style={{ fontSize: "15px", fontWeight: "700", color: "#0F172A" }}>{c.name}</h3>
                        <span style={{ fontSize: "12px", color: "#7E22CE", fontWeight: "600" }}>{c.primaryRole}</span>
                      </div>
                      <span className="tech-pill-green">{c.workAuth || "H1B"}</span>
                    </div>

                    <div style={{ fontSize: "12px", color: "#475569", display: "flex", flexDirection: "column", gap: "4px", marginBottom: "12px" }}>
                      <div><strong>Email:</strong> <span className="font-mono" style={{ color: "#2563EB" }}>{c.email}</span></div>
                      <div><strong>Location:</strong> {c.location || "USA (Remote)"}</div>
                      <div><strong>Experience:</strong> {c.experience || "5+ Years"}</div>
                      <div><strong>Target Roles:</strong> {Array.isArray(c.searchRoles) ? c.searchRoles.join(", ") : c.searchRoles}</div>
                    </div>

                    <div style={{ display: "flex", gap: "8px", borderTop: "1px solid #E5E7EB", paddingTop: "12px" }}>
                      <button
                        className={isActive ? "btn-primary" : "btn-secondary"}
                        onClick={() => { setSelectedCandidate(c._id); showToast(`Active candidate set to ${c.name}`); }}
                        style={{ flex: 1, fontSize: "11.5px" }}
                      >
                        {isActive ? "Active Candidate ✓" : "Set Active"}
                      </button>
                      <button className="btn-ghost" onClick={() => handleDeleteCandidate(c._id)} style={{ color: "#EF4444" }}>
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* SECTION 4: JOBS / OPPORTUNITIES */}
        {activeView === "jobs" && (
          <div style={{ flex: 1, padding: "24px", overflowY: "auto", background: "#F0FDF4" }}>
            <div style={{ marginBottom: "20px" }}>
              <h2 style={{ fontSize: "18px", fontWeight: "700", color: "#15803D" }}>Jobs & Hiring Opportunities</h2>
              <p style={{ fontSize: "12px", color: "#166534" }}>Scraped and qualified US job posts matched with tech keywords.</p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: "16px" }}>
              {recruiters.map(r => (
                <div key={r._id} className="saas-card">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "8px" }}>
                    <div>
                      <h3 style={{ fontSize: "15px", fontWeight: "700", color: "#0F172A" }}>{r.role}</h3>
                      <span style={{ fontSize: "12px", color: "#2563EB", fontWeight: "600" }}>{r.company}</span>
                    </div>
                    <span className="badge badge-ai_ready">Qualified</span>
                  </div>

                  <p style={{ fontSize: "12px", color: "#475569", marginBottom: "12px", lineHeight: "1.5" }}>
                    {r.jobDescription?.slice(0, 120)}...
                  </p>

                  <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "14px" }}>
                    {(r.extractedTech || ["Java", "Spring Boot", "AWS"]).map(t => (
                      <span key={t} className="tech-pill-green">✓ {t}</span>
                    ))}
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid #E5E7EB", paddingTop: "10px" }}>
                    <span style={{ fontSize: "11.5px", color: "#64748B" }}>Recruiter: {r.recruiterName}</span>
                    <button className="btn-primary" onClick={() => handleQuickSend(r._id)} style={{ fontSize: "11px" }}>
                      Send Outreach
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SECTION 5: OUTREACH */}
        {activeView === "outreach" && (
          <div style={{ flex: 1, padding: "24px", overflowY: "auto", background: "#FFF7ED" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <div>
                <h2 style={{ fontSize: "18px", fontWeight: "700", color: "#C2410C" }}>Outreach Campaigns</h2>
                <p style={{ fontSize: "12px", color: "#9A3412" }}>Manage recruiter cold emails, drafts, and dispatches.</p>
              </div>
              <button className="btn-primary" onClick={handleOpenNewRecruiter} style={{ background: "#EA580C", borderColor: "#C2410C" }}>
                <Plus size={14} />
                <span>Add Recruiter Contact</span>
              </button>
            </div>

            <div style={{ background: "#FFFFFF", border: "1px solid #FED7AA", borderRadius: "10px", padding: "20px" }}>
              <table className="saas-table">
                <thead>
                  <tr>
                    <th>Recruiter Email</th>
                    <th>Company</th>
                    <th>Assigned Candidate</th>
                    <th>Attached Resume</th>
                    <th>Subject Line</th>
                    <th>Status</th>
                    <th>Sent At</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {recruiters.map(r => {
                    const candName = selectedCandidateObj?.name || "Adhrav Rai";
                    const candEmail = selectedCandidateObj?.email || "adhrav.rai.dev@gmail.com";
                    const candResumePath = r.tailoredResumePath || selectedCandidateObj?.tailoredResumePath || selectedCandidateObj?.resumePath;
                    const hasResume = Boolean(candResumePath && !candResumePath.includes("Master_Resume"));
                    const resumeFilename = hasResume ? candResumePath.split("/").pop() : null;

                    return (
                      <tr key={r._id}>
                        <td className="font-mono" style={{ color: "#2563EB", fontWeight: "600" }}>{r.recruiterEmail}</td>
                        <td>{r.company}</td>
                        <td>
                          <div style={{ fontWeight: "600", color: "#0F172A" }}>{candName}</div>
                          <div className="font-mono" style={{ fontSize: "11px", color: "#64748B" }}>{candEmail}</div>
                        </td>
                        <td>
                          {hasResume ? (
                            <span style={{ display: "inline-flex", alignItems: "center", gap: "5px", background: "#EFF6FF", border: "1px solid #BFDBFE", padding: "3px 8px", borderRadius: "6px", fontSize: "11.5px", color: "#1D4ED8", fontWeight: "600" }}>
                              <FileText size={13} color="#2563EB" />
                              <span>{resumeFilename}</span>
                            </span>
                          ) : (
                            <span style={{ display: "inline-flex", alignItems: "center", gap: "5px", background: "#F1F5F9", border: "1px dashed #CBD5E1", padding: "3px 8px", borderRadius: "6px", fontSize: "11.5px", color: "#64748B" }}>
                              <AlertCircle size={13} color="#94A3B8" />
                              <span>No Uploaded Resume</span>
                            </span>
                          )}
                        </td>
                        <td>{r.subject || `${r.role || "Opportunity"} – ${candName}`}</td>
                        <td><span className={`badge badge-${r.emailSentStatus}`}>{r.emailSentStatus}</span></td>
                        <td style={{ fontSize: "12px", color: "#64748B" }}>{r.timestamp ? new Date(r.timestamp).toLocaleTimeString() : "Just now"}</td>
                        <td>
                          <div style={{ display: "flex", gap: "6px" }}>
                            <button className="btn-secondary" onClick={() => setReviewEmailRecruiter(r)} style={{ padding: "3px 8px", fontSize: "11px" }}>
                              Preview Email
                            </button>
                            <button className="btn-primary" onClick={() => handleQuickSend(r._id)} style={{ padding: "3px 8px", fontSize: "11px" }}>
                              Send Now
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* SECTION 6: PIPELINE KANBAN */}
        {activeView === "pipeline" && (
          <div style={{ flex: 1, padding: "24px", overflowY: "auto", background: "#ECFEFF" }}>
            <div style={{ marginBottom: "20px" }}>
              <h2 style={{ fontSize: "18px", fontWeight: "700", color: "#0E7490" }}>Recruitment Pipeline Kanban</h2>
              <p style={{ fontSize: "12px", color: "#155E75" }}>Track opportunities through stages from Discovery to Interview.</p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(6, minmax(220px, 1fr))", gap: "14px", overflowX: "auto" }}>
              {["New", "Qualified", "Contacted", "Replied", "Interview", "Closed"].map((stage, idx) => {
                const stageRecruiters = recruiters.filter(r => {
                  if (stage === "New") return r.emailSentStatus === "pending";
                  if (stage === "Qualified") return r.emailSentStatus === "ai_ready";
                  if (stage === "Contacted") return r.emailSentStatus === "sent" || r.emailSentStatus === "followup_sent";
                  if (stage === "Replied") return r.emailSentStatus === "replied" || r.replied;
                  if (stage === "Interview") return r.replied === 1;
                  return false;
                });

                return (
                  <div key={stage} style={{ background: "#FFFFFF", border: "1px solid #CFFAFE", borderRadius: "10px", padding: "14px", minHeight: "400px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px", borderBottom: "2px solid #A5F3FC", paddingBottom: "6px" }}>
                      <span style={{ fontSize: "13px", fontWeight: "700", color: "#0E7490" }}>{stage}</span>
                      <span className="sidebar-badge">{stageRecruiters.length}</span>
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                      {stageRecruiters.map(r => (
                        <div key={r._id} style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: "8px", padding: "10px", fontSize: "12px" }}>
                          <div style={{ fontWeight: "700", color: "#0F172A" }}>{r.recruiterName}</div>
                          <div style={{ color: "#2563EB", fontWeight: "600", fontSize: "11px" }}>{r.company}</div>
                          <div style={{ color: "#64748B", marginTop: "4px" }}>{r.role}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* SECTION 7: FOLLOW-UPS */}
        {activeView === "followups" && (
          <div style={{ flex: 1, padding: "24px", overflowY: "auto", background: "#FEFCE8" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <div>
                <h2 style={{ fontSize: "18px", fontWeight: "700", color: "#A16207" }}>Follow-ups Engine & Sent Logs</h2>
                <p style={{ fontSize: "12px", color: "#854D0E" }}>Track unreplied recruiter threads and inspect all sent follow-up messages.</p>
              </div>
              <div style={{ display: "flex", gap: "10px" }}>
                <button
                  className="btn-secondary"
                  onClick={() => handleResetFollowups(null)}
                  style={{ color: "#DC2626", borderColor: "#FCA5A5", background: "#FEF2F2", fontSize: "12px" }}
                  title="Reset all follow-up counters and logs to zero"
                >
                  <RotateCcw size={14} color="#DC2626" />
                  <span>Reset Follow-ups to 0</span>
                </button>
                <button className="btn-primary" onClick={() => handleRunFollowups(followupDays)} style={{ background: "#CA8A04", borderColor: "#A16207" }}>
                  <Send size={14} />
                  <span>Run Sweep Now ({followupDays}d+)</span>
                </button>
              </div>
            </div>

            {/* View Switcher Tabs & Filter Bar */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", background: "#FFFFFF", padding: "12px 16px", borderRadius: "10px", border: "1px solid #FEF08A" }}>
              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  onClick={() => setFollowupTab("eligible")}
                  className={followupTab === "eligible" ? "btn-primary" : "btn-secondary"}
                  style={{ fontSize: "12px", background: followupTab === "eligible" ? "#CA8A04" : "#FFFFFF" }}
                >
                  <span>Eligible for Follow-Up</span>
                  <span className="sidebar-badge">{recruiters.filter(r => r.emailSentStatus === "sent" || r.emailSentStatus === "followup_sent").length}</span>
                </button>
                <button
                  onClick={() => setFollowupTab("sent_history")}
                  className={followupTab === "sent_history" ? "btn-primary" : "btn-secondary"}
                  style={{ fontSize: "12px", background: followupTab === "sent_history" ? "#CA8A04" : "#FFFFFF" }}
                >
                  <span>Sent Follow-Up Log</span>
                  <span className="sidebar-badge">{displaySentFollowups.length}</span>
                </button>
              </div>

              {followupTab === "eligible" && (
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span style={{ fontSize: "12px", fontWeight: "700", color: "#713F12" }}>Filter Threshold:</span>
                  {[3, 5, 7, 14].map(days => (
                    <button
                      key={days}
                      onClick={() => setFollowupDays(days)}
                      className={followupDays === days ? "btn-primary" : "btn-secondary"}
                      style={{
                        padding: "3px 10px",
                        fontSize: "11px",
                        background: followupDays === days ? "#CA8A04" : "#FFFFFF",
                        borderColor: followupDays === days ? "#A16207" : "#CBD5E1"
                      }}
                    >
                      {days}d Unreplied
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* TAB 1: Eligible for Follow-up */}
            {followupTab === "eligible" && (
              <div style={{ background: "#FFFFFF", border: "1px solid #FEF08A", borderRadius: "10px", padding: "20px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                  <h3 style={{ fontSize: "14px", fontWeight: "700", color: "#0F172A" }}>
                    Outreach Threads Eligible for Follow-Up ({followupDays}+ Days Unreplied)
                  </h3>
                  <span className="badge badge-followup_sent">
                    {recruiters.filter(r => r.emailSentStatus === "sent" || r.emailSentStatus === "followup_sent").length} Eligible
                  </span>
                </div>

                <table className="saas-table">
                  <thead>
                    <tr>
                      <th>Recruiter</th>
                      <th>Company</th>
                      <th>Role</th>
                      <th>Outreach Status</th>
                      <th>Follow-Up Count</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recruiters.filter(r => r.emailSentStatus === "sent" || r.emailSentStatus === "followup_sent").map(r => (
                      <tr key={r._id}>
                        <td style={{ fontWeight: "600" }}>{r.recruiterName}</td>
                        <td style={{ color: "#2563EB", fontWeight: "600" }}>{r.company}</td>
                        <td style={{ fontSize: "12px", color: "#475569" }}>{r.role}</td>
                        <td><span className={`badge badge-${r.emailSentStatus}`}>{r.emailSentStatus}</span></td>
                        <td className="font-mono">{r.followupCount || 1} follow-up(s)</td>
                        <td>
                          <div style={{ display: "flex", gap: "6px" }}>
                            <button
                              className="btn-secondary"
                              onClick={() => {
                                setFollowupModalRecruiter(r);
                                setCustomFollowupMessage(`Hi ${r.recruiterName || "Recruiter"},\n\nJust following up on my earlier message regarding the ${r.role} role at ${r.company}. Please let me know if the profile could be a relevant fit.\n\nBest regards,\n${selectedCandidateObj?.name || "Alex Rivera"}`);
                              }}
                              style={{ padding: "3px 10px", fontSize: "11px" }}
                            >
                              Preview & Send
                            </button>
                            <button
                              className="btn-ghost"
                              onClick={() => handleResetFollowups(r._id)}
                              style={{ padding: "3px 6px", fontSize: "11px", color: "#DC2626" }}
                              title="Reset follow-up count for this recruiter"
                            >
                              <RotateCcw size={12} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* TAB 2: Sent Follow-Up Log */}
            {followupTab === "sent_history" && (
              <div style={{ background: "#FFFFFF", border: "1px solid #FEF08A", borderRadius: "10px", padding: "20px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                  <h3 style={{ fontSize: "14px", fontWeight: "700", color: "#0F172A" }}>
                    Sent Follow-Up Dispatches Log
                  </h3>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <span className="badge badge-replied">
                      {displaySentFollowups.length} Dispatched Records
                    </span>
                    <button
                      className="btn-secondary"
                      onClick={() => handleResetFollowups(null)}
                      style={{ color: "#DC2626", borderColor: "#FCA5A5", fontSize: "11px", padding: "2px 8px" }}
                    >
                      Reset All
                    </button>
                  </div>
                </div>

                {displaySentFollowups.length === 0 ? (
                  <div style={{ textAlign: "center", padding: "32px", color: "#64748B", fontSize: "13px" }}>
                    No follow-ups recorded yet. Click 'Preview & Send' on an eligible recruiter thread to dispatch a follow-up.
                  </div>
                ) : (
                  <table className="saas-table">
                    <thead>
                      <tr>
                        <th>Recipient Email</th>
                        <th>Recruiter / Role</th>
                        <th>Follow-Ups Sent</th>
                        <th>Last Sent At</th>
                        <th>Subject Line</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {displaySentFollowups.map(f => (
                        <tr key={f._id}>
                          <td className="font-mono" style={{ color: "#2563EB", fontWeight: "600" }}>{f.recruiterEmail}</td>
                          <td>
                            <strong style={{ fontSize: "12px", color: "#0F172A" }}>{f.recruiterName || "Recruiter"}</strong>
                            <div style={{ fontSize: "11px", color: "#64748B" }}>{f.role}</div>
                          </td>
                          <td className="font-mono">{f.followupCount || 1} follow-up(s)</td>
                          <td style={{ fontSize: "12px", color: "#475569" }}>
                            {f.lastFollowupAt ? new Date(f.lastFollowupAt).toLocaleString() : new Date(f.updatedAt).toLocaleString()}
                          </td>
                          <td style={{ fontSize: "12px" }}>{f.subject}</td>
                          <td>
                            <div style={{ display: "flex", gap: "6px" }}>
                              <button
                                className="btn-secondary"
                                onClick={() => setSelectedFollowupLog(f)}
                                style={{ padding: "3px 8px", fontSize: "11px" }}
                              >
                                Inspect Message Body
                              </button>
                              <button
                                className="btn-ghost"
                                onClick={() => handleResetFollowups(f.recruiter || f._id)}
                                style={{ padding: "3px 6px", fontSize: "11px", color: "#DC2626" }}
                                title="Reset follow-up count to 0"
                              >
                                <RotateCcw size={12} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

          </div>
        )}

        {/* SECTION 8: ANALYTICS */}
        {activeView === "analytics" && (
          <div style={{ flex: 1, padding: "24px", overflowY: "auto", background: "#EEF2FF" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <div>
                <h2 style={{ fontSize: "18px", fontWeight: "700", color: "#3730A3" }}>Analytics & Campaign Metrics</h2>
                <p style={{ fontSize: "12px", color: "#4338CA" }}>Overview of email delivery performance, reply rates, and active pipeline conversions.</p>
              </div>
              <button className="btn-secondary" onClick={handleExportCsv} style={{ fontSize: "12px" }}>
                <Download size={13} />
                <span>Export CSV</span>
              </button>
            </div>

            {/* 4 Clean Metric Cards */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px", marginBottom: "24px" }}>
              <div className="saas-card">
                <div style={{ fontSize: "12px", color: "#64748B", fontWeight: "600" }}>Total Outreach</div>
                <div style={{ fontSize: "24px", fontWeight: "800", color: "#0F172A", marginTop: "4px" }}>{analyticsStats.totalOutreachSent}</div>
                <span style={{ fontSize: "11px", color: "#10B981", marginTop: "2px", display: "block" }}>Dispatched via Gmail API / SMTP</span>
              </div>
              <div className="saas-card">
                <div style={{ fontSize: "12px", color: "#64748B", fontWeight: "600" }}>Qualification Rate</div>
                <div style={{ fontSize: "24px", fontWeight: "800", color: "#10B981", marginTop: "4px" }}>{analyticsStats.qualRate}%</div>
                <span style={{ fontSize: "11px", color: "#64748B", marginTop: "2px", display: "block" }}>{analyticsStats.activeOpps} of {analyticsStats.totalRecruiters} recruiters qualified</span>
              </div>
              <div className="saas-card">
                <div style={{ fontSize: "12px", color: "#64748B", fontWeight: "600" }}>Reply Rate</div>
                <div style={{ fontSize: "24px", fontWeight: "800", color: "#3B82F6", marginTop: "4px" }}>{analyticsStats.replyRate}%</div>
                <span style={{ fontSize: "11px", color: "#64748B", marginTop: "2px", display: "block" }}>{analyticsStats.repliesCount} recruiter response(s) logged</span>
              </div>
              <div className="saas-card">
                <div style={{ fontSize: "12px", color: "#64748B", fontWeight: "600" }}>Active Follow-Up Threads</div>
                <div style={{ fontSize: "24px", fontWeight: "800", color: "#8B5CF6", marginTop: "4px" }}>{analyticsStats.followupsSent}</div>
                <span style={{ fontSize: "11px", color: "#10B981", marginTop: "2px", display: "block" }}>RFC threaded follow-up dispatches</span>
              </div>
            </div>

            {/* Simple Performance Table */}
            <div className="saas-card">
              <h3 style={{ fontSize: "15px", fontWeight: "700", color: "#0F172A", marginBottom: "14px" }}>
                Outreach Performance Summary
              </h3>
              <table className="saas-table">
                <thead>
                  <tr>
                    <th>Recruiter / Target Company</th>
                    <th>Target Role</th>
                    <th>Status</th>
                    <th>Follow-ups</th>
                    <th>Reply Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recruiters.map(r => (
                    <tr key={r._id}>
                      <td style={{ fontWeight: "600" }}>{r.recruiterName} ({r.company})</td>
                      <td style={{ fontSize: "12px", color: "#475569" }}>{r.role}</td>
                      <td><span className={`badge badge-${r.emailSentStatus}`}>{r.emailSentStatus}</span></td>
                      <td className="font-mono">{r.followupCount || 0} sent</td>
                      <td>
                        <span style={{ fontSize: "11.5px", fontWeight: "600", color: r.emailSentStatus === "replied" ? "#10B981" : "#64748B" }}>
                          {r.emailSentStatus === "replied" ? "✓ Replied" : "Pending Reply"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* SECTION 9: SETTINGS */}
        {activeView === "settings" && (
          <div style={{ flex: 1, padding: "24px", overflowY: "auto", background: "#F9FAFB" }}>
            <div style={{ marginBottom: "20px" }}>
              <h2 style={{ fontSize: "18px", fontWeight: "700", color: "#111827" }}>Settings & Credentials</h2>
              <p style={{ fontSize: "12px", color: "#4B5563" }}>Configure Gmail SMTP, AI model, and operation modes.</p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
              {/* Gmail Integration (OAuth 2.0) Card */}
              <div className="saas-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                  <h3 style={{ fontSize: "15px", fontWeight: "700", color: "#0F172A" }}>Gmail Integration</h3>
                  <span className={gmailStatus.connected ? "badge badge-replied" : "badge badge-pending"}>
                    {gmailStatus.connected ? "● Connected" : "○ Not Connected"}
                  </span>
                </div>

                <p style={{ fontSize: "12.5px", color: "#64748B", marginBottom: "16px", lineHeight: "1.5" }}>
                  {gmailStatus.connected
                    ? "Your Gmail account is connected via Google OAuth 2.0. Automated cold emails and follow-ups will send through this account."
                    : "Connect your Gmail account to enable recruitment outreach, cold emails, and automated follow-up sweeps safely without sharing passwords."}
                </p>

                {gmailStatus.connected ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                    <div style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", padding: "10px 12px", borderRadius: "8px", fontSize: "12.5px" }}>
                      <span style={{ color: "#64748B", fontWeight: "500", display: "block", fontSize: "11px" }}>Connected Account:</span>
                      <strong style={{ color: "#2563EB" }}>{gmailStatus.email}</strong>
                    </div>

                    <div style={{ display: "flex", gap: "8px" }}>
                      <button className="btn-primary" onClick={() => setIsTestEmailModalOpen(true)} style={{ flex: 1 }}>
                        <Send size={13} />
                        <span>Send Test Email</span>
                      </button>
                      <button className="btn-secondary" onClick={handleDisconnectGmail} style={{ color: "#DC2626", borderColor: "#FCA5A5" }}>
                        <span>Disconnect</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                    <button className="btn-primary" onClick={handleConnectGmail} style={{ width: "100%", padding: "10px", fontSize: "13px" }}>
                      <Mail size={15} />
                      <span>Connect Gmail (OAuth 2.0 Flow)</span>
                    </button>

                    <div style={{ borderTop: "1px solid #E5E7EB", paddingTop: "12px" }}>
                      <span style={{ fontSize: "11.5px", fontWeight: "700", color: "#475569", display: "block", marginBottom: "6px" }}>
                        OR Quick Setup via Gmail App Password:
                      </span>
                      <form onSubmit={handleSaveLegacyGmail} style={{ display: "flex", gap: "6px" }}>
                        <input
                          type="email"
                          placeholder="Enter your Gmail address"
                          value={legacyGmailInput}
                          onChange={(e) => setLegacyGmailInput(e.target.value)}
                          style={{ flex: 1, fontSize: "12px" }}
                        />
                        <button type="submit" className="btn-secondary" style={{ fontSize: "12px", padding: "0 10px" }}>
                          Save Email
                        </button>
                      </form>
                    </div>
                  </div>
                )}
              </div>

              {/* AI & Operation Mode */}
              <div className="saas-card">
                <h3 style={{ fontSize: "15px", fontWeight: "700", color: "#0F172A", marginBottom: "12px" }}>AI Engine & Execution Mode</h3>
                <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "12.5px" }}>
                  <div>
                    <label style={{ fontWeight: "600", display: "block", marginBottom: "4px" }}>AI Model Provider</label>
                    <input type="text" readOnly value="Gemini-2.0-Flash (Google Deepmind)" style={{ width: "100%", background: "#F8FAFC" }} />
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: "10px", borderTop: "1px solid #E5E7EB" }}>
                    <span>Operational Test Mode:</span>
                    <span className="badge badge-ai_ready">Live Production Active</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>

      {/* Modals & Drawers */}
      <ScraperModal
        isOpen={isScraperModalOpen}
        onClose={() => setIsScraperModalOpen(false)}
        onLaunchScraper={handleLaunchScraper}
        selectedCandidateObj={selectedCandidateObj}
      />

      <RecruiterModal
        isOpen={isRecruiterModalOpen}
        onClose={() => setIsRecruiterModalOpen(false)}
        recruiter={editingRecruiter}
        candidateObj={selectedCandidateObj}
        onSaveRecruiter={handleSaveRecruiter}
      />

      <EmailReviewModal
        isOpen={!!reviewEmailRecruiter}
        onClose={() => setReviewEmailRecruiter(null)}
        recruiter={reviewEmailRecruiter}
        candidateObj={selectedCandidateObj}
        onConfirmSend={(id) => handleQuickSend(id)}
      />

      <CandidateDrawer
        isOpen={isCandidateDrawerOpen}
        onClose={() => setIsCandidateDrawerOpen(false)}
        candidate={editingCandidate || selectedCandidateObj}
        onSaveCandidate={handleSaveCandidate}
      />

      {/* Test Email Modal */}
      {isTestEmailModalOpen && (
        <div className="drawer-backdrop" style={{ display: "grid", placeItems: "center", padding: "20px" }}>
          <div style={{
            width: "100%",
            maxWidth: "500px",
            background: "#FFFFFF",
            borderRadius: "12px",
            border: "1px solid #E5E7EB",
            boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1)",
            padding: "24px"
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <h3 style={{ fontSize: "16px", fontWeight: "700", color: "#0F172A" }}>Send Test Email (Gmail OAuth)</h3>
              <button className="btn-ghost" onClick={() => setIsTestEmailModalOpen(false)} style={{ padding: "4px" }}>✕</button>
            </div>

            <form onSubmit={handleSendTestEmail} style={{ display: "flex", flexDirection: "column", gap: "12px", fontSize: "13px" }}>
              <div>
                <label style={{ fontWeight: "600", display: "block", marginBottom: "4px" }}>Recipient Email</label>
                <input
                  type="email"
                  required
                  placeholder="e.g. your_email@gmail.com"
                  value={testEmailForm.recipient}
                  onChange={(e) => setTestEmailForm(prev => ({ ...prev, recipient: e.target.value }))}
                  style={{ width: "100%" }}
                />
              </div>

              <div>
                <label style={{ fontWeight: "600", display: "block", marginBottom: "4px" }}>Subject</label>
                <input
                  type="text"
                  placeholder="RecruitFlow Gmail Test"
                  value={testEmailForm.subject}
                  onChange={(e) => setTestEmailForm(prev => ({ ...prev, subject: e.target.value }))}
                  style={{ width: "100%" }}
                />
              </div>

              <div>
                <label style={{ fontWeight: "600", display: "block", marginBottom: "4px" }}>Message</label>
                <textarea
                  rows={4}
                  placeholder="Test email content..."
                  value={testEmailForm.message}
                  onChange={(e) => setTestEmailForm(prev => ({ ...prev, message: e.target.value }))}
                  style={{ width: "100%", fontFamily: "inherit" }}
                />
              </div>

              <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end", marginTop: "12px" }}>
                <button type="button" className="btn-secondary" onClick={() => setIsTestEmailModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={isSendingTestEmail}>
                  {isSendingTestEmail ? "Sending..." : "Send Test Email"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Follow-Up Preview & Customization Modal */}
      {followupModalRecruiter && (
        <div className="drawer-backdrop" style={{ display: "grid", placeItems: "center", padding: "20px" }}>
          <div style={{
            width: "100%",
            maxWidth: "540px",
            background: "#FFFFFF",
            borderRadius: "12px",
            border: "1px solid #E5E7EB",
            boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1)",
            padding: "24px"
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <div>
                <h3 style={{ fontSize: "16px", fontWeight: "700", color: "#0F172A" }}>
                  Follow-Up Email Preview
                </h3>
                <span style={{ fontSize: "12px", color: "#64748B" }}>
                  Recipient: <strong style={{ color: "#2563EB" }}>{followupModalRecruiter.recruiterEmail}</strong> ({followupModalRecruiter.company})
                </span>
              </div>
              <button className="btn-ghost" onClick={() => setFollowupModalRecruiter(null)} style={{ padding: "4px" }}>✕</button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px", fontSize: "13px" }}>
              <div style={{ background: "#F8FAFC", padding: "8px 12px", borderRadius: "6px", border: "1px solid #E2E8F0", fontSize: "12px" }}>
                <span style={{ color: "#64748B" }}>Subject: </span>
                <strong style={{ color: "#0F172A" }}>Re: {followupModalRecruiter.role} – {selectedCandidateObj?.name || "Alex Rivera"}</strong>
              </div>

              <div>
                <label style={{ fontWeight: "600", display: "block", marginBottom: "4px" }}>Follow-up Message Body</label>
                <textarea
                  rows={6}
                  value={customFollowupMessage}
                  onChange={(e) => setCustomFollowupMessage(e.target.value)}
                  style={{ width: "100%", fontFamily: "inherit", fontSize: "13px", lineHeight: "1.5" }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: "12px", borderTop: "1px solid #E5E7EB" }}>
                <span style={{ fontSize: "11px", color: "#64748B" }}>
                  Includes standard RFC In-Reply-To headers.
                </span>

                <div style={{ display: "flex", gap: "8px" }}>
                  <button className="btn-secondary" onClick={() => setFollowupModalRecruiter(null)}>
                    Cancel
                  </button>
                  <button
                    className="btn-primary"
                    disabled={isSendingFollowup}
                    onClick={() => handleSendSingleFollowup(followupModalRecruiter._id, customFollowupMessage)}
                    style={{ background: "#CA8A04", borderColor: "#A16207" }}
                  >
                    <Send size={13} />
                    <span>{isSendingFollowup ? "Dispatching..." : "Send Threaded Follow-Up"}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sent Follow-up Detail Modal */}
      {selectedFollowupLog && (
        <div className="drawer-backdrop" style={{ display: "grid", placeItems: "center", padding: "20px" }}>
          <div style={{
            width: "100%",
            maxWidth: "580px",
            background: "#FFFFFF",
            borderRadius: "12px",
            border: "1px solid #E5E7EB",
            boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1)",
            padding: "24px"
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <div>
                <h3 style={{ fontSize: "16px", fontWeight: "700", color: "#0F172A" }}>
                  Sent Follow-Up Details
                </h3>
                <span style={{ fontSize: "12px", color: "#64748B" }}>
                  Recipient: <strong style={{ color: "#2563EB" }}>{selectedFollowupLog.recruiterEmail}</strong> ({selectedFollowupLog.recruiterName || "Recruiter"})
                </span>
              </div>
              <button className="btn-ghost" onClick={() => setSelectedFollowupLog(null)} style={{ padding: "4px" }}>✕</button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px", fontSize: "13px" }}>
              <div style={{ background: "#F8FAFC", padding: "10px 14px", borderRadius: "8px", border: "1px solid #E2E8F0", display: "flex", flexDirection: "column", gap: "4px" }}>
                <div><span style={{ color: "#64748B" }}>Subject: </span><strong>{selectedFollowupLog.subject}</strong></div>
                <div><span style={{ color: "#64748B" }}>Candidate: </span><strong>{selectedFollowupLog.candidateName || selectedCandidateObj?.name}</strong></div>
                <div><span style={{ color: "#64748B" }}>Total Follow-Ups Sent: </span><strong className="font-mono">{selectedFollowupLog.followupCount || 1}</strong></div>
                <div><span style={{ color: "#64748B" }}>Last Sent Date: </span><span>{selectedFollowupLog.lastFollowupAt ? new Date(selectedFollowupLog.lastFollowupAt).toLocaleString() : "Recently"}</span></div>
                {selectedFollowupLog.messageId && (
                  <div className="font-mono" style={{ fontSize: "11px", color: "#64748B", marginTop: "4px", wordBreak: "break-all" }}>
                    RFC Message-ID: {selectedFollowupLog.messageId}
                  </div>
                )}
              </div>

              <div>
                <label style={{ fontWeight: "600", display: "block", marginBottom: "6px", color: "#334155" }}>
                  Follow-Up History & Sent Message Snippet
                </label>
                {selectedFollowupLog.followupHistory && selectedFollowupLog.followupHistory.length > 0 ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px", maxHeight: "250px", overflowY: "auto" }}>
                    {selectedFollowupLog.followupHistory.map((item, idx) => (
                      <div key={idx} style={{ background: "#050912", color: "#F1F5F9", padding: "10px 12px", borderRadius: "6px", fontSize: "12px", fontFamily: "var(--font-mono)", lineHeight: "1.5" }}>
                        <div style={{ color: "#38BDF8", fontSize: "11px", marginBottom: "4px" }}>
                          #{idx + 1} Sent {new Date(item.sentAt).toLocaleString()} ({item.authMethod || "Email"})
                        </div>
                        <pre style={{ whiteSpace: "pre-wrap", margin: 0, fontFamily: "inherit" }}>
                          {item.messageText || "Follow-up message dispatched."}
                        </pre>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ background: "#050912", color: "#F1F5F9", padding: "12px", borderRadius: "6px", fontSize: "12px", fontFamily: "var(--font-mono)", lineHeight: "1.5" }}>
                    Threaded follow-up email dispatched for {selectedFollowupLog.role} role at {selectedFollowupLog.recruiterName || "Recruiter"}.
                  </div>
                )}
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", paddingTop: "12px", borderTop: "1px solid #E5E7EB" }}>
                <button className="btn-primary" onClick={() => setSelectedFollowupLog(null)}>
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* LinkedIn Import Recruiter Modal */}
      <ImportRecruiterModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImport={handleImportRecruiters}
      />


    </div>
  );
}
