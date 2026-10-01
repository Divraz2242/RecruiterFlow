import crypto from "crypto";

const ALGORITHM = "aes-256-gcm";
const envKey = process.env.ENCRYPTION_KEY || process.env.JWT_SECRET;
if (!envKey) {
  console.warn("[crypto] WARNING: Neither ENCRYPTION_KEY nor JWT_SECRET is set in process.env. Set ENCRYPTION_KEY in server/.env for production token security.");
}
const DEFAULT_SECRET = envKey || "recruitflow_env_key_fallback_32b";

function getSecretKey() {
  return crypto.createHash("sha256").update(DEFAULT_SECRET).digest();
}

/**
 * Encrypts clear text into IV:AuthTag:EncryptedHex format
 */
export function encryptToken(text) {
  if (!text) return "";
  try {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv(ALGORITHM, getSecretKey(), iv);
    let encrypted = cipher.update(text, "utf8", "hex");
    encrypted += cipher.final("hex");
    const authTag = cipher.getAuthTag().toString("hex");
    return `${iv.toString("hex")}:${authTag}:${encrypted}`;
  } catch (e) {
    console.error("[crypto] Encryption error:", e.message);
    return text;
  }
}

/**
 * Decrypts encrypted string format back to clear text
 */
export function decryptToken(encryptedText) {
  if (!encryptedText) return "";
  if (!encryptedText.includes(":")) return encryptedText; // unencrypted legacy string

  try {
    const [ivHex, authTagHex, encryptedHex] = encryptedText.split(":");
    if (!ivHex || !authTagHex || !encryptedHex) return encryptedText;

    const iv = Buffer.from(ivHex, "hex");
    const authTag = Buffer.from(authTagHex, "hex");
    const decipher = crypto.createDecipheriv(ALGORITHM, getSecretKey(), iv);
    decipher.setAuthTag(authTag);
    let decrypted = decipher.update(encryptedHex, "hex", "utf8");
    decrypted += decipher.final("utf8");
    return decrypted;
  } catch (e) {
    console.error("[crypto] Decryption error:", e.message);
    return encryptedText;
  }
}
