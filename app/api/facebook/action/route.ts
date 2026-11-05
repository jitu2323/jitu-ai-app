import { NextRequest, NextResponse } from "next/server";
import { decrypt } from "../../../../lib/facebook";
import { supabaseConfigured, supabaseFetch } from "../../../../lib/supabase";
import { getUserSession } from "../../../../lib/user-auth";

type Action = "send_message" | "reply_comment" | "hide_comment" | "delete_comment";

export async function POST(request: NextRequest) {
  const session = await getUserSession();
  const appUserId = session?.user?.id;
  if (!appUserId) return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  if (!supabaseConfigured()) return NextResponse.json({ error: "Facebook storage is not configured." }, { status: 503 });

  try {
    const fbUserId = decrypt(request.cookies.get("jitu_fb_identity")?.value || "");
    const body = await request.json();
    const action = body.action as Action;
    const pageId = String(body.pageId || "");
    const targetId = String(body.targetId || "");
    const message = typeof body.message === "string" ? body.message.trim().slice(0, 2000) : "";
    if (!["send_message", "reply_comment", "hide_comment", "delete_comment"].includes(action) || !pageId || !targetId) return NextResponse.json({ error: "Invalid moderation action." }, { status: 400 });
    if ((action === "send_message" || action === "reply_comment") && !message) return NextResponse.json({ error: "Write or generate a reply before sending." }, { status: 400 });

    const lookup = await supabaseFetch("facebook_connections?app_user_id=eq." + encodeURIComponent(appUserId) + "&fb_user_id=eq." + encodeURIComponent(fbUserId) + "&page_id=eq." + encodeURIComponent(pageId) + "&select=page_id,page_token_encrypted&limit=1");
    if (!lookup.ok) return NextResponse.json({ error: "Could not verify Page ownership." }, { status: 502 });
    const rows = await lookup.json();
    if (!rows.length) return NextResponse.json({ error: "This Page is not connected to your JITU AI account." }, { status: 403 });

    const token = decrypt(rows[0].page_token_encrypted);
    const url = "https://graph.facebook.com/v26.0/" + (action === "send_message" ? pageId + "/messages" : targetId) + "?access_token=" + encodeURIComponent(token);
    let response: Response;
    if (action === "send_message") {
      response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ recipient: { id: targetId }, message: { text: message }, messaging_type: "RESPONSE" }) });
    } else if (action === "reply_comment") {
      response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message }) });
    } else if (action === "hide_comment") {
      response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ is_hidden: true }) });
    } else {
      response = await fetch(url, { method: "DELETE" });
    }
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.error("Facebook moderation action failed", response.status, result);
      return NextResponse.json({ error: result?.error?.message || "Facebook rejected this action. Check Page permissions and App Review." }, { status: 502 });
    }
    return NextResponse.json({ ok: true, result });
  } catch { return NextResponse.json({ error: "Please reconnect your Facebook account and try again." }, { status: 401 }); }
}
