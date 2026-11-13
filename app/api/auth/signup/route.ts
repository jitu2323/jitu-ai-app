import { NextResponse } from "next/server";
import { rateLimit, rateLimitResponse } from "../../../../lib/limit";
import { authConfigured, supabaseAuth } from "../../../../lib/user-auth";
import { isCompromisedPassword } from "../../../../lib/password-safety";

export async function POST(request: Request) {
  const limit = await rateLimit(request, "auth-signup", 8, 60 * 60 * 1000);
  if (!limit.allowed) return rateLimitResponse(limit, "Too many account creation attempts. Please try again later.");
  if (!authConfigured()) return NextResponse.json({ error: "Account system is not configured." }, { status: 503 });

  let email = "", password = "";
  try {
    const b = await request.json();
    email = typeof b.email === "string" ? b.email.trim().toLowerCase() : "";
    password = typeof b.password === "string" ? b.password : "";
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (!/^\S+@\S+\.\S+$/.test(email)) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  if (password.length < 8) return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
  try {
    if (await isCompromisedPassword(password)) return NextResponse.json({ error: "This password appears in known data breaches. Choose a different password." }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Password safety check is temporarily unavailable. Please try again." }, { status: 503 });
  }

  const appOrigin = new URL(request.url).origin;
  const configuredBase = process.env.NEXT_PUBLIC_APP_URL || appOrigin;
  const appBase = configuredBase.endsWith("/") ? configuredBase.slice(0, -1) : configuredBase;
  const emailRedirectTo = appBase + "/auth/callback";

  const r = await supabaseAuth("signup", {
    email,
    password,
    options: { emailRedirectTo },
  });
  const data = await r.json().catch(() => ({}));

  if (!r.ok) {
    return NextResponse.json({
      error: data.msg || data.message || data.error_description || "Could not create account.",
    }, { status: r.status });
  }

  if (!data.access_token) {
    return NextResponse.json({
      ok: true,
      confirmationRequired: true,
      message: "Account created. Check your inbox and spam folder for the confirmation email, then return here to log in.",
    });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set("jitu_auth_session", JSON.stringify({
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: data.expires_at,
    user: data.user,
  }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return response;
}
