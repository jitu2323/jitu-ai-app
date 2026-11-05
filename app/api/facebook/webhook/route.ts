import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { supabaseConfigured, supabaseFetch } from "../../../../lib/supabase";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const mode = q.get("hub.mode");
  const token = q.get("hub.verify_token");
  const challenge = q.get("hub.challenge");
  if (mode === "subscribe" && token && token === process.env.META_WEBHOOK_VERIFY_TOKEN && challenge) {
    return new Response(challenge, { status: 200 });
  }
  return new Response("Forbidden", { status: 403 });
}

export async function POST(request: NextRequest) {
  const raw = await request.text();
  const signature = request.headers.get("x-hub-signature-256") || "";
  const secret = process.env.META_APP_SECRET || "";
  if (!secret || !signature.startsWith("sha256=")) return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  const expected = Buffer.from("sha256=" + createHmac("sha256", secret).update(raw).digest("hex"));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  if (!supabaseConfigured()) return NextResponse.json({ error: "Storage unavailable" }, { status: 503 });

  try {
    const payload = JSON.parse(raw);
    const pending: { page_id: string; object: string; event: unknown; received_at: string }[] = [];
    const receivedAt = new Date().toISOString();
    for (const entry of payload.entry || []) {
      const pageId = String(entry.id || "");
      if (!pageId) continue;
      for (const change of entry.changes || []) pending.push({ page_id: pageId, object: payload.object || "page", event: change, received_at: receivedAt });
      for (const message of entry.messaging || []) pending.push({ page_id: pageId, object: "messaging", event: message, received_at: receivedAt });
    }
    if (!pending.length) return NextResponse.json({ received: true });

    const pageIds = [...new Set(pending.map((row) => row.page_id))];
    const pageFilter = "in.(" + pageIds.map((id) => '"' + id.replace(/"/g, "") + '"').join(",") + ")";
    const connections = await supabaseFetch("facebook_connections?page_id=" + encodeURIComponent(pageFilter) + "&select=page_id,app_user_id");
    if (!connections.ok) {
      console.error("Webhook connection lookup failed", connections.status, await connections.text());
      return NextResponse.json({ error: "Could not resolve connected Page owners" }, { status: 502 });
    }
    const owners = await connections.json() as { page_id: string; app_user_id: string }[];
    const appUsersByPage = new Map<string, string[]>();
    for (const connection of owners) {
      const current = appUsersByPage.get(connection.page_id) || [];
      if (!current.includes(connection.app_user_id)) current.push(connection.app_user_id);
      appUsersByPage.set(connection.page_id, current);
    }

    const rows = pending.flatMap((event) => (appUsersByPage.get(event.page_id) || []).map((appUserId) => ({ ...event, app_user_id: appUserId })));
    if (rows.length) {
      const saved = await supabaseFetch("facebook_events", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify(rows) });
      if (!saved.ok) { console.error("Webhook event save failed", saved.status, await saved.text()); return NextResponse.json({ error: "Could not save events" }, { status: 502 }); }
    }
    return NextResponse.json({ received: true });
  } catch { return NextResponse.json({ error: "Invalid webhook payload" }, { status: 400 }); }
}
