import { NextRequest, NextResponse } from "next/server";
import { decrypt } from "../../../../lib/facebook";
import { rateLimit, rateLimitResponse } from "../../../../lib/limit";
import { supabaseConfigured, supabaseFetch } from "../../../../lib/supabase";
import { getUserSession } from "../../../../lib/user-auth";

export async function GET(request: NextRequest) {
  const limit = await rateLimit(request, "facebook-events", 120, 10 * 60 * 1000);
  if (!limit.allowed) return rateLimitResponse(limit, "Too many inbox refreshes. Please wait and try again.");
  const session = await getUserSession();
  const appUserId = session?.user?.id;
  if (!appUserId) return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  if (!supabaseConfigured()) return NextResponse.json({ events: [] }, { status: 503 });

  try {
    const fbUserId = decrypt(request.cookies.get("jitu_fb_identity")?.value || "");
    const connections = await supabaseFetch("facebook_connections?app_user_id=eq." + encodeURIComponent(appUserId) + "&fb_user_id=eq." + encodeURIComponent(fbUserId) + "&select=page_id,page_name");
    if (!connections.ok) return NextResponse.json({ error: "Could not load connected Pages" }, { status: 502 });
    const pages = await connections.json();
    const ids = pages.map((p: { page_id: string }) => p.page_id);
    if (!ids.length) return NextResponse.json({ events: [] });

    const filter = "in.(" + ids.map((id: string) => '"' + id.replace(/"/g, "") + '"').join(",") + ")";
    const result = await supabaseFetch("facebook_events?app_user_id=eq." + encodeURIComponent(appUserId) + "&page_id=" + encodeURIComponent(filter) + "&select=id,page_id,object,event,received_at&order=received_at.desc&limit=100");
    if (!result.ok) return NextResponse.json({ error: "Could not load events" }, { status: 502 });
    return NextResponse.json({ events: await result.json() }, { headers: { "Cache-Control": "private, no-store, max-age=0" } });
  } catch { return NextResponse.json({ error: "Connect your Facebook Page first" }, { status: 401 }); }
}
