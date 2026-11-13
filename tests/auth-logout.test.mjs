import assert from "node:assert/strict";
import test from "node:test";
import { readAuthSession, revokeCurrentSession } from "../lib/auth-logout.ts";

function withAuthConfig(run) {
  const previousUrl = process.env.SUPABASE_URL;
  const previousKey = process.env.SUPABASE_ANON_KEY;
  process.env.SUPABASE_URL = "https://auth-test.supabase.co";
  process.env.SUPABASE_ANON_KEY = "test-anon-key";
  return Promise.resolve()
    .then(run)
    .finally(() => {
      if (previousUrl === undefined) delete process.env.SUPABASE_URL;
      else process.env.SUPABASE_URL = previousUrl;
      if (previousKey === undefined) delete process.env.SUPABASE_ANON_KEY;
      else process.env.SUPABASE_ANON_KEY = previousKey;
    });
}

test("reads the app session cookie without exposing malformed cookie data", () => {
  const cookie = encodeURIComponent(JSON.stringify({ access_token: "unit-test-access-token" }));
  assert.deepEqual(readAuthSession(`theme=dark; jitu_auth_session=${cookie}`), {
    access_token: "unit-test-access-token",
  });
  assert.equal(readAuthSession("jitu_auth_session=not-json"), null);
  assert.equal(readAuthSession(null), null);
});

test("revokes only the current Supabase session", async () => {
  await withAuthConfig(async () => {
    const originalFetch = globalThis.fetch;
    let capturedUrl = "";
    let capturedOptions;
    globalThis.fetch = async (url, options) => {
      capturedUrl = String(url);
      capturedOptions = options;
      return new Response(null, { status: 204 });
    };

    try {
      await revokeCurrentSession({ access_token: "unit-test-access-token" });
      assert.equal(capturedUrl, "https://auth-test.supabase.co/auth/v1/logout?scope=local");
      assert.equal(capturedOptions.method, "POST");
      assert.equal(capturedOptions.headers.Authorization, "Bearer unit-test-access-token");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

test("refreshes an expired access token before revocation and tolerates network failure", async () => {
  await withAuthConfig(async () => {
    const originalFetch = globalThis.fetch;
    const calls = [];
    globalThis.fetch = async (url, options) => {
      calls.push({ url: String(url), options });
      if (calls.length === 1) return new Response(null, { status: 401 });
      if (calls.length === 2) return Response.json({ access_token: "rotated-test-access-token" });
      throw new Error("simulated network failure");
    };

    try {
      await revokeCurrentSession({
        access_token: "expired-test-access-token",
        refresh_token: "active-test-refresh-token",
      });
      assert.equal(calls.length, 3);
      assert.match(calls[1].url, /\/auth\/v1\/token\?grant_type=refresh_token$/);
      assert.deepEqual(JSON.parse(calls[1].options.body), { refresh_token: "active-test-refresh-token" });
      assert.equal(calls[2].options.headers.Authorization, "Bearer rotated-test-access-token");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
