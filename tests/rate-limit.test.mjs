import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";
import { rateLimit, rateLimitResponse } from "../lib/limit.ts";

function preserveEnv(run) {
  const previous = {
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
    NODE_ENV: process.env.NODE_ENV,
  };
  return Promise.resolve().then(run).finally(() => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
}

test("uses the shared atomic limiter and sends only an HMACed client address", async () => {
  await preserveEnv(async () => {
    process.env.SUPABASE_URL = "https://rate-limit-test.supabase.co/";
    process.env.SUPABASE_SECRET_KEY = "test-server-secret";
    const originalFetch = globalThis.fetch;
    let calledUrl = "";
    let calledBody = "";
    globalThis.fetch = async (url, init) => {
      calledUrl = String(url);
      calledBody = String(init?.body);
      return Response.json([{ allowed: true, remaining: 2, reset_at: "2026-11-13T00:00:00Z" }]);
    };

    try {
      const result = await rateLimit(
        new Request("https://jituai.host/api/chat", { headers: { "x-vercel-forwarded-for": "203.0.113.8" } }),
        "chat-test",
        3,
        60_000,
      );
      const payload = JSON.parse(calledBody);
      const expectedHash = createHmac("sha256", process.env.SUPABASE_SECRET_KEY)
        .update("chat-test:203.0.113.8")
        .digest("hex");

      assert.deepEqual(result, { allowed: true });
      assert.equal(calledUrl, "https://rate-limit-test.supabase.co/rest/v1/rpc/consume_api_rate_limit");
      assert.equal(payload.p_bucket_hash, expectedHash);
      assert.equal(payload.p_limit, 3);
      assert.equal(payload.p_window_ms, 60_000);
      assert.equal(calledBody.includes("203.0.113.8"), false);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

test("fails closed in production and returns 503 when the shared store is unavailable", async () => {
  await preserveEnv(async () => {
    process.env.SUPABASE_URL = "https://rate-limit-test.supabase.co";
    process.env.SUPABASE_SECRET_KEY = "test-server-secret";
    process.env.NODE_ENV = "production";
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => new Response("unavailable", { status: 503 });

    try {
      const result = await rateLimit(new Request("https://jituai.host"), "unavailable-test", 1, 60_000);
      assert.deepEqual(result, { allowed: false, reason: "unavailable" });
      assert.equal(rateLimitResponse(result).status, 503);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

test("enforces limits in local development when Supabase is not configured", async () => {
  await preserveEnv(async () => {
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SECRET_KEY;
    process.env.NODE_ENV = "development";
    const request = new Request("http://localhost/api/test", { headers: { "x-forwarded-for": "192.0.2.6" } });
    assert.deepEqual(await rateLimit(request, "local-limit-test", 1, 60_000), { allowed: true });
    assert.deepEqual(await rateLimit(request, "local-limit-test", 1, 60_000), { allowed: false, reason: "limit" });
  });
});
