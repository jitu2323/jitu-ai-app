import test from "node:test";
import assert from "node:assert/strict";
import { calculatePurchaseReceipt } from "../lib/retail-purchase.ts";

test("calculates stock received and rounds the receipt total to cents", () => {
  assert.deepEqual(calculatePurchaseReceipt(4, 3, 12.345), { stockAfter: 7, unitCost: 12.35, total: 37.05 });
});

test("rejects invalid quantities and unsafe stock totals", () => {
  assert.equal(calculatePurchaseReceipt(0, 0, 10), null);
  assert.equal(calculatePurchaseReceipt(0, 1.5, 10), null);
  assert.equal(calculatePurchaseReceipt(Number.MAX_SAFE_INTEGER, 1, 10), null);
});

test("rejects invalid stock and cost values", () => {
  assert.equal(calculatePurchaseReceipt(-1, 1, 10), null);
  assert.equal(calculatePurchaseReceipt(0, 1, -0.01), null);
  assert.equal(calculatePurchaseReceipt(0, 1, Number.POSITIVE_INFINITY), null);
});
