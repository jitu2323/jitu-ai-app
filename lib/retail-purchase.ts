export type PurchaseReceiptCalculation = { stockAfter: number; unitCost: number; total: number };

/** Validate and total a stock receipt before it is persisted to a retail workspace. */
export function calculatePurchaseReceipt(currentStock: number, quantity: number, unitCost: number): PurchaseReceiptCalculation | null {
  if (!Number.isSafeInteger(currentStock) || currentStock < 0) return null;
  if (!Number.isSafeInteger(quantity) || quantity <= 0) return null;
  if (!Number.isFinite(unitCost) || unitCost < 0) return null;

  const stockAfter = currentStock + quantity;
  const unitCostCents = Math.round((unitCost + Number.EPSILON) * 100);
  const totalCents = quantity * unitCostCents;
  if (!Number.isSafeInteger(stockAfter) || !Number.isSafeInteger(unitCostCents) || !Number.isSafeInteger(totalCents)) return null;

  return { stockAfter, unitCost: unitCostCents / 100, total: totalCents / 100 };
}
