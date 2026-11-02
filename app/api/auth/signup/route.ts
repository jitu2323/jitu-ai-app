import { NextResponse } from "next/server";
import { authConfigured, supabaseAuth } from "../../../../lib/user-auth";

export async function POST(request: Request) {
  if (!authConfigured()) return NextResponse.json({ error: "Account system is not configured." }, { status: 503 });
  let email = "", password = "";
  try { const b = await request.json(); email = typeof b.email === "string" ? b.email.trim().toLowerCase() : ""; password = typeof b.password === "string" ? b.password : ""; } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  if (!/^\S+@\S+\.\S+$/.test(email)) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  if (password.length < 8) return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
  const r = await supabaseAuth("signup", { email, password });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) return NextResponse.json({ error: data.msg || data.message || data.error_description || "Could not create account." }, { status: r.status });
  if (!data.access_token) return NextResponse.json({ ok: true, confirmationRequired: true, message: "Check your email to confirm your account, then log in." });
  const response = NextResponse.json({ ok: true });
  response.cookies.set("jitu_auth_session", JSON.stringify({ access_token: data.access_token, refresh_token: data.refresh_token, expires_at: data.expires_at, user: data.user }), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
  return response;
}
