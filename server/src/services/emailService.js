import nodemailer from "nodemailer";
import path from "path";
import fs from "fs";
import mongoose from "mongoose";
import { sendGmailOAuth, getGmailStatus } from "./gmailService.js";
import { buildResumeDocx } from "./aiService.js";

export const JD_KEYWORDS = [
  "Java", "Java 17", "Java 11", "Java 8", "Spring Boot", "Spring Cloud", "Spring MVC",
  "Hibernate", "Microservices", "REST API", "GraphQL", "gRPC", "SOAP",
  "Python", "Django", "FastAPI", "Flask", "Pandas", "NumPy",
  "React", "React.js", "Angular", "Vue.js", "Node.js", "Express.js", "TypeScript", "JavaScript",
  "AWS", "Amazon Web Services", "Azure", "GCP", "Google Cloud", "Docker", "Kubernetes", "K8s",
  "Terraform", "Ansible", "Jenkins", "CI/CD", "GitHub Actions",
  "PostgreSQL", "MySQL", "MongoDB", "Redis", "Kafka", "Elasticsearch", "RabbitMQ",
  "SQL", "NoSQL", "DynamoDB", "Snowflake", "Databricks", "Spark", "PySpark", "Hadoop",
  "C#", ".NET", ".NET Core", "Go", "Golang", "Rust", "C++",
  "System Design", "Distributed Systems", "MLOps", "PyTorch", "TensorFlow", "Scikit-learn",
  "Cybersecurity", "OAuth2", "SAML", "JUnit", "Selenium", "Cypress", "Playwright",
  "Tailwind", "Next.js", "Redux", "Linux", "Git"
];

export function extractKeywords(jd = "") {
  const low = jd.toLowerCase();
  const matches = JD_KEYWORDS.filter(k => low.includes(k.toLowerCase())).slice(0, 3);
  return matches.length > 0 ? matches : ["Java", "Spring Boot", "Microservices"];
}

export function formatHook(keywords = []) {
  if (!keywords || keywords.length === 0) return "Java, Spring Boot, and Microservices";
  if (keywords.length === 1) return keywords[0];
  if (keywords.length === 2) return `${keywords[0]} and ${keywords[1]}`;
  return `${keywords[0]}, ${keywords[1]}, and ${keywords[2]}`;
}

function transporter() {
  const pass = (process.env.GMAIL_APP_PASSWORD || "").replace(/\s+/g, "");
  return nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    auth: {
      user: process.env.GMAIL_EMAIL,
      pass: pass || process.env.GMAIL_APP_PASSWORD
    }
  });
}

