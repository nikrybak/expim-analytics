import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";

import {
  computeMetrics,
  roundMoney,
  type FifoAllocation,
  type Marketplace,
  type MarketplaceBreakdown,
  type NewReceiptInput,
  type NewSaleInput,
  type PeriodFilter,
  type Product,
  type ProductBreakdown,
  type Receipt,
  type Sale,
} from "../domain/index.ts";
import {
  ANALYTICS_SCHEMA_SQL,
  INVENTORY_VALUATION_SQL,
  REPORT_BY_MARKETPLACE_SQL,
  REPORT_BY_PRODUCT_SQL,
} from "./schema.ts";
import { EXPIM_SEED_PRODUCTS, EXPIM_SEED_RECEIPTS, EXPIM_SEED_SALES } from "./seed.ts";

export type InventoryValuationRow = {
  readonly productId: number;
  readonly productName: string;
  readonly remainingQuantity: number;
  readonly remainingValue: number;
};

export interface AnalyticsRepository {
  listProducts(): Product[];
  listReceipts(): Receipt[];
  listSales(): Sale[];
  insertReceipt(input: NewReceiptInput): number;
  insertSale(input: NewSaleInput): number;
  replaceAllocations(allocations: readonly FifoAllocation[]): void;
  queryProductBreakdown(filter: PeriodFilter): ProductBreakdown[];
  queryMarketplaceBreakdown(filter: PeriodFilter): MarketplaceBreakdown[];
  queryInventoryValuation(asOfDate: string | null): InventoryValuationRow[];
  resetDemoData(): void;
  runInTransaction<T>(action: () => T): T;
  close(): void;
}

type ProductRow = { id: number; sku: string; name: string };
type ReceiptRow = { id: number; product_id: number; receipt_date: string; quantity: number; unit_cost: number };
type SaleRow = {
  id: number;
  product_id: number;
  marketplace: Marketplace;
  sale_date: string;
  quantity: number;
  unit_price: number;
  commission: number;
  logistics: number;
  ads: number;
};
type ProductBreakdownRow = {
  product_id: number;
  product_name: string;
  sold_quantity: number;
  revenue: number;
  cogs: number;
  commission: number;
  logistics: number;
  ads: number;
};
type MarketplaceBreakdownRow = {
  marketplace: Marketplace;
  sold_quantity: number;
  revenue: number;
  cogs: number;
  commission: number;
  logistics: number;
  ads: number;
};
type InventoryRow = {
  product_id: number;
  product_name: string;
  remaining_qty: number;
  remaining_value: number;
};

export class SqliteAnalyticsRepository implements AnalyticsRepository {
  readonly #db: DatabaseSync;

  constructor(dbPath = ":memory:") {
    if (dbPath !== ":memory:") {
      mkdirSync(dirname(dbPath), { recursive: true });
    }
    this.#db = new DatabaseSync(dbPath);
    this.#db.exec(ANALYTICS_SCHEMA_SQL);
    const countRow = this.#db.prepare("SELECT COUNT(*) AS total FROM products").get() as { total: number };
    if (countRow.total === 0) {
      this.#seedData();
    }
  }

  runInTransaction<T>(action: () => T): T {
    this.#db.exec("BEGIN");
    try {
      const result = action();
      this.#db.exec("COMMIT");
      return result;
    } catch (error) {
      this.#db.exec("ROLLBACK");
      throw error;
    }
  }

  listProducts(): Product[] {
    const rows = this.#db.prepare("SELECT id, sku, name FROM products ORDER BY id ASC").all() as ProductRow[];
    return rows.map((row) => ({ id: row.id, sku: row.sku, name: row.name }));
  }

  listReceipts(): Receipt[] {
    const rows = this.#db
      .prepare(
        "SELECT id, product_id, receipt_date, quantity, unit_cost FROM receipts ORDER BY receipt_date ASC, id ASC",
      )
      .all() as ReceiptRow[];
    return rows.map((row) => ({
      id: row.id,
      productId: row.product_id,
      date: row.receipt_date,
      quantity: row.quantity,
      unitCost: row.unit_cost,
    }));
  }

  listSales(): Sale[] {
    const rows = this.#db
      .prepare(
        `SELECT s.id, s.product_id, s.marketplace, s.sale_date, s.quantity, s.unit_price,
                COALESCE(e.commission, 0) AS commission,
                COALESCE(e.logistics, 0) AS logistics,
                COALESCE(e.ads, 0) AS ads
         FROM sales s
         LEFT JOIN sale_expenses e ON e.sale_id = s.id
         ORDER BY s.sale_date ASC, s.id ASC`,
      )
      .all() as SaleRow[];
    return rows.map((row) => ({
      id: row.id,
      productId: row.product_id,
      marketplace: row.marketplace,
      date: row.sale_date,
      quantity: row.quantity,
      unitPrice: row.unit_price,
      expenses: {
        commission: row.commission,
        logistics: row.logistics,
        ads: row.ads,
      },
    }));
  }

