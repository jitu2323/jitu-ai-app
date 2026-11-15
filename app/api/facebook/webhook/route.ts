import { createHmac, timingSafeEqual } from "node:crypto";
import { after, NextRequest, NextResponse } from "next/server";
import { decrypt, graph } from "../../../../lib/facebook";
import { isSensitiveAutoReplyTopic, matchAutoReplyFaq } from "../../../../lib/facebook-auto-reply";
import { generateSafeMessengerReply, isMessengerAiProvider } from "../../../../lib/facebook-auto-reply-ai";
import { canPerformFacebookAction } from "../../../../lib/facebook-permissions";
import { supabaseConfigured, supabaseFetch } from "../../../../lib/supabase";

export const maxDuration = 30;

type MessengerEvent = {
  sender?: { id?: string };
  recipient?: { id?: string };
  message?: { mid?: string; text?: string; is_echo?: boolean; is_deleted?: boolean; attachments?: unknown[] };
  postback?: { title?: string };
};

type PageConnection = { page_id: string; app_user_id: string; page_token_encrypted: string; tasks: unknown };
type PendingEvent = { page_id: string; object: string; event: unknown; received_at: string };

function privateDigest(value: string) {
  const configuredKey = process.env.APP_ENCRYPTION_KEY || "";
  if (!/^[a-fA-F0-9]{64}$/.test(configuredKey)) return null;
  return createHmac("sha256", Buffer.from(configuredKey, "hex")).update(value).digest("hex");
}

async function claimAutoReply(appUserId: string, pageId: string, messageId: string) {
  const id = privateDigest(pageId + ":" + messageId);
  if (!id) return null;
  const response = await supabaseFetch("facebook_auto_reply_records?on_conflict=app_user_id,kind,id", {
    method: "POST",
    headers: { Prefer: "resolution=ignore-duplicates,return=representation" },
    body: JSON.stringify([{ app_user_id: appUserId, kind: "facebook_auto_reply_delivery", id, data: { status: "sending" }, updated_at: new Date().toISOString() }]),
  });
  if (!response.ok) return null;
  const rows = await response.json() as { id: string }[];
  return rows.length ? id : null;
}

async function claimAutoReplyCooldown(appUserId: string, pageId: string, senderId: string) {
  const id = privateDigest(pageId + ":" + senderId);
  if (!id) return false;
  const now = new Date().toISOString();
  const insert = await supabaseFetch("facebook_auto_reply_records?on_conflict=app_user_id,kind,id", {
    method: "POST",
    headers: { Prefer: "resolution=ignore-duplicates,return=representation" },
    body: JSON.stringify([{ app_user_id: appUserId, kind: "facebook_auto_reply_sender_cooldown", id, data: { page_id: pageId }, updated_at: now }]),
  });
  if (!insert.ok) return false;
  const insertedRows = await insert.json() as { id: string }[];
  if (insertedRows.length) return true;

  const cutoff = new Date(Date.now() - 5 * 60 * 1000).toISOString();
  const lookup = await supabaseFetch(
    "facebook_auto_reply_records?app_user_id=eq." + encodeURIComponent(appUserId) + "&kind=eq.facebook_auto_reply_sender_cooldown&id=eq." + encodeURIComponent(id) + "&select=updated_at&limit=1"
  );
  if (!lookup.ok) return false;
  const currentRows = await lookup.json() as { updated_at: string }[];
  if (!currentRows[0] || new Date(currentRows[0].updated_at).getTime() >= new Date(cutoff).getTime()) return false;

  const update = await supabaseFetch(
    "facebook_auto_reply_records?app_user_id=eq." + encodeURIComponent(appUserId) + "&kind=eq.facebook_auto_reply_sender_cooldown&id=eq." + encodeURIComponent(id) + "&updated_at=lt." + encodeURIComponent(cutoff),
    {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({ data: { page_id: pageId }, updated_at: now }),
    }
  );
  if (!update.ok) return false;
  const updatedRows = await update.json() as { id: string }[];
  return updatedRows.length > 0;
}

