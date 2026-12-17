import type { Marketplace, SaleExpenses } from "../domain/index.ts";

export type SeedProduct = {
  readonly sku: string;
  readonly name: string;
  readonly listings: readonly { readonly marketplace: Marketplace; readonly externalId: string }[];
};

export type SeedReceipt = {
  readonly sku: string;
  readonly date: string;
  readonly quantity: number;
  readonly unitCost: number;
};

export type SeedSale = {
  readonly sku: string;
  readonly marketplace: Marketplace;
  readonly date: string;
  readonly quantity: number;
  readonly unitPrice: number;
  readonly expenses: SaleExpenses;
};

export const EXPIM_SEED_PRODUCTS: readonly SeedProduct[] = [
  {
    sku: "SKU-A",
    name: "Товар А",
    listings: [
      { marketplace: "ozon", externalId: "OZON-1001" },
      { marketplace: "wb", externalId: "WB-2001" },
    ],
  },
  {
    sku: "SKU-B",
    name: "Товар Б",
    listings: [
      { marketplace: "ozon", externalId: "OZON-1002" },
      { marketplace: "wb", externalId: "WB-2002" },
    ],
  },
];

export const EXPIM_SEED_RECEIPTS: readonly SeedReceipt[] = [
  { sku: "SKU-A", date: "2025-12-01", quantity: 1, unitCost: 800 },
  { sku: "SKU-A", date: "2025-12-03", quantity: 3, unitCost: 1000 },
  { sku: "SKU-B", date: "2025-12-04", quantity: 5, unitCost: 600 },
];

export const EXPIM_SEED_SALES: readonly SeedSale[] = [
  {
    sku: "SKU-A",
    marketplace: "ozon",
    date: "2025-12-05",
    quantity: 2,
    unitPrice: 1500,
    expenses: { commission: 300, logistics: 100, ads: 150 },
  },
  {
    sku: "SKU-A",
    marketplace: "wb",
    date: "2025-12-06",
    quantity: 1,
    unitPrice: 1500,
    expenses: { commission: 150, logistics: 50, ads: 100 },
  },
  {
    sku: "SKU-B",
    marketplace: "ozon",
    date: "2025-12-07",
    quantity: 2,
    unitPrice: 1200,
    expenses: { commission: 240, logistics: 120, ads: 80 },
  },
];
