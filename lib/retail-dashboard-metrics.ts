export type RetailDashboardProduct = {
  stock?: unknown;
  reorder?: unknown;
  trackStock?: unknown;
};

export function countLowStockProducts(products: readonly RetailDashboardProduct[]): number {
  return products.filter((product) =>
    product.trackStock !== false &&
    typeof product.stock === "number" && Number.isFinite(product.stock) &&
    typeof product.reorder === "number" && Number.isFinite(product.reorder) &&
    product.stock <= product.reorder
  ).length;
}
