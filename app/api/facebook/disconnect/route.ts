import { NextRequest, NextResponse } from "next/server";
import { decrypt, metaConfigured } from "../../../../lib/facebook";
import { rateLimit, rateLimitResponse } from "../../../../lib/limit";
import { supabaseConfigured, supabaseFetch } from "../../../../lib/supabase";
import { getUserSession } from "../../../../lib/user-auth";

export async function POST(request: NextRequest) {
  const limit = await rateLimit(request, "facebook-disconnect", 10, 10 * 60 * 1000);
  if (!limit.allowed) return rateLimitResponse(limit, "Too many disconnect attempts. Please wait and try again.");
  const session = await getUserSession();
  const appUserId = session?.user?.id;
  if (!appUserId) return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  if (!metaConfigured() || !supabaseConfigured()) return NextResponse.json({ error: "Integration unavailable" }, { status: 503 });

  try {
    const fbUserId = decrypt(request.cookies.get("jitu_fb_identity")?.value || "");
    const res = await supabaseFetch("facebook_connections?app_user_id=eq." + encodeURIComponent(appUserId) + "&fb_user_id=eq." + encodeURIComponent(fbUserId), { method: "DELETE", headers: { Prefer: "return=minimal" } });
    if (!res.ok) return NextResponse.json({ error: "Could not disconnect Page" }, { status: 502 });
    const response = NextResponse.json({ ok: true });
    for (const name of ["jitu_fb_identity", "jitu_fb_user_token", "jitu_meta_state"]) {
      response.cookies.set(name, "", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 0,
      });
    }
    return response;
  } catch { return NextResponse.json({ error: "Please reconnect first" }, { status: 401 }); }
}
