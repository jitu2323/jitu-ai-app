import { calculateTotalSupplierPayables } from "./retail-supplier-balances.ts";

export type BusinessRecord = Record<string, unknown>;

type MetricsInput = {
  products?: unknown;
  orders?: unknown;
  customers?: unknown;
  entries?: unknown;
  purchases?: unknown;
  now?: Date | string | number;
};

export function asBusinessRecords(value: unknown): BusinessRecord[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (item): item is BusinessRecord => item !== null && typeof item === "object" && !Array.isArray(item)
  );
}

function finiteAmount(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function dhakaDateKey(value: unknown, monthOnly = false) {
  if (typeof value !== "string" && !(value instanceof Date) && typeof value !== "number") return "";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    ...(monthOnly ? {} : { day: "2-digit" }),
    month: "2-digit",
  }).format(date);
}

function paidForOrder(order: BusinessRecord) {
  const total = Math.max(0, finiteAmount(order.total));
  if (typeof order.paidAmount === "number" && Number.isFinite(order.paidAmount)) {
    return Math.min(total, Math.max(0, order.paidAmount));
  }
  if (order.paymentStatus === "Unpaid" || order.paymentStatus === "Partial") return 0;
  return order.payment === "To collect" ? 0 : total;
}

function sumAmounts(records: BusinessRecord[], field: string, clampAtZero = false) {
  return records.reduce((sum, record) => {
    const amount = finiteAmount(record[field]);
    return sum + (clampAtZero ? Math.max(0, amount) : amount);
  }, 0);
}

