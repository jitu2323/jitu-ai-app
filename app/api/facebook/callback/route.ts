import { NextRequest, NextResponse } from "next/server";
import { decrypt, encrypt } from "../../../../lib/facebook";
import { getUserSession } from "../../../../lib/user-auth";

export async function GET(request: NextRequest) {
  const target = new URL("/integrations", request.url);
  if (!process.env.META_APP_ID || !process.env.META_APP_SECRET || !process.env.META_REDIRECT_URI || !process.env.META_WEBHOOK_VERIFY_TOKEN) {
    target.searchParams.set("error", "integration_not_configured");
    return NextResponse.redirect(target);
  }
  const session = await getUserSession();
  const appUserId = session?.user?.id;
  if (!appUserId) {
    return NextResponse.redirect(new URL("/login?next=%2Fintegrations&error=auth_required", request.url));
  }

  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const savedState = request.cookies.get("jitu_meta_state")?.value;
  const error = request.nextUrl.searchParams.get("error_description") || request.nextUrl.searchParams.get("error");
  if (error) { target.searchParams.set("error", "permission_denied"); return NextResponse.redirect(target); }

  let statePayload: { state?: string; appUserId?: string } | null = null;
  try { statePayload = JSON.parse(decrypt(savedState || "")); } catch {}
  if (!code || !state || !statePayload || state !== statePayload.state || appUserId !== statePayload.appUserId) {
    target.searchParams.set("error", "invalid_state");
    return NextResponse.redirect(target);
  }

  const tokenUrl = new URL("https://graph.facebook.com/v26.0/oauth/access_token");
  tokenUrl.searchParams.set("client_id", process.env.META_APP_ID || "");
  tokenUrl.searchParams.set("client_secret", process.env.META_APP_SECRET || "");
  tokenUrl.searchParams.set("redirect_uri", process.env.META_REDIRECT_URI || "");
  tokenUrl.searchParams.set("code", code);
  const tokenRes = await fetch(tokenUrl);
  const tokenData = await tokenRes.json();
  if (!tokenRes.ok || !tokenData.access_token) { target.searchParams.set("error", "token_exchange_failed"); return NextResponse.redirect(target); }

  const userRes = await fetch("https://graph.facebook.com/v26.0/me?fields=id,name&access_token=" + encodeURIComponent(tokenData.access_token));
  const user = await userRes.json();
  if (!userRes.ok || !user.id) { target.searchParams.set("error", "facebook_profile_failed"); return NextResponse.redirect(target); }

  const res = NextResponse.redirect(new URL("/integrations?connected=1", request.url));
  res.cookies.set("jitu_fb_identity", encrypt(String(user.id)), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
  res.cookies.set("jitu_fb_user_token", encrypt(tokenData.access_token), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 600 });
  res.cookies.set("jitu_meta_state", "", { path: "/", maxAge: 0 });
  return res;
}