export async function sendOutreach({ recruiter, candidate, resumePath, testMode = false, userId = "dev_admin" }) {
  const candidateRole = candidate?.primaryRole || candidate?.role || recruiter?.role || "Senior Java Developer";
  const candidateName = candidate?.name || candidate?.candidateName || "Adhrav Rai";
  const candidateEmail = candidate?.email || candidate?.candidateEmail || "adhrav.rai.dev@gmail.com";
  const recruiterName = recruiter?.recruiterName || recruiter?.name || "Divit Razdan";
  const recruiterEmail = recruiter?.recruiterEmail || "divitrazdan1999@gmail.com";

  const keywords = extractKeywords(recruiter?.jobDescription || candidateRole);
  const hookText = formatHook(keywords);

  const attachmentPath = recruiter?.tailoredResumePath || candidate?.tailoredResumePath || candidate?.resumePath || (resumePath !== "uploads/Master_Resume.docx" ? resumePath : null);
  const validAttachment = (attachmentPath && fs.existsSync(attachmentPath)) ? attachmentPath : null;

  const subject = `${candidateRole} – ${candidateName}`;
  const body = `Hi ${recruiterName},

I'm reaching out regarding the ${candidateRole} opportunity. My hands-on experience with ${hookText} maps directly to what you are looking for.

${validAttachment ? "I've attached my resume for your review. Please let me know if the profile could be a fit." : "Please let me know if the profile could be a fit for your active hiring needs."}

Best regards,
${candidateName}
${candidateEmail}`;

  const html = `<div style="font-family: Arial, Helvetica, sans-serif; font-size: 14px; color: #1E293B; line-height: 1.6;">
  <p>Hi ${recruiterName},</p>
  <p>I'm reaching out regarding the <strong>${candidateRole}</strong> opportunity. My hands-on experience with <strong>${hookText}</strong> maps directly to what you are looking for.</p>
  <p>${validAttachment ? "I've attached my resume for your review. Please let me know if the profile could be a fit." : "Please let me know if the profile could be a fit for your active hiring needs."}</p>
  <br>
  <p style="margin-top: 16px;">Best regards,<br><strong>${candidateName}</strong><br><a href="mailto:${candidateEmail}" style="color: #2563EB; text-decoration: none;">${candidateEmail}</a></p>
</div>`;

  const timestamp = Date.now();
  const ext = validAttachment ? path.extname(validAttachment) : ".pdf";
  const attachments = validAttachment
    ? [{
        filename: `${candidateName.replaceAll(/\s+/g, "_")}_Resume_${timestamp}${ext}`,
        path: validAttachment
      }]
    : [];

  // Priority 1: Use Gmail OAuth 2.0 if OAuth 2.0 tokens exist for this user
  const oauthStatus = await getGmailStatus(userId).catch(() => ({ connected: false }));
  if (oauthStatus.connected && oauthStatus.method === "OAuth 2.0" && !testMode) {
    try {
      const res = await sendGmailOAuth({
        userId,
        to: recruiter.recruiterEmail,
        cc: [candidateEmail, process.env.TEAM_LEAD_EMAIL].filter(Boolean),
        bcc: process.env.ADMIN_EMAIL || undefined,
        subject,
        text: body,
        html,
        attachments
      });

      if (mongoose.connection.readyState === 1) {
        try {
          const Outreach = (await import("../models/Outreach.js")).default;
          const RecruiterModel = (await import("../models/Recruiter.js")).default;
          
          await Outreach.create({
            recruiter: recruiter._id,
            recruiterName: recruiter.recruiterName,
            recruiterEmail: recruiter.recruiterEmail,
            role: recruiter.role,
            postUrl: recruiter.postUrl,
            candidate: candidate._id,
            candidateName,
            status: "sent",
            subject,
            messageId: res.messageId,
            resumeAttached: attachmentPath || null,
            replied: false
          }).catch(() => null);

          if (recruiter._id) {
            await RecruiterModel.findByIdAndUpdate(recruiter._id, { emailSentStatus: "sent" }).catch(() => null);
          }
        } catch (e) {}
      }

      return { status: "sent", messageId: res.messageId, authMethod: "OAuth2" };
    } catch (err) {
      console.error("[Gmail OAuth Send Error]:", err.message);
      return { status: "error", error: err.message };
    }
  }

  const isPlaceholderEmail = !process.env.GMAIL_EMAIL || process.env.GMAIL_EMAIL.includes("your_email") || process.env.GMAIL_EMAIL.includes("example.com");
  const isPlaceholderPass = !process.env.GMAIL_APP_PASSWORD || process.env.GMAIL_APP_PASSWORD.includes("abcd") || process.env.GMAIL_APP_PASSWORD.includes("xxxx");
  const hasCredentials = !isPlaceholderEmail && !isPlaceholderPass;

  if (testMode || !hasCredentials) {
    console.log(`[SMTP Outreach Simulation] To: ${recruiter.recruiterEmail} | Subject: ${subject}`);
    
    if (mongoose.connection.readyState === 1) {
      try {
        const Outreach = (await import("../models/Outreach.js")).default;
        await Outreach.create({
          recruiter: recruiter._id,
          recruiterName: recruiter.recruiterName,
          recruiterEmail: recruiter.recruiterEmail,
          role: recruiter.role,
          postUrl: recruiter.postUrl,
          candidate: candidate._id,
          candidateName,
          status: "missing_credentials",
          subject,
          messageId: `SIM-${Date.now()}`,
          replied: false
        }).catch(() => null);
      } catch (e) {}
    }

    return { 
      status: "missing_credentials", 
      messageId: `SIM-${Date.now()}`,
      note: "Missing valid GMAIL_EMAIL / GMAIL_APP_PASSWORD in server/.env file." 
    };
  }

  const mail = {
    from: process.env.GMAIL_EMAIL,
    to: recruiter.recruiterEmail,
    cc: [candidateEmail, process.env.TEAM_LEAD_EMAIL].filter(Boolean),
    bcc: process.env.ADMIN_EMAIL || undefined,
    subject,
    text: body,
    html,
    attachments
  };

  try {
    const info = await transporter().sendMail(mail);

    if (mongoose.connection.readyState === 1) {
      try {
        const Outreach = (await import("../models/Outreach.js")).default;
        const RecruiterModel = (await import("../models/Recruiter.js")).default;
        
        await Outreach.create({
          recruiter: recruiter._id,
          recruiterName: recruiter.recruiterName,
          recruiterEmail: recruiter.recruiterEmail,
          role: recruiter.role,
          postUrl: recruiter.postUrl,
          candidate: candidate._id,
          candidateName,
          status: "sent",
          subject,
          messageId: info.messageId,
          resumeAttached: attachmentPath || null,
          replied: false
        }).catch(() => null);

        if (recruiter._id) {
          await RecruiterModel.findByIdAndUpdate(recruiter._id, { emailSentStatus: "sent" }).catch(() => null);
        }
      } catch (e) {}
    }

    return { status: "sent", messageId: info.messageId };
  } catch (err) {
    console.error("[Gmail SMTP Error]:", err.message);
    return { status: "error", error: err.message, note: "Gmail SMTP send failed. Check GMAIL_EMAIL and 16-character GMAIL_APP_PASSWORD." };
  }
}

