import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateAvailableSupplierPayment,
  calculateSupplierBalance,
  calculateTotalSupplierPayables,
  validateSupplierPayment,
} from "../lib/retail-supplier-balances.ts";

test("calculates recorded supplier balance from approved opening balance, receipts and payments", () => {
  const purchases = [
    { supplierId: "s1", total: 40.25 },
    { supplierId: "s1", total: 59.75 },
    { supplierId: "s2", total: 500 },
  ];
  const entries = [
    { supplierId: "s1", type: "Supplier balance", amount: 100, status: "Approved" },
    { supplierId: "s1", type: "Supplier payment", amount: 25, status: "Approved" },
    { supplierId: "s1", type: "Supplier payment", amount: 15, status: "Pending" },
    { supplierId: "s2", type: "Supplier payment", amount: 600, status: "Approved" },
  ];

  assert.equal(calculateSupplierBalance("s1", purchases, entries), 175);
  assert.equal(calculateSupplierBalance("s2", purchases, entries), -100);
  assert.equal(calculateTotalSupplierPayables(purchases, entries), 175);
});

test("pending payments reserve the remaining payable without changing the approved balance", () => {
  const purchases = [{ supplierId: "s1", total: 100 }];
  const entries = [{ supplierId: "s1", type: "Supplier payment", amount: 20, status: "Pending" }];

  assert.equal(calculateSupplierBalance("s1", purchases, entries), 100);
  assert.equal(calculateAvailableSupplierPayment("s1", purchases, entries), 80);
  assert.equal(validateSupplierPayment("s1", 80, purchases, entries), 80);
  assert.equal(validateSupplierPayment("s1", 80.01, purchases, entries), null);
});

test("rejects non-positive, non-finite and untracked supplier payments", () => {
  const purchases = [{ supplierId: "s1", total: 100 }];
  assert.equal(validateSupplierPayment("s1", 0, purchases, []), null);
  assert.equal(validateSupplierPayment("s1", -1, purchases, []), null);
  assert.equal(validateSupplierPayment("s1", Number.NaN, purchases, []), null);
  assert.equal(validateSupplierPayment("unknown", 1, purchases, []), null);
});

test("ignores malformed records and legacy receipts without a supplier id", () => {
  const purchases = [null, { total: 20 }, { supplierId: "s1", total: Number.POSITIVE_INFINITY }];
  const entries = [null, { supplierId: "s1", type: "Supplier payment", amount: -5, status: "Approved" }];
  assert.equal(calculateSupplierBalance("s1", purchases, entries), 0);
  assert.equal(calculateTotalSupplierPayables(purchases, entries), 0);
});
