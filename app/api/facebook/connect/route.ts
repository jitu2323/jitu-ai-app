import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { rateLimit, rateLimitResponse } from "../../../../lib/limit";
import { encrypt, metaConfigured } from "../../../../lib/facebook";
import { getUserSession } from "../../../../lib/user-auth";

export async function GET(request: Request) {
  const limit = await rateLimit(request, "facebook-connect", 10, 10 * 60 * 1000);
  if (!limit.allowed) return rateLimitResponse(limit, "Too many Facebook connection attempts. Please wait and try again.");
  const session = await getUserSession();
  const appUserId = session?.user?.id;
  if (!appUserId) return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  if (!metaConfigured()) return NextResponse.json({ error: "Facebook integration is not configured by the JITU AI administrator." }, { status: 503 });

  const state = randomBytes(24).toString("hex");
  const redirect = process.env.META_REDIRECT_URI!;
  const url = new URL("https://www.facebook.com/v27.0/dialog/oauth");
  url.searchParams.set("client_id", process.env.META_APP_ID!);
  url.searchParams.set("redirect_uri", redirect);
  url.searchParams.set("state", state);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", ["public_profile", "pages_show_list", "pages_read_engagement", "pages_read_user_content", "pages_messaging", "pages_manage_metadata", "pages_manage_engagement"].join(","));

  const res = NextResponse.json({ url: url.toString() });
  // Bind OAuth state to the currently authenticated JITU AI account.
  res.cookies.set("jitu_meta_state", encrypt(JSON.stringify({ state, appUserId })), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 600,
  });
  return res;
}
