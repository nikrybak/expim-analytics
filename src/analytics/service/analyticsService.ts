import {
  calculateFifo,
  computeMetrics,
  roundMoney,
  type AnalyticsReport,
  type FifoAllocation,
  type InventoryLot,
  type InventorySummary,
  type Marketplace,
  type NewReceiptInput,
  type NewSaleInput,
  type PeriodFilter,
  type ReceiptDetail,
  type SaleDetail,
} from "../domain/index.ts";
import type { AnalyticsRepository } from "../repository/index.ts";

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const MARKETPLACES = new Set<Marketplace>(["ozon", "wb"]);

function assertIsoDate(value: string, field: string): void {
  if (!ISO_DATE.test(value)) {
    throw new ValidationError(`Поле "${field}" должно быть датой в формате ГГГГ-ММ-ДД`);
  }
}

function assertPositiveInteger(value: number, field: string): void {
  if (!Number.isInteger(value) || value <= 0) {
    throw new ValidationError(`Поле "${field}" должно быть целым числом больше 0`);
  }
}

function assertNonNegativeMoney(value: number, field: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new ValidationError(`Поле "${field}" должно быть числом ≥ 0`);
  }
}

export class AnalyticsService {
  readonly #repo: AnalyticsRepository;

  constructor(repository: AnalyticsRepository) {
    this.#repo = repository;
    this.#rebuildAllocations();
  }

  getReport(filter: PeriodFilter = {}): AnalyticsReport {
    const from = filter.from !== undefined && filter.from !== "" ? filter.from : undefined;
    const to = filter.to !== undefined && filter.to !== "" ? filter.to : undefined;
    if (from !== undefined) assertIsoDate(from, "from");
    if (to !== undefined) assertIsoDate(to, "to");
    if (from !== undefined && to !== undefined && from > to) {
      throw new ValidationError("Дата начала периода не может быть позже даты окончания");
    }

    const normalizedFilter: PeriodFilter = {
      ...(from === undefined ? {} : { from }),
      ...(to === undefined ? {} : { to }),
    };

    const products = this.#repo.listProducts();
    const productNames = new Map(products.map((p) => [p.id, p.name]));

    const allReceipts = this.#repo.listReceipts();
    const allSales = this.#repo.listSales();

    // FIFO state as of period end (or full history if `to` is unset)
    const receiptsUpToEnd = to === undefined ? allReceipts : allReceipts.filter((r) => r.date <= to);
    const salesUpToEnd = to === undefined ? allSales : allSales.filter((s) => s.date <= to);
    const fifoAtEnd = calculateFifo(receiptsUpToEnd, salesUpToEnd);

    const allocationsBySale = new Map<number, FifoAllocation[]>();
    for (const allocation of fifoAtEnd.allocations) {
      const list = allocationsBySale.get(allocation.saleId);
      if (list === undefined) allocationsBySale.set(allocation.saleId, [allocation]);
      else list.push(allocation);
    }

    const lotByReceipt = new Map<number, InventoryLot>(fifoAtEnd.lots.map((lot) => [lot.receiptId, lot]));

    // SQL-backed aggregations
    const byProduct = this.#repo.queryProductBreakdown(normalizedFilter);
    const byMarketplace = this.#repo.queryMarketplaceBreakdown(normalizedFilter);
    const inventoryRows = this.#repo.queryInventoryValuation(to ?? null);

    const lotsByProduct = new Map<number, InventoryLot[]>();
    for (const lot of fifoAtEnd.lots) {
      if (lot.remainingQuantity === 0) continue;
      const list = lotsByProduct.get(lot.productId);
      if (list === undefined) lotsByProduct.set(lot.productId, [lot]);
      else list.push(lot);
    }

    const inventory: InventorySummary[] = inventoryRows.map((row) => {
      const lots = lotsByProduct.get(row.productId) ?? [];
      return {
        productId: row.productId,
        productName: row.productName,
        quantity: row.remainingQuantity,
        value: row.remainingValue,
        averageCost: row.remainingQuantity > 0 ? roundMoney(row.remainingValue / row.remainingQuantity) : 0,
        lots,
      };
    });

    const filteredSales = salesUpToEnd.filter((sale) => from === undefined || sale.date >= from);
    const sales: SaleDetail[] = filteredSales.map((sale) => {
      const allocations = allocationsBySale.get(sale.id) ?? [];
      const cogs = roundMoney(allocations.reduce((sum, item) => sum + item.totalCost, 0));
      const revenue = roundMoney(sale.quantity * sale.unitPrice);
      return {
        id: sale.id,
        date: sale.date,
        marketplace: sale.marketplace,
        productId: sale.productId,
        productName: productNames.get(sale.productId) ?? `#${sale.productId}`,
        quantity: sale.quantity,
        unitPrice: sale.unitPrice,
        allocations,
        ...computeMetrics(revenue, cogs, sale.expenses.commission, sale.expenses.logistics, sale.expenses.ads),
      };
    });

    const filteredReceipts = receiptsUpToEnd.filter((receipt) => from === undefined || receipt.date >= from);
    const receipts: ReceiptDetail[] = filteredReceipts.map((receipt) => {
      const lot = lotByReceipt.get(receipt.id);
      return {
        ...receipt,
        productName: productNames.get(receipt.productId) ?? `#${receipt.productId}`,
        totalCost: roundMoney(receipt.quantity * receipt.unitCost),
        remainingQuantity: lot?.remainingQuantity ?? receipt.quantity,
        remainingValue: lot?.remainingValue ?? roundMoney(receipt.quantity * receipt.unitCost),
      };
    });

    const totals = byProduct.reduce(
      (acc, item) => ({
        revenue: acc.revenue + item.revenue,
        cogs: acc.cogs + item.cogs,
        commission: acc.commission + item.commission,
        logistics: acc.logistics + item.logistics,
        ads: acc.ads + item.ads,
      }),
      { revenue: 0, cogs: 0, commission: 0, logistics: 0, ads: 0 },
    );

    const inventoryQuantity = inventory.reduce((sum, item) => sum + item.quantity, 0);
    const inventoryValue = roundMoney(inventory.reduce((sum, item) => sum + item.value, 0));

    return {
      period: { from: from ?? null, to: to ?? null },
      products,
      summary: {
        ...computeMetrics(totals.revenue, totals.cogs, totals.commission, totals.logistics, totals.ads),
        inventoryQuantity,
        inventoryValue,
      },
      byProduct,
      byMarketplace,
      inventory,
      sales,
      receipts,
    };
  }

