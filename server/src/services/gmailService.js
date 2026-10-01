import { google } from "googleapis";
import mongoose from "mongoose";
import User from "../models/User.js";
import { encryptToken, decryptToken } from "../utils/crypto.js";

// In-memory OAuth token store for standalone/dev mode when MongoDB is offline
const inMemoryOAuthStore = new Map();

function getOAuth2Client() {
  const clientId = process.env.GMAIL_OAUTH_CLIENT_ID || process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GMAIL_OAUTH_CLIENT_SECRET || process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI || "http://localhost:5000/api/gmail/callback";

  if (!clientId || !clientSecret) {
    console.warn("[Gmail OAuth] GMAIL_OAUTH_CLIENT_ID / GOOGLE_CLIENT_ID or CLIENT_SECRET is missing in server/.env");
  }

  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

export function getAuthUrl(userId = "dev_admin") {
  const clientId = process.env.GMAIL_OAUTH_CLIENT_ID || process.env.GOOGLE_CLIENT_ID;
  if (!clientId || clientId.includes("your_google_client_id")) {
    throw new Error("GMAIL_OAUTH_CLIENT_ID is not configured in server/.env file. Set up Google Cloud OAuth credentials or use your Gmail address in Settings.");
  }

  const oauth2Client = getOAuth2Client();
  const scopes = [
    "https://www.googleapis.com/auth/gmail.send",
    "https://www.googleapis.com/auth/gmail.readonly",
    "https://www.googleapis.com/auth/userinfo.email"
  ];

  return oauth2Client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: scopes,
    state: userId
  });
}

export async function handleCallback(code, userId = "dev_admin") {
  const oauth2Client = getOAuth2Client();
  const { tokens } = await oauth2Client.getToken(code);
  oauth2Client.setCredentials(tokens);

  // Fetch connected email address from Google UserInfo API
  const oauth2 = google.oauth2({ version: "v2", auth: oauth2Client });
  const userInfo = await oauth2.userinfo.get();
  const connectedEmail = userInfo.data.email || "user@gmail.com";

  const encAccess = encryptToken(tokens.access_token);
  const encRefresh = tokens.refresh_token ? encryptToken(tokens.refresh_token) : "";
  const expiryDate = tokens.expiry_date ? new Date(tokens.expiry_date) : new Date(Date.now() + 3600 * 1000);

  const gmailData = {
    connected: true,
    email: connectedEmail,
    accessToken: encAccess,
    refreshToken: encRefresh,
    expiryDate,
    scope: tokens.scope || "",
    updatedAt: new Date()
  };

  const isDbConnected = mongoose.connection.readyState === 1;
  if (isDbConnected && userId && userId !== "dev_admin") {
    const user = await User.findById(userId);
    if (user) {
      // Retain existing refresh token if Google didn't issue a new one
      if (!encRefresh && user.gmail?.refreshToken) {
        gmailData.refreshToken = user.gmail.refreshToken;
      }
      user.gmail = gmailData;
      await user.save();
    }
  }

  // Always keep in-memory store updated for immediate standalone access
  const existingInMemory = inMemoryOAuthStore.get(userId) || {};
  if (!encRefresh && existingInMemory.refreshToken) {
    gmailData.refreshToken = existingInMemory.refreshToken;
  }
  inMemoryOAuthStore.set(userId, gmailData);
  inMemoryOAuthStore.set("dev_admin", gmailData); // Fallback for dev admin

  console.log(`[Gmail OAuth] Successfully connected Gmail for user '${userId}': ${connectedEmail}`);
  return { connected: true, email: connectedEmail };
}

export async function getGmailStatus(userId = "dev_admin") {
  const isDbConnected = mongoose.connection.readyState === 1;
  let gmailObj = null;

  if (isDbConnected && userId && userId !== "dev_admin") {
    const user = await User.findById(userId).catch(() => null);
    if (user?.gmail?.connected) {
      gmailObj = user.gmail;
    }
  }

  if (!gmailObj) {
    gmailObj = inMemoryOAuthStore.get(userId) || inMemoryOAuthStore.get("dev_admin");
  }

  if (gmailObj?.connected) {
    return {
      connected: true,
      email: gmailObj.email,
      updatedAt: gmailObj.updatedAt,
      method: "OAuth 2.0"
    };
  }

  // Check if valid GMAIL_EMAIL and GMAIL_APP_PASSWORD are provided in .env
  const isPlaceholderEmail = !process.env.GMAIL_EMAIL || process.env.GMAIL_EMAIL.includes("your_email") || process.env.GMAIL_EMAIL.includes("example.com");
  const isPlaceholderPass = !process.env.GMAIL_APP_PASSWORD || process.env.GMAIL_APP_PASSWORD.includes("abcd") || process.env.GMAIL_APP_PASSWORD.includes("xxxx");

  if (!isPlaceholderEmail && !isPlaceholderPass) {
    return {
      connected: true,
      email: process.env.GMAIL_EMAIL,
      method: "App Password"
    };
  }

  return { connected: false, email: "" };
}