  insertReceipt(input: NewReceiptInput): number {
    const result = this.#db
      .prepare("INSERT INTO receipts (product_id, receipt_date, quantity, unit_cost) VALUES (?, ?, ?, ?)")
      .run(input.productId, input.date, input.quantity, input.unitCost);
    return Number(result.lastInsertRowid);
  }

  insertSale(input: NewSaleInput): number {
    const result = this.#db
      .prepare("INSERT INTO sales (product_id, marketplace, sale_date, quantity, unit_price) VALUES (?, ?, ?, ?, ?)")
      .run(input.productId, input.marketplace, input.date, input.quantity, input.unitPrice);
    const saleId = Number(result.lastInsertRowid);
    this.#db
      .prepare("INSERT INTO sale_expenses (sale_id, commission, logistics, ads) VALUES (?, ?, ?, ?)")
      .run(saleId, input.expenses.commission, input.expenses.logistics, input.expenses.ads);
    return saleId;
  }

  replaceAllocations(allocations: readonly FifoAllocation[]): void {
    this.#db.exec("DELETE FROM fifo_allocations");
    const insert = this.#db.prepare(
      "INSERT INTO fifo_allocations (sale_id, receipt_id, quantity, unit_cost, total_cost) VALUES (?, ?, ?, ?, ?)",
    );
    for (const allocation of allocations) {
      insert.run(
        allocation.saleId,
        allocation.receiptId,
        allocation.quantity,
        allocation.unitCost,
        allocation.totalCost,
      );
    }
  }

  queryProductBreakdown(filter: PeriodFilter): ProductBreakdown[] {
    const from = filter.from ?? null;
    const to = filter.to ?? null;
    const rows = this.#db.prepare(REPORT_BY_PRODUCT_SQL).all(from, from, to, to) as ProductBreakdownRow[];
    return rows.map((row) => ({
      productId: row.product_id,
      productName: row.product_name,
      soldQuantity: row.sold_quantity,
      ...computeMetrics(row.revenue, row.cogs, row.commission, row.logistics, row.ads),
    }));
  }

  queryMarketplaceBreakdown(filter: PeriodFilter): MarketplaceBreakdown[] {
    const from = filter.from ?? null;
    const to = filter.to ?? null;
    const rows = this.#db.prepare(REPORT_BY_MARKETPLACE_SQL).all(from, from, to, to) as MarketplaceBreakdownRow[];
    return rows.map((row) => ({
      marketplace: row.marketplace,
      soldQuantity: row.sold_quantity,
      ...computeMetrics(row.revenue, row.cogs, row.commission, row.logistics, row.ads),
    }));
  }

  queryInventoryValuation(asOfDate: string | null): InventoryValuationRow[] {
    const rows = this.#db
      .prepare(INVENTORY_VALUATION_SQL)
      .all(asOfDate, asOfDate, asOfDate, asOfDate) as InventoryRow[];
    return rows.map((row) => ({
      productId: row.product_id,
      productName: row.product_name,
      remainingQuantity: row.remaining_qty,
      remainingValue: roundMoney(row.remaining_value),
    }));
  }

  resetDemoData(): void {
    this.runInTransaction(() => {
      this.#db.exec(`
        DELETE FROM fifo_allocations;
        DELETE FROM sale_expenses;
        DELETE FROM sales;
        DELETE FROM receipts;
        DELETE FROM marketplace_listings;
        DELETE FROM products;
        DELETE FROM sqlite_sequence;
      `);
      this.#seedData();
    });
  }

  close(): void {
    this.#db.close();
  }

  #seedData(): void {
    const insertProduct = this.#db.prepare("INSERT INTO products (sku, name) VALUES (?, ?)");
    const insertListing = this.#db.prepare(
      "INSERT INTO marketplace_listings (product_id, marketplace, external_id) VALUES (?, ?, ?)",
    );
    const productIds = new Map<string, number>();

    for (const product of EXPIM_SEED_PRODUCTS) {
      const result = insertProduct.run(product.sku, product.name);
      const id = Number(result.lastInsertRowid);
      productIds.set(product.sku, id);
      for (const listing of product.listings) {
        insertListing.run(id, listing.marketplace, listing.externalId);
      }
    }

    for (const receipt of EXPIM_SEED_RECEIPTS) {
      const productId = productIds.get(receipt.sku);
      if (productId !== undefined) {
        this.insertReceipt({
          productId,
          date: receipt.date,
          quantity: receipt.quantity,
          unitCost: receipt.unitCost,
        });
      }
    }

    for (const sale of EXPIM_SEED_SALES) {
      const productId = productIds.get(sale.sku);
      if (productId !== undefined) {
        this.insertSale({
          productId,
          marketplace: sale.marketplace,
          date: sale.date,
          quantity: sale.quantity,
          unitPrice: sale.unitPrice,
          expenses: sale.expenses,
        });
      }
    }
  }
}
