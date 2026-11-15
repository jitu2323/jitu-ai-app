import { NextRequest, NextResponse } from "next/server";
import { decrypt } from "../../../../lib/facebook";
import type { AutoReplyFaq } from "../../../../lib/facebook-auto-reply";
import { rateLimit, rateLimitResponse } from "../../../../lib/limit";
import { getMessengerAiProviders, isMessengerAiProvider, isMessengerAiProviderConfigured } from "../../../../lib/facebook-auto-reply-ai";
import { supabaseConfigured, supabaseFetch } from "../../../../lib/supabase";
import { getUserSession } from "../../../../lib/user-auth";

const KIND = "facebook_auto_reply";
const STORAGE = "facebook_auto_reply_records";
const PAGE_ID_RE = /^\d{1,32}$/;
const FAQ_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const MAX_BUSINESS_CONTEXT_LENGTH = 3000;
type OwnedPageResult =
  | { ok: true; page: { page_id: string; page_name: string } }
  | { ok: false; error: string; status: number };

function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

async function getOwnedPage(request: NextRequest, appUserId: string, pageId: string): Promise<OwnedPageResult> {
  if (!PAGE_ID_RE.test(pageId)) return { ok: false, error: "Choose a valid connected Facebook Page.", status: 400 };
  const fbUserId = decrypt(request.cookies.get("jitu_fb_identity")?.value || "");
  const result = await supabaseFetch(
    "facebook_connections?app_user_id=eq." + encodeURIComponent(appUserId) +
    "&fb_user_id=eq." + encodeURIComponent(fbUserId) +
    "&page_id=eq." + encodeURIComponent(pageId) + "&select=page_id,page_name&limit=1"
  );
  if (!result.ok) return { ok: false, error: "Could not verify Page ownership.", status: 502 };
  const rows = await result.json() as { page_id: string; page_name: string }[];
  if (!rows.length) return { ok: false, error: "This Page is not connected to your JITU AI account.", status: 403 };
  return { ok: true, page: rows[0] };
}

function readFaqs(input: unknown, requireComplete = false): AutoReplyFaq[] | null {
  if (!Array.isArray(input) || input.length > 20) return null;
  const faqs: AutoReplyFaq[] = [];
  for (const item of input) {
    if (!item || typeof item !== "object") return null;
    const value = item as Record<string, unknown>;
    if (typeof value.id !== "string" || !FAQ_ID_RE.test(value.id) || typeof value.enabled !== "boolean" || !Array.isArray(value.triggers) || value.triggers.length > 8 || typeof value.answer !== "string") return null;
    const triggers = value.triggers.map((trigger) => typeof trigger === "string" ? trigger.trim().slice(0, 100) : "").filter(Boolean);
    const answer = value.answer.trim().slice(0, 500);
    if (requireComplete && value.enabled && (!triggers.length || !answer)) return null;
    faqs.push({ id: value.id, enabled: value.enabled, triggers: [...new Set(triggers)], answer });
  }
  return faqs;
}

