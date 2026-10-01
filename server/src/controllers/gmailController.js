import {
  getAuthUrl,
  handleCallback,
  getGmailStatus,
  sendGmailOAuth,
  disconnectGmail
} from "../services/gmailService.js";

export async function getConnectUrl(req, res) {
  try {
    const userId = req.user?.id || "dev_admin";
    const url = getAuthUrl(userId);
    res.json({ url });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}

export async function oauthCallback(req, res) {
  try {
    const { code, state, error } = req.query;

    if (error) {
      console.warn("[Gmail OAuth Callback Warning]:", error);
      const clientOrigin = process.env.CLIENT_ORIGIN || "http://localhost:5173";
      return res.redirect(`${clientOrigin}/?gmail=error&reason=${encodeURIComponent(error)}`);
    }

    if (!code) {
      return res.status(400).json({ error: "Missing authorization code from Google." });
    }

    const userId = state || req.user?.id || "dev_admin";
    await handleCallback(code, userId);

    const clientOrigin = process.env.CLIENT_ORIGIN || "http://localhost:5173";
    res.redirect(`${clientOrigin}/?gmail=connected`);
  } catch (e) {
    console.error("[Gmail OAuth Callback Error]:", e.message);
    const clientOrigin = process.env.CLIENT_ORIGIN || "http://localhost:5173";
    res.redirect(`${clientOrigin}/?gmail=error&reason=${encodeURIComponent(e.message)}`);
  }
}

export async function getStatus(req, res) {
  try {
    const userId = req.user?.id || "dev_admin";
    const status = await getGmailStatus(userId);
    res.json(status);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}

export async function sendTestEmail(req, res) {
  try {
    const userId = req.user?.id || "dev_admin";
    const { recipient, subject, message } = req.body;

    if (!recipient) {
      return res.status(400).json({ error: "Recipient email is required." });
    }

    const result = await sendGmailOAuth({
      userId,
      to: recipient,
      subject: subject || "RecruitFlow Gmail Integration Test",
      text: message || "Hello! This is a test email sent from RecruitFlow Enterprise via Gmail OAuth 2.0."
    });

    res.json({
      success: true,
      message: "Test email sent successfully.",
      ...result
    });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
}

export async function disconnect(req, res) {
  try {
    const userId = req.user?.id || "dev_admin";
    const result = await disconnectGmail(userId);
    res.json({ success: true, message: "Gmail disconnected successfully.", ...result });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}

export async function updateLegacyConfig(req, res) {
  try {
    const { email } = req.body;
    if (!email || !email.includes("@")) {
      return res.status(400).json({ error: "Please enter a valid Gmail email address." });
    }

    process.env.GMAIL_EMAIL = email.trim();

    try {
      const fs = await import("fs");
      const path = await import("path");
      const envPath = path.resolve(".env");
      if (fs.existsSync(envPath)) {
        let content = fs.readFileSync(envPath, "utf8");
        if (content.includes("GMAIL_EMAIL=")) {
          content = content.replace(/GMAIL_EMAIL=.*/, `GMAIL_EMAIL=${email.trim()}`);
        } else {
          content += `\nGMAIL_EMAIL=${email.trim()}`;
        }
        fs.writeFileSync(envPath, content, "utf8");
      }
    } catch (e) {}

    res.json({ success: true, email: process.env.GMAIL_EMAIL });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}
