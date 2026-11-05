import { NextResponse } from "next/server";
import { rateLimit } from "../../../../lib/limit";
import { authConfigured } from "../../../../lib/user-auth";
export async function POST(request: Request) {
  if (!rateLimit(request, "auth-password-update", 5, 10 * 60 * 1000)) {
    return NextResponse.json({ error: "Too many password update attempts. Please wait and try again." }, { status: 429 });
  }
  if (!authConfigured()) return NextResponse.json({ error: "Account system is not configured." }, { status: 503 });
  let access_token = "", password = "";
  try { const body = await request.json(); access_token = typeof body.access_token === "string" ? body.access_token : ""; password = typeof body.password === "string" ? body.password : ""; }
  catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  if (!access_token || password.length < 8) return NextResponse.json({ error: "Use a valid reset link and a password of at least 8 characters." }, { status: 400 });
  const response = await fetch((process.env.SUPABASE_URL || "").replace(/\/+$/, "") + "/auth/v1/user", { method: "PUT", headers: { apikey: process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "", Authorization: "Bearer " + access_token, "Content-Type": "application/json" }, body: JSON.stringify({ password }), cache: "no-store" });
  const data: { message?: string } = await response.json().catch(() => ({}));
  if (!response.ok) return NextResponse.json({ error: data.message || "Password update failed. Request a new reset link." }, { status: 400 });
  return NextResponse.json({ ok: true });
}
