import { NextRequest, NextResponse } from "next/server";
import { rateLimit, rateLimitResponse } from "../../../../lib/limit";
import { decrypt } from "../../../../lib/facebook";
import { supabaseConfigured, supabaseFetch } from "../../../../lib/supabase";
import { getUserSession } from "../../../../lib/user-auth";

export async function POST(request: NextRequest) {
  const limit = await rateLimit(request, "facebook-draft", 20, 10 * 60 * 1000);
  if (!limit.allowed) return rateLimitResponse(limit, "Too many requests. Please wait.");
  const session = await getUserSession();
  const appUserId = session?.user?.id;
  if (!appUserId) return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  if (!process.env.GEMINI_API_KEY) return NextResponse.json({ error: "AI drafting is not configured. Add GEMINI_API_KEY." }, { status: 503 });
  if (!supabaseConfigured()) return NextResponse.json({ error: "Facebook storage is not configured." }, { status: 503 });

  try {
    const fbUserId = decrypt(request.cookies.get("jitu_fb_identity")?.value || "");
    const body = await request.json();
    const text = typeof body.text === "string" ? body.text.trim().slice(0, 3000) : "";
    const channel = body.channel === "comment" ? "Facebook comment" : "Messenger message";
    if (!text) return NextResponse.json({ error: "No customer message was provided." }, { status: 400 });
    const pageId = String(body.pageId || "");
    if (!pageId) return NextResponse.json({ error: "Choose a connected Page." }, { status: 400 });

    const owned = await supabaseFetch("facebook_connections?app_user_id=eq." + encodeURIComponent(appUserId) + "&fb_user_id=eq." + encodeURIComponent(fbUserId) + "&page_id=eq." + encodeURIComponent(pageId) + "&select=page_id&limit=1");
    if (!owned.ok || !(await owned.json()).length) return NextResponse.json({ error: "This Page is not connected to your JITU AI account." }, { status: 403 });

    const prompt = "You write helpful, natural customer-service replies for a small business in Bangladesh. Reply in the same language as the customer. Be concise, polite, and never invent prices, stock, delivery promises, or policies. If information is missing, ask a short clarifying question. This is a draft for human review only.\nChannel: " + channel + "\nCustomer text: " + text;
    const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";
    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
      body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }] }),
      cache: "no-store",
    });
    const data = await response.json();
    if (!response.ok) { console.error("Facebook draft Gemini error", response.status, data); return NextResponse.json({ error: "AI service could not create a draft." }, { status: 502 }); }
    const reply = (data?.candidates?.[0]?.content?.parts || []).map((p: { text?: string }) => p.text || "").join("").trim();
    if (!reply) return NextResponse.json({ error: "AI returned an empty draft." }, { status: 502 });
    return NextResponse.json({ draft: reply });
  } catch { return NextResponse.json({ error: "Please reconnect your Facebook account and try again." }, { status: 401 }); }
}
