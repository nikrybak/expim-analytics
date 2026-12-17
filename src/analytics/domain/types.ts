export type Marketplace = "ozon" | "wb";

export type Product = {
  readonly id: number;
  readonly sku: string;
  readonly name: string;
};

export type Receipt = {
  readonly id: number;
  readonly productId: number;
  readonly date: string;
  readonly quantity: number;
  readonly unitCost: number;
};

export type SaleExpenses = {
  readonly commission: number;
  readonly logistics: number;
  readonly ads: number;
};

export type Sale = {
  readonly id: number;
  readonly productId: number;
  readonly marketplace: Marketplace;
  readonly date: string;
  readonly quantity: number;
  readonly unitPrice: number;
  readonly expenses: SaleExpenses;
};

export type FifoAllocation = {
  readonly saleId: number;
  readonly receiptId: number;
  readonly receiptDate: string;
  readonly quantity: number;
  readonly unitCost: number;
  readonly totalCost: number;
};

export type InventoryLot = {
  readonly receiptId: number;
  readonly productId: number;
  readonly date: string;
  readonly initialQuantity: number;
  readonly remainingQuantity: number;
  readonly unitCost: number;
  readonly remainingValue: number;
};

export type FifoResult = {
  readonly allocations: readonly FifoAllocation[];
  readonly lots: readonly InventoryLot[];
};

export type PeriodFilter = {
  readonly from?: string;
  readonly to?: string;
};

export type NewReceiptInput = {
  readonly productId: number;
  readonly date: string;
  readonly quantity: number;
  readonly unitCost: number;
};

export type NewSaleInput = {
  readonly productId: number;
  readonly marketplace: Marketplace;
  readonly date: string;
  readonly quantity: number;
  readonly unitPrice: number;
  readonly expenses: SaleExpenses;
};

export type FinancialMetrics = {
  readonly revenue: number;
  readonly cogs: number;
  readonly commission: number;
  readonly logistics: number;
  readonly ads: number;
  readonly totalExpenses: number;
  readonly profit: number;
  readonly marginPct: number;
};

export type SaleDetail = FinancialMetrics & {
  readonly id: number;
  readonly date: string;
  readonly marketplace: Marketplace;
  readonly productId: number;
  readonly productName: string;
  readonly quantity: number;
  readonly unitPrice: number;
  readonly allocations: readonly FifoAllocation[];
};

export type ReceiptDetail = Receipt & {
  readonly productName: string;
  readonly totalCost: number;
  readonly remainingQuantity: number;
  readonly remainingValue: number;
};

export type ProductBreakdown = FinancialMetrics & {
  readonly productId: number;
  readonly productName: string;
  readonly soldQuantity: number;
};

export type MarketplaceBreakdown = FinancialMetrics & {
  readonly marketplace: Marketplace;
  readonly soldQuantity: number;
};

export type InventorySummary = {
  readonly productId: number;
  readonly productName: string;
  readonly quantity: number;
  readonly value: number;
  readonly averageCost: number;
  readonly lots: readonly InventoryLot[];
};

export type AnalyticsReport = {
  readonly period: { readonly from: string | null; readonly to: string | null };
  readonly products: readonly Product[];
  readonly summary: FinancialMetrics & {
    readonly inventoryQuantity: number;
    readonly inventoryValue: number;
  };
  readonly byProduct: readonly ProductBreakdown[];
  readonly byMarketplace: readonly MarketplaceBreakdown[];
  readonly inventory: readonly InventorySummary[];
  readonly sales: readonly SaleDetail[];
  readonly receipts: readonly ReceiptDetail[];
};
