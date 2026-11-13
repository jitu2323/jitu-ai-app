import { NextResponse } from "next/server";
import { rateLimit, rateLimitResponse } from "../../../../lib/limit";
import { getAuthProviderFlags, type AuthProviderId } from "../../../../lib/auth-providers";

const providers = new Set(["google", "facebook", "github"]);
export async function GET(request: Request) {
  const limit = await rateLimit(request, "auth-oauth-start", 15, 10 * 60 * 1000);
  if (!limit.allowed) return rateLimitResponse(limit, "Too many sign-in attempts. Please wait and try again.");
  const { searchParams, origin } = new URL(request.url);
  const provider = (searchParams.get("provider") || "").toLowerCase();
  if (!providers.has(provider)) return NextResponse.json({ error: "Unsupported sign-in provider." }, { status: 400 });
  const base = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || "";
  if (!base || !key) return NextResponse.json({ error: "Supabase Auth is not configured." }, { status: 503 });
  const enabledProviders = await getAuthProviderFlags();
  if (!enabledProviders) return NextResponse.json({ error: "Sign-in provider setup could not be checked." }, { status: 503 });
  if (!enabledProviders[provider as AuthProviderId]) {
    return NextResponse.json({ error: "This sign-in provider is not enabled for JITU AI." }, { status: 409 });
  }
  const requestUrl = new URL(request.url);
  const requestHost = (request.headers.get("host") || request.headers.get("x-forwarded-host") || requestUrl.host)
    .split(",")[0]
    .trim();
  const isLoopbackHost = /^(localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/i.test(requestHost);
  const callbackBase = isLoopbackHost
    ? requestUrl.protocol + "//" + requestHost
    : process.env.NEXT_PUBLIC_APP_URL || origin;
  const callback = new URL("/auth/callback", callbackBase);
  const target = new URL(base + "/auth/v1/authorize");
  target.searchParams.set("provider", provider);
  target.searchParams.set("redirect_to", callback.toString());
  target.searchParams.set("apikey", key);
  return NextResponse.redirect(target);
}