export async function GET(request: NextRequest) {
  const limit = await rateLimit(request, "facebook-auto-reply-read", 60, 10 * 60 * 1000);
  if (!limit.allowed) return rateLimitResponse(limit, "Too many auto-reply settings checks. Please wait and try again.");
  const session = await getUserSession();
  const appUserId = session?.user?.id;
  if (!appUserId) return fail("Please log in first.", 401);
  if (!supabaseConfigured()) return fail("Facebook storage is not configured.", 503);

  try {
    const pageId = request.nextUrl.searchParams.get("pageId") || "";
    const owned = await getOwnedPage(request, appUserId, pageId);
    if (!owned.ok) return fail(owned.error, owned.status);
    const result = await supabaseFetch(
      STORAGE + "?app_user_id=eq." + encodeURIComponent(appUserId) + "&kind=eq." + KIND +
      "&id=eq." + encodeURIComponent(pageId) + "&select=data&limit=1"
    );
    if (!result.ok) return fail("Could not load auto-reply settings.", 502);
    const rows = await result.json() as { data?: { enabled?: boolean; mode?: string; provider?: unknown; businessContext?: unknown; faqs?: unknown } }[];
    const stored = rows[0]?.data;
    const faqs = readFaqs(stored?.faqs) || [];
    const mode = stored?.mode === "ai" ? "ai" : "faq";
    const provider = isMessengerAiProvider(stored?.provider) ? stored.provider : "gemini";
    const businessContext = typeof stored?.businessContext === "string" ? stored.businessContext.slice(0, MAX_BUSINESS_CONTEXT_LENGTH) : "";
    const hasEnabledFaq = faqs.some((faq) => faq.enabled && faq.answer && faq.triggers.length);
    const enabled = stored?.enabled === true && (mode === "ai" ? businessContext.trim().length >= 20 && isMessengerAiProviderConfigured(provider) : hasEnabledFaq);
    const settings = { enabled, mode, provider, businessContext, faqs };
    return NextResponse.json({ page: { id: owned.page.page_id, name: owned.page.page_name }, settings, providers: getMessengerAiProviders() }, { headers: { "Cache-Control": "private, no-store, max-age=0" } });
  } catch {
    return fail("Please reconnect your Facebook account and try again.", 401);
  }
}

export async function PUT(request: NextRequest) {
  const limit = await rateLimit(request, "facebook-auto-reply-write", 30, 10 * 60 * 1000);
  if (!limit.allowed) return rateLimitResponse(limit, "Too many auto-reply settings changes. Please wait and try again.");
  const session = await getUserSession();
  const appUserId = session?.user?.id;
  if (!appUserId) return fail("Please log in first.", 401);
  if (!supabaseConfigured()) return fail("Facebook storage is not configured.", 503);

  try {
    const body = await request.json();
    const pageId = typeof body.pageId === "string" ? body.pageId : "";
    if (typeof body.enabled !== "boolean") return fail("Choose whether auto-reply should be on or off.");
    if (body.mode !== undefined && body.mode !== "faq" && body.mode !== "ai") return fail("Choose FAQ or AI reply mode.");
    if (body.provider !== undefined && !isMessengerAiProvider(body.provider)) return fail("Choose a supported AI provider.");
    const mode = body.mode === "ai" ? "ai" : "faq";
    const provider = isMessengerAiProvider(body.provider) ? body.provider : "gemini";
    const businessContext = typeof body.businessContext === "string" ? body.businessContext.trim().slice(0, MAX_BUSINESS_CONTEXT_LENGTH) : "";
    const faqs = readFaqs(body.faqs, body.enabled === true && mode === "faq");
    if (!faqs) return fail("Check each FAQ. Use up to 20 rules, 8 triggers, and a 500-character answer per rule.");
    if (body.enabled && mode === "faq" && !faqs.some((faq) => faq.enabled && faq.triggers.length && faq.answer)) return fail("Add at least one complete, enabled FAQ before turning FAQ auto-reply on.");
    if (body.enabled && mode === "ai" && businessContext.length < 20) return fail("Add at least 20 characters of approved business facts before enabling AI replies.");
    if (body.enabled && mode === "ai" && !isMessengerAiProviderConfigured(provider)) return fail("The selected AI provider is not configured. Add its server API key before enabling it.");
    const owned = await getOwnedPage(request, appUserId, pageId);
    if (!owned.ok) return fail(owned.error, owned.status);

    const result = await supabaseFetch(STORAGE + "?on_conflict=app_user_id,kind,id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify([{ app_user_id: appUserId, kind: KIND, id: pageId, data: { enabled: body.enabled, mode, provider, businessContext, faqs }, updated_at: new Date().toISOString() }]),
    });
    if (!result.ok) return fail("Could not save auto-reply settings.", 502);
    return NextResponse.json({ ok: true, settings: { enabled: body.enabled, mode, provider, businessContext, faqs }, providers: getMessengerAiProviders() });
  } catch {
    return fail("Could not read the auto-reply settings.");
  }
}
