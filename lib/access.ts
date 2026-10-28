import { createHash, timingSafeEqual } from "node:crypto";

export const COOKIE_NAME = "jitu_access";

export function gateEnabled(): boolean {
  return Boolean(process.env.SITE_PASSWORD);
}

export function tokenFor(password: string): string {
  return createHash("sha256")
    .update("jitu-access-v1:" + password)
    .digest("hex");
}

export function isAuthorized(cookieValue: string | undefined): boolean {
  const password = process.env.SITE_PASSWORD;
  if (!password) return true;
  if (!cookieValue) return false;
  const expected = Buffer.from(tokenFor(password));
  const given = Buffer.from(cookieValue);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export function passwordMatches(input: string): boolean {
  const password = process.env.SITE_PASSWORD;
  if (!password) return true;
  const a = Buffer.from(tokenFor(input));
  const b = Buffer.from(tokenFor(password));
  return timingSafeEqual(a, b);
}