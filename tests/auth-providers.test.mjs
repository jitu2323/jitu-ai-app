import assert from "node:assert/strict";
import test from "node:test";
import { parseAuthProviderFlags } from "../lib/auth-providers.ts";

test("reads only explicitly enabled external providers", () => {
  assert.deepEqual(
    parseAuthProviderFlags({ external: { google: true, github: false, facebook: "true", apple: true } }),
    { google: true, github: false, facebook: false },
  );
});

test("fails closed when Supabase Auth settings have no external provider map", () => {
  assert.equal(parseAuthProviderFlags(null), null);
  assert.equal(parseAuthProviderFlags({}), null);
  assert.equal(parseAuthProviderFlags({ external: [] }), null);
});
