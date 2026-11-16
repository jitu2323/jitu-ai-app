import assert from "node:assert/strict";
import test from "node:test";
import { isSensitiveAutoReplyTopic, matchAutoReplyFaq } from "../lib/facebook-auto-reply.ts";

test("fails closed for sensitive English, Bangla and Banglish business questions", () => {
  const sensitiveMessages = [
    "How much is this?",
    "দাম কত?",
    "dam koto?",
    "delivery charge koto",
    "stock ache?",
    "refund chai",
    "আমার অর্ডার কোথায়?",
    "পণ্যটি কাজ করছে না",
    "issue hoyeche",
    "number den",
    "call koren please",
    "order pai nai",
  ];

  for (const message of sensitiveMessages) {
    assert.equal(isSensitiveAutoReplyTopic(message), true, message);
  }
});

test("keeps simple greetings eligible and blocks an overlapping greeting FAQ", () => {
  assert.equal(isSensitiveAutoReplyTopic("Hello, good morning"), false);

  const faqs = [{ id: "greeting", enabled: true, triggers: ["hello"], answer: "Hello! How can I help?" }];
  assert.equal(matchAutoReplyFaq("hello", faqs)?.id, "greeting");
  assert.equal(matchAutoReplyFaq("hello, dam koto?", faqs), null);
});