  addReceipt(input: NewReceiptInput): AnalyticsReport {
    this.#assertProductExists(input.productId);
    assertIsoDate(input.date, "date");
    assertPositiveInteger(input.quantity, "quantity");
    assertNonNegativeMoney(input.unitCost, "unitCost");

    this.#repo.runInTransaction(() => {
      this.#repo.insertReceipt(input);
      this.#rebuildAllocations();
    });

    return this.getReport();
  }

  addSale(input: NewSaleInput): AnalyticsReport {
    this.#assertProductExists(input.productId);
    if (!MARKETPLACES.has(input.marketplace)) {
      throw new ValidationError('Площадка должна быть "ozon" или "wb"');
    }
    assertIsoDate(input.date, "date");
    assertPositiveInteger(input.quantity, "quantity");
    assertNonNegativeMoney(input.unitPrice, "unitPrice");
    assertNonNegativeMoney(input.expenses.commission, "commission");
    assertNonNegativeMoney(input.expenses.logistics, "logistics");
    assertNonNegativeMoney(input.expenses.ads, "ads");

    this.#repo.runInTransaction(() => {
      this.#repo.insertSale(input);
      this.#rebuildAllocations();
    });

    return this.getReport();
  }

  resetDemoData(): AnalyticsReport {
    this.#repo.resetDemoData();
    this.#rebuildAllocations();
    return this.getReport();
  }

  #assertProductExists(productId: number): void {
    const exists = this.#repo.listProducts().some((product) => product.id === productId);
    if (!exists) {
      throw new ValidationError(`Товар #${productId} не найден`);
    }
  }

  #rebuildAllocations(): void {
    const fifo = calculateFifo(this.#repo.listReceipts(), this.#repo.listSales());
    this.#repo.replaceAllocations(fifo.allocations);
  }
}
