import { NextResponse } from "next/server";
import { rateLimit, rateLimitResponse } from "../../../../lib/limit";
import { authConfigured, supabaseAuth } from "../../../../lib/user-auth";

export async function POST(request: Request) {
  const limit = await rateLimit(request, "auth-login", 12, 10 * 60 * 1000);
  if (!limit.allowed) return rateLimitResponse(limit, "Too many login attempts. Please wait and try again.");
  if (!authConfigured()) return NextResponse.json({ error: "Account system is not configured." }, { status: 503 });
  let email = "", password = "";
  try { const b = await request.json(); email = typeof b.email === "string" ? b.email.trim().toLowerCase() : ""; password = typeof b.password === "string" ? b.password : ""; } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  if (!email || !password) return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
  const r = await supabaseAuth("token?grant_type=password", { email, password });
  const data = await r.json().catch(() => ({}));
  if (!r.ok || !data.access_token) return NextResponse.json({ error: data.msg || data.message || data.error_description || "Email or password is incorrect." }, { status: r.status || 401 });
  const response = NextResponse.json({ ok: true });
  response.cookies.set("jitu_auth_session", JSON.stringify({ access_token: data.access_token, refresh_token: data.refresh_token, expires_at: data.expires_at, user: data.user }), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
  return response;
}