async function setAutoReplyDeliveryStatus(appUserId: string, id: string, status: "sent" | "failed" | "skipped_cooldown" | "manual_review") {
  try {
    const response = await supabaseFetch(
      "facebook_auto_reply_records?app_user_id=eq." + encodeURIComponent(appUserId) + "&kind=eq.facebook_auto_reply_delivery&id=eq." + encodeURIComponent(id),
      { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ data: { status }, updated_at: new Date().toISOString() }) }
    );
    if (!response.ok) console.error("Facebook auto-reply delivery status could not be saved", response.status);
  } catch { console.error("Facebook auto-reply delivery status could not be saved"); }
}

async function sendAutoReply(pageId: string, appUserId: string, messageEvent: MessengerEvent, connection: PageConnection, settings: { enabled?: boolean; mode?: string; provider?: unknown; businessContext?: unknown; faqs?: unknown }) {
  const message = messageEvent.message;
  const senderId = messageEvent.sender?.id || "";
  const messageId = message?.mid || "";
  const text = typeof message?.text === "string" ? message.text.trim().slice(0, 2000) : "";
  if (!settings.enabled || message?.is_echo || message?.is_deleted || message?.attachments?.length || !text || !/^\d{1,32}$/.test(senderId) || !messageId || messageId.length > 300) return false;
  if (messageEvent.recipient?.id && messageEvent.recipient.id !== pageId) return false;
  if (!canPerformFacebookAction("send_message", connection.tasks)) return false;
  const mode = settings.mode === "ai" ? "ai" : "faq";
  if (mode === "ai" && (isSensitiveAutoReplyTopic(text) || typeof settings.businessContext !== "string" || settings.businessContext.trim().length < 20)) return false;
  const faq = mode === "faq" ? matchAutoReplyFaq(text, settings.faqs) : null;
  if (mode === "faq" && !faq) return false;

  let deliveryId: string | null = null;
  try { deliveryId = await claimAutoReply(appUserId, pageId, messageId); }
  catch { console.error("Facebook auto-reply could not claim the incoming message"); }
  if (!deliveryId) return false;

  let reply = faq?.answer || "";
  if (mode === "ai") {
    try {
      reply = await generateSafeMessengerReply({
        provider: isMessengerAiProvider(settings.provider) ? settings.provider : "gemini",
        message: text,
        businessContext: settings.businessContext as string,
        faqs: Array.isArray(settings.faqs) ? settings.faqs : [],
      }) || "";
    } catch { console.error("Facebook AI auto-reply processing failed"); }
    if (!reply) {
      await setAutoReplyDeliveryStatus(appUserId, deliveryId, "manual_review");
      return false;
    }
  }

  let cooldownClaimed = false;
  try { cooldownClaimed = await claimAutoReplyCooldown(appUserId, pageId, senderId); }
  catch { console.error("Facebook auto-reply cooldown could not be checked"); }
  if (!cooldownClaimed) {
    await setAutoReplyDeliveryStatus(appUserId, deliveryId, "skipped_cooldown");
    return false;
  }

  try {
    const token = decrypt(connection.page_token_encrypted);
    const response = await graph("/" + encodeURIComponent(pageId) + "/messages", token, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recipient: { id: senderId }, message: { text: reply }, messaging_type: "RESPONSE" }),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      console.error("Facebook auto-reply was rejected", response.status, error?.error?.code || "unknown");
      await setAutoReplyDeliveryStatus(appUserId, deliveryId, "failed");
      return false;
    }
    await setAutoReplyDeliveryStatus(appUserId, deliveryId, "sent");
    return true;
  } catch {
    await setAutoReplyDeliveryStatus(appUserId, deliveryId, "failed");
    console.error("Facebook auto-reply request failed");
    return false;
  }
}

