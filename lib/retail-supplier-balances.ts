type PurchaseRecord = { supplierId?: unknown; total?: unknown };
type LedgerEntry = { supplierId?: unknown; type?: unknown; status?: unknown; amount?: unknown };

function recordList<T>(value: unknown): T[] {
  return Array.isArray(value) ? value.filter((item): item is T => item !== null && typeof item === "object" && !Array.isArray(item)) : [];
}

function positiveCents(value: unknown) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return 0;
  const cents = Math.round(value * 100);
  return Number.isSafeInteger(cents) ? cents : 0;
}

function sumCents(values: number[]) {
  let total = 0;
  for (const value of values) {
    const next = total + value;
    if (Number.isSafeInteger(next)) total = next;
  }
  return total;
}

function supplierBalanceCents(supplierId: string, purchases: unknown, entries: unknown) {
  if (!supplierId) return 0;
  const receiptCents = sumCents(recordList<PurchaseRecord>(purchases)
    .filter((purchase) => purchase.supplierId === supplierId)
    .map((purchase) => positiveCents(purchase.total)));
  const supplierEntries = recordList<LedgerEntry>(entries).filter((entry) => entry.supplierId === supplierId && entry.status === "Approved");
  const openingCents = sumCents(supplierEntries.filter((entry) => entry.type === "Supplier balance").map((entry) => positiveCents(entry.amount)));
  const paidCents = sumCents(supplierEntries.filter((entry) => entry.type === "Supplier payment").map((entry) => positiveCents(entry.amount)));
  return receiptCents + openingCents - paidCents;
}

/** Positive values are recorded supplier payables; negative values are supplier credit. */
export function calculateSupplierBalance(supplierId: string, purchases: unknown, entries: unknown) {
  return supplierBalanceCents(supplierId, purchases, entries) / 100;
}

/** Reserve pending payment records so a user cannot queue more payments than the recorded balance. */
export function calculateAvailableSupplierPayment(supplierId: string, purchases: unknown, entries: unknown) {
  const balance = Math.max(0, supplierBalanceCents(supplierId, purchases, entries));
  const pending = sumCents(recordList<LedgerEntry>(entries)
    .filter((entry) => entry.supplierId === supplierId && entry.type === "Supplier payment" && entry.status === "Pending")
    .map((entry) => positiveCents(entry.amount)));
  return Math.max(0, balance - pending) / 100;
}

/** Return the rounded amount only when the requested, already-sent payment fits the remaining recorded balance. */
export function validateSupplierPayment(supplierId: string, amount: number, purchases: unknown, entries: unknown) {
  const requested = positiveCents(amount);
  if (!supplierId || requested <= 0 || amount <= 0) return null;
  const available = positiveCents(calculateAvailableSupplierPayment(supplierId, purchases, entries));
  return requested <= available ? requested / 100 : null;
}

export function calculateTotalSupplierPayables(purchases: unknown, entries: unknown) {
  const supplierIds = new Set<string>();
  for (const purchase of recordList<PurchaseRecord>(purchases)) {
    if (typeof purchase.supplierId === "string" && purchase.supplierId) supplierIds.add(purchase.supplierId);
  }
  for (const entry of recordList<LedgerEntry>(entries)) {
    if ((entry.type === "Supplier balance" || entry.type === "Supplier payment") && typeof entry.supplierId === "string" && entry.supplierId) {
      supplierIds.add(entry.supplierId);
    }
  }
  return [...supplierIds].reduce((total, supplierId) => total + Math.max(0, calculateSupplierBalance(supplierId, purchases, entries)), 0);
}
