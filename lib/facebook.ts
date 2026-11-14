import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const GRAPH = "https://graph.facebook.com/v27.0";

function key() {
  const value = process.env.APP_ENCRYPTION_KEY || "";
  if (!/^[a-fA-F0-9]{64}$/.test(value)) {
    throw new Error("APP_ENCRYPTION_KEY must be a 32-byte hexadecimal secret");
  }
  return Buffer.from(value, "hex");
}

export function encrypt(value: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64url");
}

export function decrypt(value: string) {
  const raw = Buffer.from(value, "base64url");
  if (raw.length < 29) throw new Error("Invalid encrypted payload");
  const decipher = createDecipheriv("aes-256-gcm", key(), raw.subarray(0, 12));
  decipher.setAuthTag(raw.subarray(12, 28));
  return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8");
}

export function sign(value: string) {
  return createHmac("sha256", key()).update(value).digest("base64url");
}

export function verify(value: string, signature: string) {
  const expected = Buffer.from(sign(value));
  const actual = Buffer.from(signature);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export async function graph(path: string, token: string, init?: RequestInit) {
  const url = new URL(GRAPH + (path.startsWith("/") ? path : "/" + path));
  url.searchParams.set("access_token", token);
  const appSecret = process.env.META_APP_SECRET;
  if (appSecret) {
    url.searchParams.set("appsecret_proof", createHmac("sha256", appSecret).update(token).digest("hex"));
  }
  return fetch(url, init);
}

export function metaConfigured() {
  const encryptionKey = process.env.APP_ENCRYPTION_KEY || "";
  return Boolean(process.env.META_APP_ID && process.env.META_APP_SECRET && process.env.META_LOGIN_CONFIG_ID && process.env.META_REDIRECT_URI && process.env.META_WEBHOOK_VERIFY_TOKEN && /^[a-fA-F0-9]{64}$/.test(encryptionKey));
}

export function appOrigin() {
  return process.env.NEXT_PUBLIC_APP_URL || process.env.URL || "http://localhost:3000";
}
