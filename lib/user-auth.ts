import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const AUTH_COOKIE = "jitu_auth_session";
const AUTH_URL = (process.env.SUPABASE_URL ?? "").replace(/\/+$/, "");
const AUTH_KEY = process.env.SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export function authConfigured() { return Boolean(AUTH_URL && AUTH_KEY); }

export async function supabaseAuth(path: string, body: unknown, accessToken?: string) {
  return fetch(AUTH_URL + "/auth/v1/" + path, {
    method: "POST",
    headers: {
      apikey: AUTH_KEY,
      "Content-Type": "application/json",
      ...(accessToken ? { Authorization: "Bearer " + accessToken } : {}),
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });
}

export async function getUserSession() {
  const jar = await cookies();
  const raw = jar.get(AUTH_COOKIE)?.value;
  if (!raw) return null;
  try {
    const session = JSON.parse(raw) as { access_token: string; refresh_token: string; expires_at?: number; user?: { id: string; email?: string } };
    if (!session.access_token || !session.refresh_token) return null;
    if (session.expires_at && session.expires_at < Math.floor(Date.now()/1000) + 30) {
      const res = await supabaseAuth("token?grant_type=refresh_token", { refresh_token: session.refresh_token });
      if (!res.ok) return null;
      const next = await res.json();
      if (typeof next.access_token !== "string" || typeof next.refresh_token !== "string") return null;
      const updated = { access_token: next.access_token, refresh_token: next.refresh_token, expires_at: next.expires_at, user: next.user };
      jar.set(AUTH_COOKIE, JSON.stringify(updated), {
        httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax",
        path: "/", maxAge: 60 * 60 * 24 * 30,
      });
      return updated;
    }
    const verify = await fetch(AUTH_URL + "/auth/v1/user", { headers: { apikey: AUTH_KEY, Authorization: "Bearer " + session.access_token }, cache: "no-store" });
    if (!verify.ok) return null;
    const user = await verify.json();
    return { ...session, user };
  } catch { return null; }
}

export function setSessionCookie(res: NextResponse, session: { access_token: string; refresh_token: string; expires_at?: number; user?: unknown }) {
  res.cookies.set(AUTH_COOKIE, JSON.stringify(session), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax",
    path: "/", maxAge: 60 * 60 * 24 * 30,
  });
}