async function processAutoReplies(pending: PendingEvent[], owners: PageConnection[], pageIds: string[], ownerIds: string[]) {
  if (!owners.length || !ownerIds.length || !pageIds.length) return;
  const settingsPath = "facebook_auto_reply_records?app_user_id=" + encodeURIComponent("in.(" + ownerIds.join(",") + ")") +
    "&kind=eq.facebook_auto_reply&id=" + encodeURIComponent("in.(" + pageIds.join(",") + ")") + "&select=app_user_id,id,data";
  const settingsResponse = await supabaseFetch(settingsPath);
  if (!settingsResponse.ok) {
    console.error("Facebook auto-reply settings lookup failed", settingsResponse.status);
    return;
  }
  const savedSettings = await settingsResponse.json() as { app_user_id: string; id: string; data?: { enabled?: boolean; mode?: string; provider?: unknown; businessContext?: unknown; faqs?: unknown } }[];
  const settingsByOwner = new Map(savedSettings.map((row) => [row.app_user_id + ":" + row.id, row.data || {}]));

  const oldDeliveryCutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const cleanup = await supabaseFetch(
    "facebook_auto_reply_records?app_user_id=" + encodeURIComponent("in.(" + ownerIds.join(",") + ")") +
    "&kind=" + encodeURIComponent("in.(facebook_auto_reply_delivery,facebook_auto_reply_sender_cooldown)") +
    "&updated_at=lt." + encodeURIComponent(oldDeliveryCutoff),
    { method: "DELETE", headers: { Prefer: "return=minimal" } }
  );
  if (!cleanup.ok) console.error("Expired Facebook auto-reply records could not be removed", cleanup.status);

  const candidates: { pageId: string; connection: PageConnection; event: MessengerEvent; settings: { enabled?: boolean; mode?: string; provider?: unknown; businessContext?: unknown; faqs?: unknown } }[] = [];
  for (const pendingEvent of pending) {
    if (pendingEvent.object !== "messaging") continue;
    const event = pendingEvent.event as MessengerEvent;
    if (!event?.message || event.message.is_echo || event.message.is_deleted || event.message.attachments?.length || !event.message.text) continue;
    const activeOwners = owners.filter((connection) => connection.page_id === pendingEvent.page_id && settingsByOwner.get(connection.app_user_id + ":" + connection.page_id)?.enabled === true);
    // If multiple JITU accounts enabled auto-reply for one Page, leave it for a human instead of sending duplicates.
    if (activeOwners.length !== 1) continue;
    const connection = activeOwners[0];
    const settings = settingsByOwner.get(connection.app_user_id + ":" + connection.page_id) || {};
    const mode = settings.mode === "ai" ? "ai" : "faq";
    const text = event.message.text.slice(0, 2000);
    if (mode === "faq" && !matchAutoReplyFaq(text, settings.faqs)) continue;
    if (mode === "ai" && (isSensitiveAutoReplyTopic(text) || typeof settings.businessContext !== "string" || settings.businessContext.trim().length < 20)) continue;
    candidates.push({ pageId: pendingEvent.page_id, connection, event, settings });
  }

  // Keep one webhook batch bounded; each selected message still has its own duplicate and sender-cooldown claim.
  await Promise.all(candidates.slice(0, 5).map(async ({ pageId, connection, event, settings }) => {
    try { await sendAutoReply(pageId, connection.app_user_id, event, connection, settings); }
    catch { console.error("Facebook auto-reply processing failed"); }
  }));
}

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
    const pending: PendingEvent[] = [];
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
    const connections = await supabaseFetch("facebook_connections?page_id=" + encodeURIComponent(pageFilter) + "&select=page_id,app_user_id,page_token_encrypted,tasks");
    if (!connections.ok) {
      console.error("Webhook connection lookup failed", connections.status, await connections.text());
      return NextResponse.json({ error: "Could not resolve connected Page owners" }, { status: 502 });
    }
    const owners = await connections.json() as PageConnection[];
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

    const ownerIds = [...new Set(owners.map((connection) => connection.app_user_id))];
    if (owners.length && ownerIds.length && pageIds.length) after(async () => {
      try { await processAutoReplies(pending, owners, pageIds, ownerIds); }
      catch { console.error("Facebook auto-reply batch failed"); }
    });
    return NextResponse.json({ received: true });
  } catch { return NextResponse.json({ error: "Invalid webhook payload" }, { status: 400 }); }
}
