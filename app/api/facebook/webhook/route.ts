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
    const rows: { page_id: string; object: string; event: unknown; received_at: string }[] = [];
    for (const entry of payload.entry || []) {
      for (const change of entry.changes || []) rows.push({ page_id: String(entry.id), object: payload.object || "page", event: change, received_at: new Date().toISOString() });
      for (const message of entry.messaging || []) rows.push({ page_id: String(entry.id), object: "messaging", event: message, received_at: new Date().toISOString() });
    }
    if (rows.length) {
      const saved = await supabaseFetch("facebook_events", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify(rows) });
      if (!saved.ok) { console.error("Webhook event save failed", saved.status, await saved.text()); return NextResponse.json({ error: "Could not save events" }, { status: 502 }); }
    }
    return NextResponse.json({ received: true });
  } catch { return NextResponse.json({ error: "Invalid webhook payload" }, { status: 400 }); }
}
