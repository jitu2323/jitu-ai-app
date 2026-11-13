import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";
import { canPerformFacebookAction } from "../lib/facebook-permissions.ts";
import { graph } from "../lib/facebook.ts";

test("Page comment moderation requires a moderation or management Page task", () => {
  for (const action of ["reply_comment", "hide_comment", "delete_comment"]) {
    assert.equal(canPerformFacebookAction(action, ["MODERATE"]), true);
    assert.equal(canPerformFacebookAction(action, ["MESSAGING"]), false);
  }
  assert.equal(canPerformFacebookAction("delete_comment", ["PROFILE_PLUS_MODERATE"]), true);
});

test("Messenger replies require a messaging or management Page task", () => {
  assert.equal(canPerformFacebookAction("send_message", ["MESSAGING"]), true);
  assert.equal(canPerformFacebookAction("send_message", ["PAGES_MESSAGING"]), true);
  assert.equal(canPerformFacebookAction("send_message", ["MODERATE"]), false);
  assert.equal(canPerformFacebookAction("reply_comment", ["MANAGE"]), true);
});

test("fails closed when the stored Facebook Page tasks are missing or malformed", () => {
  assert.equal(canPerformFacebookAction("send_message", null), false);
  assert.equal(canPerformFacebookAction("hide_comment", "MODERATE"), false);
  assert.equal(canPerformFacebookAction("hide_comment", ["MODERATE", 1]), false);
});

test("uses the current Graph API version and signs server requests with appsecret_proof", async () => {
  const previousSecret = process.env.META_APP_SECRET;
  const originalFetch = globalThis.fetch;
  process.env.META_APP_SECRET = "test-meta-app-secret";
  let capturedUrl = "";
  let capturedMethod = "";
  globalThis.fetch = async (url, init) => {
    capturedUrl = String(url);
    capturedMethod = String(init?.method || "GET");
    return Response.json({ success: true });
  };

  try {
    await graph("/123/messages", "test-page-token", { method: "POST" });
    const url = new URL(capturedUrl);
    assert.equal(url.origin, "https://graph.facebook.com");
    assert.equal(url.pathname, "/v27.0/123/messages");
    assert.equal(url.searchParams.get("access_token"), "test-page-token");
    assert.equal(
      url.searchParams.get("appsecret_proof"),
      createHmac("sha256", "test-meta-app-secret").update("test-page-token").digest("hex"),
    );
    assert.equal(capturedMethod, "POST");
  } finally {
    globalThis.fetch = originalFetch;
    if (previousSecret === undefined) delete process.env.META_APP_SECRET;
    else process.env.META_APP_SECRET = previousSecret;
  }
});
