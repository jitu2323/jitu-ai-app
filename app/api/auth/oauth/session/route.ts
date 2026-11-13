import { NextResponse } from "next/server";
import { rateLimit, rateLimitResponse } from "../../../../../lib/limit";
import { authConfigured } from "../../../../../lib/user-auth";
export async function POST(request: Request) {
  const limit = await rateLimit(request, "auth-oauth-session", 15, 10 * 60 * 1000);
  if (!limit.allowed) return rateLimitResponse(limit, "Too many session exchange attempts. Please wait and try again.");
  if (!authConfigured()) return NextResponse.json({ error: "Account system is not configured." }, { status: 503 });
  let access_token = "", refresh_token = "";
  try {
    const body = await request.json();
    access_token = typeof body.access_token === "string" ? body.access_token : "";
    refresh_token = typeof body.refresh_token === "string" ? body.refresh_token : "";
  } catch { return NextResponse.json({ error: "Invalid session." }, { status: 400 }); }
  if (!access_token || !refresh_token) return NextResponse.json({ error: "Missing OAuth session tokens." }, { status: 400 });
  const base = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
  const key = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  const verify = await fetch(base + "/auth/v1/user", { headers: { apikey: key, Authorization: "Bearer " + access_token }, cache: "no-store" });
  if (!verify.ok) return NextResponse.json({ error: "Could not verify provider session." }, { status: 401 });
  const user = await verify.json();
  const response = NextResponse.json({ ok: true, user: { id: user.id, email: user.email } });
  response.cookies.set("jitu_auth_session", JSON.stringify({ access_token, refresh_token, user, expires_at: Math.floor(Date.now()/1000) + 3600 }), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60*60*24*30 });
  return response;
}