export async function sendFollowups({ days = 7, targetRecruiters = [], candidate = null, testMode = false, userId = "dev_admin" } = {}) {
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  let count = 0;
  const isDbConnected = mongoose.connection.readyState === 1;

  try {
    let rows = [];

    if (isDbConnected) {
      const Outreach = (await import("../models/Outreach.js")).default;
      rows = await Outreach.find({
        status: { $in: ["sent", "followup_sent"] },
        replied: false,
        $or: [
          { lastFollowupAt: { $lte: cutoff } },
          { lastFollowupAt: null, timestamp: { $lte: cutoff } }
        ]
      });
    }

    // In standalone mode or if DB yields no rows, convert passed target recruiters
    if (rows.length === 0 && Array.isArray(targetRecruiters) && targetRecruiters.length > 0) {
      rows = targetRecruiters.map(r => ({
        recruiter: r._id,
        recruiterName: r.recruiterName || "Recruiter",
        recruiterEmail: r.recruiterEmail,
        role: r.role || "Senior Java Developer",
        candidateName: candidate?.name || "Adhrav Rai",
        candidateEmail: candidate?.email || process.env.GMAIL_EMAIL || "adhrav.rai.dev@gmail.com",
        subject: r.subject || `Re: ${r.role || "Opportunity"} – ${candidate?.name || "Adhrav Rai"}`,
        messageId: r.messageId || `<followup_${Date.now()}@recruitflow.com>`,
        save: async () => null
      }));
    }

    const oauthStatus = await getGmailStatus(userId).catch(() => ({ connected: false }));

    for (const row of rows) {
      if (!row.recruiterEmail) continue;
      const subject = row.subject ? (row.subject.startsWith("Re:") ? row.subject : `Re: ${row.subject}`) : `Re: Follow-Up`;
      const keywords = extractKeywords(row.role || "Java Spring Boot Microservices");
      const hookText = formatHook(keywords);
      const candName = row.candidateName || candidate?.name || "Adhrav Rai";
      const candEmail = row.candidateEmail || candidate?.email || process.env.GMAIL_EMAIL || "adhrav.rai.dev@gmail.com";

      const text = `Hi ${row.recruiterName || "Recruiter"},

Just following up on my earlier message regarding the ${row.role || "opportunity"} position. My hands-on experience with ${hookText} maps directly to what you are looking for. Please let me know if the profile could be a fit for your active hiring needs.

Best regards,
${candName}
${candEmail}`;

      const html = `<div style="font-family: Arial, Helvetica, sans-serif; font-size: 14px; color: #1E293B; line-height: 1.6;">
  <p>Hi ${row.recruiterName || "Recruiter"},</p>
  <p>Just following up on my earlier message regarding the <strong>${row.role || "opportunity"}</strong> position. My hands-on experience with <strong>${hookText}</strong> maps directly to what you are looking for. Please let me know if the profile could be a fit for your active hiring needs.</p>
  <br>
  <p style="margin-top: 16px;">Best regards,<br><strong>${candName}</strong><br><a href="mailto:${candEmail}" style="color: #2563EB; text-decoration: none;">${candEmail}</a></p>
</div>`;

      let dispatchedMessageId = `SIM-FOLLOWUP-${Date.now()}`;
      let authMethod = "SMTP";

      if (oauthStatus.connected && oauthStatus.method === "OAuth 2.0" && !testMode) {
        try {
          const res = await sendGmailOAuth({
            userId,
            to: row.recruiterEmail,
            cc: [process.env.TEAM_LEAD_EMAIL].filter(Boolean),
            bcc: process.env.ADMIN_EMAIL || undefined,
            subject,
            text,
            html,
            inReplyTo: row.messageId,
            references: row.messageId
          });
          dispatchedMessageId = res.messageId;
          authMethod = "OAuth2";
        } catch (e) {
          console.error(`[Gmail OAuth Followup Error for ${row.recruiterEmail}]:`, e.message);
          continue;
        }
      } else if (!testMode && process.env.GMAIL_EMAIL && process.env.GMAIL_APP_PASSWORD) {
        try {
          const mail = {
            from: process.env.GMAIL_EMAIL,
            to: row.recruiterEmail,
            cc: [process.env.TEAM_LEAD_EMAIL].filter(Boolean),
            bcc: process.env.ADMIN_EMAIL || undefined,
            subject,
            text,
            html,
            headers: {
              "In-Reply-To": row.messageId,
              "References": row.messageId
            }
          };
          const info = await transporter().sendMail(mail);
          dispatchedMessageId = info.messageId;
        } catch (err) {
          console.error(`[Gmail SMTP Followup Error for ${row.recruiterEmail}]:`, err.message);
          continue;
        }
      }

      if (isDbConnected && typeof row.save === "function") {
        row.followupCount = (row.followupCount || 0) + 1;
        row.lastFollowupAt = new Date();
        if (!row.followupHistory) row.followupHistory = [];
        row.followupHistory.push({
          sentAt: new Date(),
          subject,
          messageText: text,
          messageId: dispatchedMessageId,
          authMethod
        });
        await row.save().catch(() => null);

        if (row.recruiter) {
          const RecruiterModel = (await import("../models/Recruiter.js")).default;
          await RecruiterModel.findByIdAndUpdate(row.recruiter, { emailSentStatus: "followup_sent" }).catch(() => null);
        }
      }

      count++;
    }
  } catch (e) {
    console.error("[sendFollowups Error]:", e.message);
  }

  return count;
}

