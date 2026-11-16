import assert from "node:assert/strict";
import test from "node:test";
import { asBusinessRecords, calculateBusinessBrainMetrics } from "../lib/business-brain-metrics.ts";

test("groups delivered sales and bookkeeping by the Bangladesh business date", () => {
  const metrics = calculateBusinessBrainMetrics({
    products: [
      { id: "p1", stock: 0, reorder: 5 },
      { id: "p2", stock: 12, reorder: 5 },
      { id: "digital", trackStock: false, stock: 0, reorder: 5 },
    ],
    orders: [
      { id: "today", status: "Delivered", total: 100, paymentStatus: "Unpaid", createdAt: "2026-11-10T18:30:00.000Z", lines: [{ price: 60, cost: 40, qty: 1 }] },
      { id: "yesterday", status: "Delivered", total: 70, paymentStatus: "Partial", paidAmount: 20, createdAt: "2026-11-10T17:59:59.000Z", lines: [{ price: 70, cost: 0, qty: 1 }] },
      { id: "not-delivered", status: "New", total: 999, createdAt: "2026-11-10T18:45:00.000Z", lines: [{ price: 500, cost: 100, qty: 2 }] },
    ],
    entries: [
      { type: "Expense", status: "Approved", amount: 15, createdAt: "2026-11-10T18:35:00.000Z" },
      { type: "Income", status: "Approved", amount: 25, createdAt: "2026-11-10T18:36:00.000Z" },
      { type: "Expense", status: "Pending", amount: 40, createdAt: "2026-11-10T18:37:00.000Z" },
      { type: "Supplier balance", supplierId: "supplier-1", status: "Approved", amount: 200 },
      { type: "Supplier payment", supplierId: "supplier-1", status: "Approved", amount: 25 },
      { type: "Supplier payment", supplierId: "supplier-1", status: "Pending", amount: 10 },
    ],
    purchases: [
      { supplierId: "supplier-1", total: 30, createdAt: "2026-11-10T18:50:00.000Z" },
      { supplierId: "supplier-1", total: 20, createdAt: "2026-11-10T17:59:59.000Z" },
    ],
  }, "2026-11-10T19:00:00.000Z");

  assert.equal(metrics.today, "2026-11-11");
  assert.equal(metrics.currentMonth, "2026-11");
  assert.equal(metrics.deliveredSalesForOrdersCreatedToday, 100);
  assert.equal(metrics.deliveredSalesForOrdersCreatedThisMonth, 170);
  assert.equal(metrics.deliveredSalesAllTime, 170);
  assert.equal(metrics.deliveredOrders.length, 2);
  assert.equal(metrics.lowStockProducts.length, 1);
  assert.equal(metrics.unitsOnHand, 12);
  assert.equal(metrics.estimatedGrossMarginWhereCostIsKnown, 20);
  assert.equal(metrics.deliveredOrdersWithUnknownCost, 1);
  assert.equal(metrics.deliveredOrderBalanceOutstanding, 150);
  assert.equal(metrics.ordersNeedingCollection, 2);
  assert.equal(metrics.approvedExpenseTotal, 15);
  assert.equal(metrics.approvedExpensesToday, 15);
  assert.equal(metrics.approvedIncomeRecordsToday, 25);
  assert.equal(metrics.pendingApprovalCount, 2);
  assert.equal(metrics.pendingApprovalAmount, 50);
  assert.equal(metrics.purchaseReceiptCount, 2);
  assert.equal(metrics.purchaseReceiptsToday, 1);
  assert.equal(metrics.purchaseReceiptsThisMonth, 2);
  assert.equal(metrics.purchaseValueAllTime, 50);
  assert.equal(metrics.purchaseValueToday, 30);
  assert.equal(metrics.purchaseValueThisMonth, 50);
  assert.equal(metrics.recordedSupplierPayables, 225);
  assert.equal(metrics.pendingSupplierPaymentCount, 1);
  assert.equal(metrics.pendingSupplierPaymentAmount, 10);
});

test("keeps recorded customer dues separate from settled order payments", () => {
  const metrics = calculateBusinessBrainMetrics({
    customers: [{ due: 40 }, { due: -9 }],
    entries: [
      { type: "Due", status: "Approved", amount: 25 },
      { type: "Due", status: "Pending", amount: 500 },
      { type: "Income", status: "Approved", settlementFor: "order", amount: 10 },
      { type: "Income", status: "Approved", amount: 300 },
    ],
  }, "2026-11-10T19:00:00.000Z");

  assert.equal(metrics.recordedDues, 55);
  assert.equal(metrics.approvedIncomeRecordsTotal, 310);
});

test("normalizes malformed collection shapes and numeric values without throwing", () => {
  assert.deepEqual(asBusinessRecords(null), []);
  assert.deepEqual(asBusinessRecords([null, "bad", 3, [], { id: "valid" }]), [{ id: "valid" }]);

  const metrics = calculateBusinessBrainMetrics({
    orders: [null, { status: "Delivered", total: Number.NaN, createdAt: "invalid-date", lines: [null, "bad"] }],
    products: [null, { stock: "unknown", reorder: 4 }],
    customers: [null, { due: Number.POSITIVE_INFINITY }],
    entries: [null, { type: "Expense", status: "Approved", amount: Number.NaN, createdAt: "invalid-date" }],
    purchases: [null, { total: "unknown", createdAt: "invalid-date" }],
  }, "invalid-now");

  assert.equal(metrics.today, "");
  assert.equal(metrics.deliveredSalesAllTime, 0);
  assert.equal(metrics.deliveredOrderBalanceOutstanding, 0);
  assert.equal(metrics.unitsOnHand, 0);
  assert.equal(metrics.recordedDues, 0);
  assert.equal(metrics.approvedExpenseTotal, 0);
  assert.equal(metrics.purchaseReceiptCount, 1);
  assert.equal(metrics.purchaseValueAllTime, 0);
  assert.equal(metrics.purchaseValueToday, 0);
  assert.equal(metrics.lowStockProducts.length, 0);
});
