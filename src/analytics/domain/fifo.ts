import type { FifoAllocation, FifoResult, FinancialMetrics, InventoryLot, Receipt, Sale } from "./types.ts";

export class InsufficientStockError extends Error {
  readonly productId: number;
  readonly requested: number;
  readonly available: number;

  constructor(productId: number, requested: number, available: number) {
    super(`Недостаточно остатка для товара #${productId}: запрошено ${requested} шт., доступно ${available} шт.`);
    this.name = "InsufficientStockError";
    this.productId = productId;
    this.requested = requested;
    this.available = available;
  }
}

type MutableLot = {
  readonly receiptId: number;
  readonly productId: number;
  readonly date: string;
  readonly initialQuantity: number;
  remainingQuantity: number;
  readonly unitCost: number;
};

function byChronology(
  left: { readonly date: string; readonly id: number },
  right: { readonly date: string; readonly id: number },
): number {
  const byDate = left.date.localeCompare(right.date);
  return byDate !== 0 ? byDate : left.id - right.id;
}

export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export function computeMetrics(
  revenue: number,
  cogs: number,
  commission: number,
  logistics: number,
  ads: number,
): FinancialMetrics {
  const totalExpenses = roundMoney(commission + logistics + ads);
  const profit = roundMoney(revenue - cogs - totalExpenses);
  const marginPct = revenue > 0 ? roundMoney((profit / revenue) * 100) : 0;
  return {
    revenue: roundMoney(revenue),
    cogs: roundMoney(cogs),
    commission: roundMoney(commission),
    logistics: roundMoney(logistics),
    ads: roundMoney(ads),
    totalExpenses,
    profit,
    marginPct,
  };
}

/**
 * Calculates FIFO cost allocations and remaining inventory lots across the full
 * chronological history of receipts and sales.
 *
 * For each sale, only receipts dated on or before the sale date are eligible.
 */
export function calculateFifo(receipts: readonly Receipt[], sales: readonly Sale[]): FifoResult {
  const sortedReceipts = [...receipts].sort(byChronology);
  const sortedSales = [...sales].sort(byChronology);

  const lotsByProduct = new Map<number, MutableLot[]>();
  const allLots: MutableLot[] = [];

  for (const receipt of sortedReceipts) {
    const lot: MutableLot = {
      receiptId: receipt.id,
      productId: receipt.productId,
      date: receipt.date,
      initialQuantity: receipt.quantity,
      remainingQuantity: receipt.quantity,
      unitCost: receipt.unitCost,
    };
    allLots.push(lot);
    const list = lotsByProduct.get(receipt.productId);
    if (list === undefined) lotsByProduct.set(receipt.productId, [lot]);
    else list.push(lot);
  }

  const allocations: FifoAllocation[] = [];

  for (const sale of sortedSales) {
    const productLots = lotsByProduct.get(sale.productId) ?? [];
    let remainingToAllocate = sale.quantity;
    let availableAtDate = 0;

    for (const lot of productLots) {
      if (lot.date <= sale.date) availableAtDate += lot.remainingQuantity;
    }

    if (availableAtDate < sale.quantity) {
      throw new InsufficientStockError(sale.productId, sale.quantity, availableAtDate);
    }

    for (const lot of productLots) {
      if (remainingToAllocate === 0) break;
      if (lot.date > sale.date || lot.remainingQuantity === 0) continue;

      const taken = Math.min(lot.remainingQuantity, remainingToAllocate);
      lot.remainingQuantity -= taken;
      remainingToAllocate -= taken;

      allocations.push({
        saleId: sale.id,
        receiptId: lot.receiptId,
        receiptDate: lot.date,
        quantity: taken,
        unitCost: lot.unitCost,
        totalCost: roundMoney(taken * lot.unitCost),
      });
    }
  }

  const lots: InventoryLot[] = allLots.map((lot) => ({
    receiptId: lot.receiptId,
    productId: lot.productId,
    date: lot.date,
    initialQuantity: lot.initialQuantity,
    remainingQuantity: lot.remainingQuantity,
    unitCost: lot.unitCost,
    remainingValue: roundMoney(lot.remainingQuantity * lot.unitCost),
  }));

  return { allocations, lots };
}
