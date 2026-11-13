import { NextResponse } from "next/server";
import { rateLimit, rateLimitResponse } from "../../../../lib/limit";
import { authConfigured } from "../../../../lib/user-auth";
export async function POST(request: Request) {
  const limit = await rateLimit(request, "auth-password-reset", 5, 10 * 60 * 1000);
  if (!limit.allowed) return rateLimitResponse(limit, "Too many reset requests. Please wait before trying again.");
  if (!authConfigured()) return NextResponse.json({ error: "Account system is not configured." }, { status: 503 });
  let email = "";
  try { const b = await request.json(); email = typeof b.email === "string" ? b.email.trim().toLowerCase() : ""; } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  if (!/^\S+@\S+\.\S+$/.test(email)) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  const origin = new URL(request.url).origin;
  const redirectTo = (process.env.NEXT_PUBLIC_APP_URL || origin).replace(/\/+$/, "") + "/reset-password";
  const base = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
  const r = await fetch(base + "/auth/v1/recover", { method: "POST", headers: { apikey: process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "", "Content-Type": "application/json" }, body: JSON.stringify({ email, redirect_to: redirectTo }), cache: "no-store" });
  if (!r.ok) return NextResponse.json({ error: "Could not send reset email. Check Auth email settings." }, { status: 502 });
  return NextResponse.json({ ok: true, message: "If this email is registered, a password reset link will be sent." });
}