export async function sendSingleFollowup({ recruiterId, recruiterEmail, recruiterName, candidate, candidateName: inputCandName, candidateEmail: inputCandEmail, role, customMessage, testMode = false, userId = "dev_admin" }) {
  const isDbConnected = mongoose.connection.readyState === 1;
  let recruiter = null;
  let outreachRow = null;

  if (isDbConnected) {
    try {
      const Outreach = (await import("../models/Outreach.js")).default;
      const RecruiterModel = (await import("../models/Recruiter.js")).default;
      if (recruiterId) recruiter = await RecruiterModel.findById(recruiterId).catch(() => null);
      const emailToMatch = recruiterEmail || recruiter?.recruiterEmail;
      if (emailToMatch) {
        outreachRow = await Outreach.findOne({ recruiterEmail: emailToMatch.toLowerCase() }).sort({ timestamp: -1 }).catch(() => null);
      }
    } catch (e) {}
  }

  const finalRecruiterEmail = (recruiterEmail || recruiter?.recruiterEmail || outreachRow?.recruiterEmail || "divitrazdan1999@gmail.com").toLowerCase();
  const finalRecruiterName = recruiterName || recruiter?.recruiterName || outreachRow?.recruiterName || "Divit Razdan";
  const finalRole = role || recruiter?.role || outreachRow?.role || "Senior Java Developer";
  const candidateName = inputCandName || candidate?.name || outreachRow?.candidateName || "Adhrav Rai";
  const candidateEmail = inputCandEmail || candidate?.email || process.env.GMAIL_EMAIL || "adhrav.rai.dev@gmail.com";
  const messageId = outreachRow?.messageId || `<followup_${Date.now()}@recruitflow.com>`;

  const keywords = extractKeywords(recruiter?.jobDescription || finalRole);
  const hookText = formatHook(keywords);

  const subject = outreachRow?.subject 
    ? (outreachRow.subject.startsWith("Re:") ? outreachRow.subject : `Re: ${outreachRow.subject}`) 
    : `Re: ${finalRole} – ${candidateName}`;

  const text = customMessage || `Hi ${finalRecruiterName},

Just following up on my earlier message regarding the ${finalRole} position. My hands-on experience with ${hookText} maps directly to what you are looking for. Please let me know if the profile could be a fit for your active hiring needs.

Best regards,
${candidateName}
${candidateEmail}`;

  const html = `<div style="font-family: Arial, Helvetica, sans-serif; font-size: 14px; color: #1E293B; line-height: 1.6;">
  <p>Hi ${finalRecruiterName},</p>
  <p>Just following up on my earlier message regarding the <strong>${finalRole}</strong> position. My hands-on experience with <strong>${hookText}</strong> maps directly to what you are looking for. Please let me know if the profile could be a fit for your active hiring needs.</p>
  <br>
  <p style="margin-top: 16px;">Best regards,<br><strong>${candidateName}</strong><br><a href="mailto:${candidateEmail}" style="color: #2563EB; text-decoration: none;">${candidateEmail}</a></p>
</div>`;

  const attachmentPath = recruiter?.tailoredResumePath || candidate?.tailoredResumePath || candidate?.resumePath || outreachRow?.resumeAttached;
  const validAttachment = (attachmentPath && fs.existsSync(attachmentPath)) ? attachmentPath : null;

  const timestamp = Date.now();
  const ext = validAttachment ? path.extname(validAttachment) : ".pdf";
  const attachments = validAttachment
    ? [{
        filename: `${candidateName.replaceAll(/\s+/g, "_")}_Resume_${timestamp}${ext}`,
        path: validAttachment
      }]
    : [];

  const oauthStatus = await getGmailStatus(userId).catch(() => ({ connected: false }));
  let dispatchedMessageId = `SIM-FOLLOWUP-${Date.now()}`;
  let authMethod = "Simulated";
  let statusOutcome = "sent";

  if (oauthStatus.connected && oauthStatus.method === "OAuth 2.0" && !testMode) {
    try {
      const res = await sendGmailOAuth({
        userId,
        to: finalRecruiterEmail,
        subject,
        text,
        html,
        inReplyTo: messageId,
        references: messageId,
        attachments
      });
      dispatchedMessageId = res.messageId;
      authMethod = "OAuth2";
    } catch (err) {
      console.error(`[Gmail OAuth Follow-up Error for ${finalRecruiterEmail}]:`, err.message);
      return { status: "error", error: err.message };
    }
  } else {
    const isPlaceholderEmail = !process.env.GMAIL_EMAIL || process.env.GMAIL_EMAIL.includes("your_email") || process.env.GMAIL_EMAIL.includes("example.com");
    const isPlaceholderPass = !process.env.GMAIL_APP_PASSWORD || process.env.GMAIL_APP_PASSWORD.includes("abcd") || process.env.GMAIL_APP_PASSWORD.includes("xxxx");
    const hasCredentials = !isPlaceholderEmail && !isPlaceholderPass;

    if (!testMode && hasCredentials) {
      try {
        const mail = {
          from: process.env.GMAIL_EMAIL,
          to: finalRecruiterEmail,
          subject,
          text,
          html,
          headers: {
            "In-Reply-To": messageId,
            "References": messageId
          },
          attachments
        };
        const info = await transporter().sendMail(mail);
        dispatchedMessageId = info.messageId;
        authMethod = "SMTP";
      } catch (err) {
        console.error(`[Gmail SMTP Follow-up Error for ${finalRecruiterEmail}]:`, err.message);
        return { status: "error", error: err.message };
      }
    } else {
      statusOutcome = "missing_credentials";
    }
  }

  if (isDbConnected) {
    const Outreach = (await import("../models/Outreach.js")).default;
    const RecruiterModel = (await import("../models/Recruiter.js")).default;

    if (recruiter) {
      recruiter.emailSentStatus = "followup_sent";
      await recruiter.save().catch(() => null);
    }

    if (!outreachRow) {
      outreachRow = await Outreach.create({
        recruiter: recruiter?._id,
        recruiterName: finalRecruiterName,
        recruiterEmail: finalRecruiterEmail,
        role: finalRole,
        candidate: recruiter?.candidate,
        candidateName,
        status: "sent",
        subject,
        messageId: dispatchedMessageId,
        followupCount: 1,
        lastFollowupAt: new Date(),
        followupHistory: [{
          sentAt: new Date(),
          subject,
          messageText: text,
          messageId: dispatchedMessageId,
          authMethod
        }],
        replied: false
      }).catch(() => null);
    } else {
      outreachRow.followupCount = (outreachRow.followupCount || 0) + 1;
      outreachRow.lastFollowupAt = new Date();
      if (!outreachRow.followupHistory) outreachRow.followupHistory = [];
      outreachRow.followupHistory.push({
        sentAt: new Date(),
        subject,
        messageText: text,
        messageId: dispatchedMessageId,
        authMethod
      });
      await outreachRow.save().catch(() => null);
    }
  }

  return { status: statusOutcome, messageId: dispatchedMessageId, authMethod };
}
