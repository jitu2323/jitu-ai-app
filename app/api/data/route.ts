import { rateLimit } from "../../../lib/limit";
import { supabaseConfigured, supabaseFetch } from "../../../lib/supabase";

const KINDS = ["ledger", "orders", "shop", "products", "retail_workspace"];
const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const MAX_JSON = 20000;
const MAX_RETAIL_JSON = 500000;
const WINDOW = 10 * 60 * 1000;

function fail(message: string, status = 400) {
  return Response.json({ error: message }, { status });
}

async function userId(request: Request) {
  const raw = request.headers.get("cookie")?.split(";")
    .map((value) => value.trim())
    .find((value) => value.startsWith("jitu_auth_session="))
    ?.slice("jitu_auth_session=".length);
  if (!raw) return null;

  try {
    let session: { access_token?: string };
    try { session = JSON.parse(decodeURIComponent(raw)); }
    catch { session = JSON.parse(raw); }
    if (!session.access_token) return null;

    const base = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
    const response = await fetch(base + "/auth/v1/user", {
      headers: {
        apikey: process.env.SUPABASE_SECRET_KEY || "",
        Authorization: "Bearer " + session.access_token,
      },
      cache: "no-store",
    });
    if (!response.ok) return null;
    const user = await response.json();
    return typeof user.id === "string" ? user.id : null;
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const limit = await rateLimit(request, "data-read", 120, WINDOW);
  if (!limit.allowed) return fail(limit.reason === "unavailable" ? "Request protection is temporarily unavailable" : "Too many requests", limit.reason === "unavailable" ? 503 : 429);
  if (!supabaseConfigured()) return fail("Cloud storage is not set up", 503);
  const uid = await userId(request);
  if (!uid) return fail("Please log in first.", 401);

  const kind = new URL(request.url).searchParams.get("kind") ?? "";
  if (!KINDS.includes(kind)) return fail("Invalid kind");
  const response = await supabaseFetch(
    "records?user_id=eq." + uid + "&kind=eq." + kind + "&select=id,data,updated_at&order=updated_at.desc&limit=2000"
  );
  if (!response.ok) {
    console.error("Cloud read error:", response.status, await response.text());
    return fail("Cloud storage error", 502);
  }
  return Response.json({ items: await response.json() });
}

export async function PUT(request: Request) {
  const limit = await rateLimit(request, "data-write", 300, WINDOW);
  if (!limit.allowed) return fail(limit.reason === "unavailable" ? "Request protection is temporarily unavailable" : "Too many requests", limit.reason === "unavailable" ? 503 : 429);
  if (!supabaseConfigured()) return fail("Cloud storage is not set up", 503);
  const uid = await userId(request);
  if (!uid) return fail("Please log in first.", 401);

  let kind = "";
  let id = "";
  let data: unknown = null;
  try {
    const body = await request.json();
    kind = typeof body.kind === "string" ? body.kind : "";
    id = typeof body.id === "string" ? body.id : "";
    data = body.data;
  } catch {
    return fail("Invalid request");
  }
  if (!KINDS.includes(kind) || !ID_RE.test(id)) return fail("Invalid request");
  if (data === null || typeof data !== "object") return fail("Invalid data");
  const sizeLimit = kind === "retail_workspace" ? MAX_RETAIL_JSON : MAX_JSON;
  if (JSON.stringify(data).length > sizeLimit) return fail("Data is too large");

  const response = await supabaseFetch("records?on_conflict=user_id,kind,id", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify([{ user_id: uid, kind, id, data, updated_at: new Date().toISOString() }]),
  });
  if (!response.ok) {
    console.error("Cloud write error:", response.status, await response.text());
    return fail("Cloud storage error", 502);
  }
  return Response.json({ ok: true });
}

export async function DELETE(request: Request) {
  const limit = await rateLimit(request, "data-write", 300, WINDOW);
  if (!limit.allowed) return fail(limit.reason === "unavailable" ? "Request protection is temporarily unavailable" : "Too many requests", limit.reason === "unavailable" ? 503 : 429);
  if (!supabaseConfigured()) return fail("Cloud storage is not set up", 503);
  const uid = await userId(request);
  if (!uid) return fail("Please log in first.", 401);

  const params = new URL(request.url).searchParams;
  const kind = params.get("kind") ?? "";
  const id = params.get("id") ?? "";
  if (!KINDS.includes(kind) || !ID_RE.test(id)) return fail("Invalid request");

  const response = await supabaseFetch(
    "records?user_id=eq." + uid + "&kind=eq." + kind + "&id=eq." + id,
    { method: "DELETE", headers: { Prefer: "return=minimal" } }
  );
  if (!response.ok) {
    console.error("Cloud delete error:", response.status, await response.text());
    return fail("Cloud storage error", 502);
  }
  return Response.json({ ok: true });
}
