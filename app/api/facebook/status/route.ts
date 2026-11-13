import { NextRequest, NextResponse } from "next/server";
import { decrypt, metaConfigured } from "../../../../lib/facebook";
import { rateLimit, rateLimitResponse } from "../../../../lib/limit";
import { supabaseConfigured, supabaseFetch } from "../../../../lib/supabase";
import { getUserSession } from "../../../../lib/user-auth";

export async function GET(request: NextRequest) {
  const limit = await rateLimit(request, "facebook-status", 60, 10 * 60 * 1000);
  if (!limit.allowed) return rateLimitResponse(limit, "Too many status checks. Please wait and try again.");
  const session = await getUserSession();
  const appUserId = session?.user?.id;
  if (!appUserId) return NextResponse.json({ connected: false, configured: false, authRequired: true }, { status: 401 });
  if (!metaConfigured() || !supabaseConfigured()) return NextResponse.json({ connected: false, configured: false });

  try {
    const fbUserId = decrypt(request.cookies.get("jitu_fb_identity")?.value || "");
    const res = await supabaseFetch("facebook_connections?app_user_id=eq." + encodeURIComponent(appUserId) + "&fb_user_id=eq." + encodeURIComponent(fbUserId) + "&select=page_id,page_name&order=updated_at.desc&limit=1");
    if (!res.ok) return NextResponse.json({ connected: false, configured: true }, { status: 502 });
    const rows = await res.json();
    const page = rows[0] ? { id: rows[0].page_id, name: rows[0].page_name } : undefined;
    return NextResponse.json({ connected: Boolean(page), configured: true, page });
  } catch { return NextResponse.json({ connected: false, configured: true }); }
}