export async function getValidAccessToken(userId = "dev_admin") {
  const isDbConnected = mongoose.connection.readyState === 1;
  let userDoc = null;
  let gmailData = null;

  if (isDbConnected && userId && userId !== "dev_admin") {
    userDoc = await User.findById(userId).catch(() => null);
    if (userDoc?.gmail?.connected) {
      gmailData = userDoc.gmail;
    }
  }

  if (!gmailData) {
    gmailData = inMemoryOAuthStore.get(userId) || inMemoryOAuthStore.get("dev_admin");
  }

  if (!gmailData || !gmailData.connected) {
    throw new Error("Gmail is not connected. Please connect Gmail first.");
  }

  const rawAccess = decryptToken(gmailData.accessToken);
  const rawRefresh = decryptToken(gmailData.refreshToken);
  const expiry = gmailData.expiryDate ? new Date(gmailData.expiryDate).getTime() : 0;

  // If token is valid for more than 2 minutes, return it
  if (rawAccess && expiry > Date.now() + 120 * 1000) {
    return { accessToken: rawAccess, email: gmailData.email };
  }

  // Token is expired or expiring soon; use refresh token to get a new access token
  if (!rawRefresh) {
    throw new Error("Gmail authorization expired. Please reconnect Gmail.");
  }

  console.log(`[Gmail OAuth] Access token expired for ${gmailData.email}. Refreshing token...`);
  const oauth2Client = getOAuth2Client();
  oauth2Client.setCredentials({ refresh_token: rawRefresh });

  try {
    const { credentials } = await oauth2Client.refreshAccessToken();
    const newAccess = credentials.access_token;
    const newExpiry = credentials.expiry_date ? new Date(credentials.expiry_date) : new Date(Date.now() + 3600 * 1000);

    const updatedEncAccess = encryptToken(newAccess);

    if (userDoc) {
      userDoc.gmail.accessToken = updatedEncAccess;
      userDoc.gmail.expiryDate = newExpiry;
      userDoc.gmail.updatedAt = new Date();
      await userDoc.save();
    }

    gmailData.accessToken = updatedEncAccess;
    gmailData.expiryDate = newExpiry;
    gmailData.updatedAt = new Date();
    inMemoryOAuthStore.set(userId, gmailData);

    console.log(`[Gmail OAuth] Access token refreshed successfully for ${gmailData.email}.`);
    return { accessToken: newAccess, email: gmailData.email };
  } catch (err) {
    console.error(`[Gmail OAuth Refresh Error]:`, err.message);
    // Mark as disconnected if refresh token was revoked
    if (userDoc) {
      userDoc.gmail.connected = false;
      await userDoc.save();
    }
    inMemoryOAuthStore.delete(userId);
    throw new Error("Gmail authorization revoked or invalid. Please reconnect Gmail.");
  }
}

import nodemailer from "nodemailer";

/**
 * Compiles full RFC 2822 MIME email including HTML & attachments into base64url string
 */
export async function createRawMimeEmail({ from, to, cc, bcc, subject, text, html, attachments, inReplyTo, references }) {
  const streamTransporter = nodemailer.createTransport({
    streamTransport: true,
    buffer: true,
    newline: "windows"
  });

  const mailOptions = {
    from,
    to,
    cc,
    bcc,
    subject,
    text,
    html,
    attachments,
    headers: {}
  };

  if (inReplyTo) mailOptions.headers["In-Reply-To"] = inReplyTo;
  if (references) mailOptions.headers["References"] = references;

  const info = await streamTransporter.sendMail(mailOptions);
  return info.message
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export async function sendGmailOAuth({ userId = "dev_admin", to, cc, bcc, subject, text, html, attachments, inReplyTo, references }) {
  const { accessToken, email: senderEmail } = await getValidAccessToken(userId);

  const auth = new google.auth.OAuth2();
  auth.setCredentials({ access_token: accessToken });

  const gmail = google.gmail({ version: "v1", auth });
  const raw = await createRawMimeEmail({
    from: senderEmail,
    to,
    cc,
    bcc,
    subject,
    text,
    html,
    attachments,
    inReplyTo,
    references
  });

  const res = await gmail.users.messages.send({
    userId: "me",
    requestBody: { raw }
  });

  console.log(`[Gmail OAuth API] Email sent to ${to}. Message ID: ${res.data.id}`);
  return { status: "sent", messageId: res.data.id, senderEmail };
}

export async function disconnectGmail(userId = "dev_admin") {
  const isDbConnected = mongoose.connection.readyState === 1;

  if (isDbConnected && userId && userId !== "dev_admin") {
    const user = await User.findById(userId).catch(() => null);
    if (user) {
      user.gmail = {
        connected: false,
        email: "",
        accessToken: "",
        refreshToken: "",
        expiryDate: null,
        scope: "",
        updatedAt: new Date()
      };
      await user.save();
    }
  }

  inMemoryOAuthStore.delete(userId);
  inMemoryOAuthStore.delete("dev_admin");

  console.log(`[Gmail OAuth] Disconnected Gmail for user '${userId}'`);
  return { connected: false };
}
