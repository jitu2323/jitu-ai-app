import { createHmac } from "node:crypto";

const localHits = new Map<string, number[]>();
const RPC_TIMEOUT_MS = 3000;

export type RateLimitResult =
  | { allowed: true }
  | { allowed: false; reason: "limit" | "unavailable" };

function localRateLimit(request: Request, name: string, max: number, windowMs: number): RateLimitResult {
  const ip = clientAddress(request);
  const key = name + ":" + ip;
  const now = Date.now();
  const recent = (localHits.get(key) ?? []).filter((time) => now - time < windowMs);

  if (recent.length >= max) {
    localHits.set(key, recent);
    return { allowed: false, reason: "limit" };
  }

  recent.push(now);
  localHits.set(key, recent);

  if (localHits.size > 5000) {
    for (const [entry, timestamps] of localHits) {
      if (timestamps.every((time) => now - time >= windowMs)) localHits.delete(entry);
    }
  }

  return { allowed: true };
}

function clientAddress(request: Request) {
  // Vercel overwrites these headers at its edge. Prefer its proxy-safe variant.
  return request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim()
    || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || request.headers.get("x-real-ip")?.trim()
    || "local";
}

export async function rateLimit(
  request: Request,
  name: string,
  max: number,
  windowMs: number,
): Promise<RateLimitResult> {
  const supabaseUrl = (process.env.SUPABASE_URL ?? "").replace(/\/+$/, "");
  const secretKey = process.env.SUPABASE_SECRET_KEY ?? "";

  if (!supabaseUrl || !secretKey) {
    return process.env.NODE_ENV === "production"
      ? { allowed: false, reason: "unavailable" }
      : localRateLimit(request, name, max, windowMs);
  }

  const bucketHash = createHmac("sha256", secretKey)
    .update(name + ":" + clientAddress(request))
    .digest("hex");
  const headers: Record<string, string> = {
    apikey: secretKey,
    "Content-Type": "application/json",
  };
  if (secretKey.startsWith("eyJ")) headers.Authorization = "Bearer " + secretKey;

  try {
    const response = await fetch(supabaseUrl + "/rest/v1/rpc/consume_api_rate_limit", {
      method: "POST",
      headers,
      body: JSON.stringify({ p_bucket_hash: bucketHash, p_limit: max, p_window_ms: windowMs }),
      cache: "no-store",
      signal: AbortSignal.timeout(RPC_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error("Shared rate-limit request failed");

    const result: unknown = await response.json();
    const row = Array.isArray(result) ? result[0] : result;
    if (!row || typeof row !== "object" || typeof (row as { allowed?: unknown }).allowed !== "boolean") {
      throw new Error("Shared rate-limit response was invalid");
    }
    return (row as { allowed: boolean }).allowed
      ? { allowed: true }
      : { allowed: false, reason: "limit" };
  } catch {
    // Production fails closed if the shared store is unavailable. Local development
    // remains usable before its migration is applied.
    return process.env.NODE_ENV === "production"
      ? { allowed: false, reason: "unavailable" }
      : localRateLimit(request, name, max, windowMs);
  }
}

export function rateLimitResponse(result: Exclude<RateLimitResult, { allowed: true }>, message = "Too many requests. Please wait and try again.") {
  return Response.json(
    { error: result.reason === "unavailable" ? "Request protection is temporarily unavailable. Please try again." : message },
    { status: result.reason === "unavailable" ? 503 : 429 },
  );
}
