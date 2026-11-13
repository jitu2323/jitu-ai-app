import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PUBLIC_PATHS = ["/login", "/signup", "/forgot-password", "/api/auth/login", "/api/auth/signup", "/api/auth/logout", "/api/auth/reset", "/api/auth/oauth", "/api/auth/oauth/session", "/api/auth/providers", "/api/auth/password", "/auth/callback", "/reset-password", "/privacy", "/terms", "/data-deletion", "/manifest.webmanifest", "/sw.js", "/icon.svg", "/icon-192.png", "/icon-512.png", "/api/facebook/callback", "/api/facebook/webhook"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (PUBLIC_PATHS.includes(pathname)) return NextResponse.next();

  const raw = request.cookies.get("jitu_auth_session")?.value;
  type AuthSession = { access_token?: string; refresh_token?: string; expires_at?: number; user?: { id: string; email?: string } };
  let session: AuthSession | null = null;
  try { if (raw) session = JSON.parse(raw) as AuthSession; } catch {
    try { if (raw) session = JSON.parse(decodeURIComponent(raw)) as AuthSession; } catch {}
  }

  // Normalize only trailing forward slashes. The previous escaped-backslash
  // pattern left a trailing slash and produced malformed //auth/v1 URLs.
  const url = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
  const key = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  if (!url || !key) {
    return pathname.startsWith("/api/")
      ? NextResponse.json({ error: "Account system is not configured." }, { status: 503 })
      : new NextResponse("JITU AI account system is not configured.", { status: 503 });
  }

  const response = NextResponse.next();
  let user = null;
  if (session?.access_token) {
    let verify = await fetch(url + "/auth/v1/user", {
      headers: { apikey: key, Authorization: "Bearer " + session.access_token },
      cache: "no-store",
    });
    if (!verify.ok && session.refresh_token) {
      const refresh = await fetch(url + "/auth/v1/token?grant_type=refresh_token", {
        method: "POST",
        headers: { apikey: key, "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: session.refresh_token }),
        cache: "no-store",
      });
      if (refresh.ok) {
        const renewed = await refresh.json();
        session = { access_token: renewed.access_token, refresh_token: renewed.refresh_token, expires_at: renewed.expires_at, user: renewed.user };
        verify = await fetch(url + "/auth/v1/user", {
          headers: { apikey: key, Authorization: "Bearer " + session.access_token },
          cache: "no-store",
        });
        response.cookies.set("jitu_auth_session", JSON.stringify(session), {
          httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30,
        });
      }
    }
    if (verify.ok) user = await verify.json();
  }

  if (!user) {
    if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Please log in first." }, { status: 401 });
    const dest = request.nextUrl.clone();
    dest.pathname = "/login";
    dest.search = "";
    return NextResponse.redirect(dest);
  }
  return response;
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
