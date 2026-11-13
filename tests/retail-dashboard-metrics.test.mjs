import assert from "node:assert/strict";
import test from "node:test";
import { countLowStockProducts } from "../lib/retail-dashboard-metrics.ts";

test("counts stock-tracked products at or below their reorder point", () => {
  assert.equal(countLowStockProducts([
    { stock: 2, reorder: 3 },
    { stock: 3, reorder: 3, trackStock: true },
    { stock: 5, reorder: 3 },
  ]), 2);
});

test("does not report unlimited digital products as low stock", () => {
  assert.equal(countLowStockProducts([
    { stock: 0, reorder: 0, trackStock: false },
    { stock: 1, reorder: 5, trackStock: false },
  ]), 0);
});

test("ignores malformed stock values", () => {
  assert.equal(countLowStockProducts([
    { stock: Number.NaN, reorder: 2 },
    { stock: 1, reorder: Number.POSITIVE_INFINITY },
  ]), 0);
});
