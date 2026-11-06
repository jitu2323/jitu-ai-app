import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const GRAPH = "https://graph.facebook.com/v26.0";
const secret = () => process.env.APP_ENCRYPTION_KEY || process.env.SITE_PASSWORD || "";
function key() {
  const value = secret();
  if (!value) throw new Error("Set APP_ENCRYPTION_KEY (or SITE_PASSWORD as a temporary fallback)");
  return createHash("sha256").update(value).digest();
}
export function encrypt(value: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64url");
}
export function decrypt(value: string) {
  const raw = Buffer.from(value, "base64url");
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
  const url = new URL(GRAPH + path);
  if (init?.method !== "POST") url.searchParams.set("access_token", token);
  return fetch(url, init);
}
export function metaConfigured() {
  return Boolean(process.env.META_APP_ID && process.env.META_APP_SECRET && process.env.META_REDIRECT_URI);
}
export function appOrigin() {
  return process.env.NEXT_PUBLIC_APP_URL || process.env.URL || "http://localhost:3000";
}
