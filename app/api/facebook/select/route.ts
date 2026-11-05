import { NextRequest, NextResponse } from "next/server";
import { decrypt, encrypt, metaConfigured } from "../../../../lib/facebook";
import { supabaseConfigured, supabaseFetch } from "../../../../lib/supabase";
import { getUserSession } from "../../../../lib/user-auth";

export async function POST(request: NextRequest) {
  const session = await getUserSession();
  const appUserId = session?.user?.id;
  if (!appUserId) return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  if (!metaConfigured() || !supabaseConfigured()) return NextResponse.json({ error: "Facebook or cloud database is not configured." }, { status: 503 });

  try {
    const fbUserId = decrypt(request.cookies.get("jitu_fb_identity")?.value || "");
    const userToken = decrypt(request.cookies.get("jitu_fb_user_token")?.value || "");
    const body = await request.json();
    const pageId = typeof body.pageId === "string" ? body.pageId : "";
    if (!pageId) return NextResponse.json({ error: "Choose a valid Facebook Page." }, { status: 400 });

    const res = await fetch("https://graph.facebook.com/v26.0/me/accounts?fields=id,name,access_token,tasks&limit=100&access_token=" + encodeURIComponent(userToken));
    const data = await res.json();
    const selected = data.data?.find((p: { id: string; access_token?: string }) => p.id === pageId && p.access_token);
    if (!res.ok || !selected) return NextResponse.json({ error: "Could not retrieve Page access. Reconnect and approve Page access." }, { status: 403 });

    const save = await supabaseFetch("facebook_connections?on_conflict=app_user_id,page_id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify([{
        app_user_id: appUserId,
        fb_user_id: fbUserId,
        page_id: selected.id,
        page_name: selected.name,
        page_token_encrypted: encrypt(selected.access_token),
        tasks: selected.tasks || [],
        updated_at: new Date().toISOString(),
      }]),
    });
    if (!save.ok) { console.error("Facebook connection save failed", save.status, await save.text()); return NextResponse.json({ error: "Could not save the Page connection. Check the database migration." }, { status: 502 }); }

    const subscribe = await fetch("https://graph.facebook.com/v26.0/" + selected.id + "/subscribed_apps?subscribed_fields=messages,messaging_postbacks,feed&access_token=" + encodeURIComponent(selected.access_token), { method: "POST" });
    if (!subscribe.ok) console.error("Meta webhook subscription failed", subscribe.status, await subscribe.text());

    const response = NextResponse.json({ ok: true, page: { id: selected.id, name: selected.name }, webhookSubscribed: subscribe.ok });
    response.cookies.set("jitu_fb_user_token", "", { path: "/", maxAge: 0 });
    return response;
  } catch (error) {
    console.error("Facebook Page select failed", error);
    return NextResponse.json({ error: "Facebook session expired or invalid. Please connect again." }, { status: 401 });
  }
}
