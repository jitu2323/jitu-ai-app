import { NextRequest, NextResponse } from "next/server";
import { decrypt, metaConfigured } from "../../../../lib/facebook";
import { supabaseConfigured, supabaseFetch } from "../../../../lib/supabase";
export async function POST(request: NextRequest) {
  if (!metaConfigured() || !supabaseConfigured()) return NextResponse.json({ error: "Integration unavailable" }, { status: 503 });
  try {
    const id = decrypt(request.cookies.get("jitu_fb_identity")?.value || "");
    const res = await supabaseFetch("facebook_connections?fb_user_id=eq." + encodeURIComponent(id), { method: "DELETE", headers: { Prefer: "return=minimal" } });
    if (!res.ok) return NextResponse.json({ error: "Could not disconnect Page" }, { status: 502 });
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ error: "Please reconnect first" }, { status: 401 }); }
}