export function calculateBusinessBrainMetrics(input: MetricsInput, now: Date | string | number = input.now ?? new Date()) {
  const products = asBusinessRecords(input.products);
  const orders = asBusinessRecords(input.orders);
  const customers = asBusinessRecords(input.customers);
  const entries = asBusinessRecords(input.entries);
  const purchases = asBusinessRecords(input.purchases);
  const pendingSupplierPayments = entries.filter((entry) => entry.type === "Supplier payment" && entry.status === "Pending");
  const today = dhakaDateKey(now);
  const currentMonth = dhakaDateKey(now, true);

  const deliveredOrders = orders.filter((order) => order.status === "Delivered");
  const salesToday = deliveredOrders.filter((order) => dhakaDateKey(order.createdAt) === today);
  const salesThisMonth = deliveredOrders.filter((order) => dhakaDateKey(order.createdAt, true) === currentMonth);
  const stockTrackedProducts = products.filter((product) => product.trackStock !== false);
  const lowStockProducts = stockTrackedProducts.filter((product) =>
    typeof product.stock === "number" && Number.isFinite(product.stock) &&
    typeof product.reorder === "number" && Number.isFinite(product.reorder) &&
    product.stock <= product.reorder
  );
  const deliveredLines = deliveredOrders.flatMap((order) => asBusinessRecords(order.lines));
  const knownCostLines = deliveredLines.filter((line) => finiteAmount(line.cost) > 0 && finiteAmount(line.qty) > 0);
  const unassignedDue = sumAmounts(entries.filter(
    (entry) => entry.type === "Due" && entry.status === "Approved" && !entry.customerId
  ), "amount");
  const unassignedOrderPayments = sumAmounts(entries.filter(
    (entry) => entry.type === "Income" && entry.status === "Approved" && entry.settlementFor === "order" && !entry.customerId
  ), "amount");
  const customerDues = customers.reduce((sum, customer) => sum + Math.max(0, finiteAmount(customer.due)), 0);
  const deliveredOrderBalance = deliveredOrders.reduce(
    (sum, order) => sum + Math.max(0, finiteAmount(order.total) - paidForOrder(order)),
    0
  );
  const approvedExpenses = entries.filter((entry) => entry.type === "Expense" && entry.status === "Approved");
  const approvedIncome = entries.filter((entry) => entry.type === "Income" && entry.status === "Approved");
  const pendingEntries = entries.filter((entry) => entry.status === "Pending");
  const sumPositiveOrders = (ordersToSum: BusinessRecord[]) => ordersToSum.reduce(
    (sum, order) => sum + Math.max(0, finiteAmount(order.total)),
    0
  );
  const sumEntriesForDate = (records: BusinessRecord[], monthOnly = false) => records
    .filter((entry) => dhakaDateKey(entry.createdAt, monthOnly) === (monthOnly ? currentMonth : today))
    .reduce((sum, entry) => sum + Math.max(0, finiteAmount(entry.amount)), 0);
  const sumPurchasesForDate = (records: BusinessRecord[], monthOnly = false) => records
    .filter((purchase) => dhakaDateKey(purchase.createdAt, monthOnly) === (monthOnly ? currentMonth : today))
    .reduce((sum, purchase) => sum + Math.max(0, finiteAmount(purchase.total)), 0);

  return {
    products,
    orders,
    customers,
    entries,
    purchases,
    today,
    currentMonth,
    deliveredOrders,
    salesToday,
    salesThisMonth,
    lowStockProducts,
    deliveredLines,
    knownCostLines,
    approvedExpenses,
    approvedIncome,
    pendingEntries,
    unitsOnHand: stockTrackedProducts.reduce((sum, product) => sum + Math.max(0, finiteAmount(product.stock)), 0),
    openOrderCount: orders.filter((order) => order.status !== "Delivered" && order.status !== "Cancelled").length,
    cancelledOrderCount: orders.filter((order) => order.status === "Cancelled").length,
    deliveredSalesForOrdersCreatedToday: sumPositiveOrders(salesToday),
    deliveredSalesForOrdersCreatedThisMonth: sumPositiveOrders(salesThisMonth),
    deliveredSalesAllTime: sumPositiveOrders(deliveredOrders),
    purchaseReceiptCount: purchases.length,
    purchaseReceiptsToday: purchases.filter((purchase) => dhakaDateKey(purchase.createdAt) === today).length,
    purchaseReceiptsThisMonth: purchases.filter((purchase) => dhakaDateKey(purchase.createdAt, true) === currentMonth).length,
    purchaseValueAllTime: purchases.reduce((sum, purchase) => sum + Math.max(0, finiteAmount(purchase.total)), 0),
    purchaseValueToday: sumPurchasesForDate(purchases),
    purchaseValueThisMonth: sumPurchasesForDate(purchases, true),
    recordedSupplierPayables: calculateTotalSupplierPayables(purchases, entries),
    pendingSupplierPaymentCount: pendingSupplierPayments.length,
    pendingSupplierPaymentAmount: sumAmounts(pendingSupplierPayments, "amount", true),
    estimatedGrossMarginWhereCostIsKnown: knownCostLines.reduce(
      (sum, line) => sum + (finiteAmount(line.price) - finiteAmount(line.cost)) * finiteAmount(line.qty),
      0
    ),
    deliveredOrdersWithUnknownCost: deliveredLines.length - knownCostLines.length,
    deliveredOrderBalanceOutstanding: deliveredOrderBalance,
    ordersNeedingCollection: deliveredOrders.filter(
      (order) => finiteAmount(order.total) - paidForOrder(order) > 0.005
    ).length,
    recordedDues: Math.max(0, customerDues + unassignedDue - unassignedOrderPayments),
    approvedExpenseTotal: sumAmounts(approvedExpenses, "amount", true),
    approvedExpensesToday: sumEntriesForDate(approvedExpenses),
    approvedExpensesThisMonth: sumEntriesForDate(approvedExpenses, true),
    approvedIncomeRecordsTotal: sumAmounts(approvedIncome, "amount", true),
    approvedIncomeRecordsToday: sumEntriesForDate(approvedIncome),
    approvedIncomeRecordsThisMonth: sumEntriesForDate(approvedIncome, true),
    pendingApprovalCount: pendingEntries.length,
    pendingApprovalAmount: sumAmounts(pendingEntries, "amount", true),
  };
}
