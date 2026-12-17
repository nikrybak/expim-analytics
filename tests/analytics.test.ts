import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  AnalyticsServer,
  AnalyticsService,
  buildXlsx,
  calculateFifo,
  computeTableView,
  InsufficientStockError,
  SqliteAnalyticsRepository,
  ValidationError,
} from "~/analytics";

describe("calculateFifo (pure domain)", () => {
  it("splits a single sale across multiple receipt lots in FIFO order", () => {
    const result = calculateFifo(
      [
        { id: 1, productId: 1, date: "2025-12-01", quantity: 1, unitCost: 800 },
        { id: 2, productId: 1, date: "2025-12-03", quantity: 3, unitCost: 1000 },
      ],
      [
        {
          id: 10,
          productId: 1,
          marketplace: "ozon",
          date: "2025-12-05",
          quantity: 2,
          unitPrice: 1500,
          expenses: { commission: 300, logistics: 100, ads: 150 },
        },
      ],
    );

    assert.deepEqual(result.allocations, [
      { saleId: 10, receiptId: 1, receiptDate: "2025-12-01", quantity: 1, unitCost: 800, totalCost: 800 },
      { saleId: 10, receiptId: 2, receiptDate: "2025-12-03", quantity: 1, unitCost: 1000, totalCost: 1000 },
    ]);
    assert.equal(result.lots[0]?.remainingQuantity, 0);
    assert.equal(result.lots[1]?.remainingQuantity, 2);
    assert.equal(result.lots[1].remainingValue, 2000);
  });

  it("throws InsufficientStockError when sale date precedes receipt date", () => {
    assert.throws(
      () =>
        calculateFifo(
          [{ id: 1, productId: 1, date: "2025-12-10", quantity: 5, unitCost: 500 }],
          [
            {
              id: 1,
              productId: 1,
              marketplace: "wb",
              date: "2025-12-05",
              quantity: 1,
              unitPrice: 1000,
              expenses: { commission: 0, logistics: 0, ads: 0 },
            },
          ],
        ),
      InsufficientStockError,
    );
  });
});

describe("AnalyticsService + SqliteAnalyticsRepository", () => {
  it("computes exact FIFO COGS, profit, margin and inventory on EXPIM seed data", () => {
    const repo = new SqliteAnalyticsRepository(":memory:");
    const service = new AnalyticsService(repo);

    const report = service.getReport();

    assert.equal(report.summary.revenue, 6900);
    assert.equal(report.summary.cogs, 4000);
    assert.equal(report.summary.commission, 690);
    assert.equal(report.summary.logistics, 270);
    assert.equal(report.summary.ads, 330);
    assert.equal(report.summary.totalExpenses, 1290);
    assert.equal(report.summary.profit, 1610);
    assert.equal(report.summary.marginPct, 23.33);
    assert.equal(report.summary.inventoryQuantity, 4);
    assert.equal(report.summary.inventoryValue, 2800);

    // Sale #1 (05.12 Ozon Товар А, 2 шт.) = 1×800 + 1×1000 = 1800 COGS, profit 650
    const firstSale = report.sales[0]!;
    assert.equal(firstSale.cogs, 1800);
    assert.equal(firstSale.profit, 650);
    assert.equal(firstSale.allocations.length, 2);

    // Breakdown by product (SQL-backed)
    const productA = report.byProduct.find((p) => p.productName === "Товар А")!;
    const productB = report.byProduct.find((p) => p.productName === "Товар Б")!;
    assert.equal(productA.profit, 850);
    assert.equal(productB.profit, 760);

    // Breakdown by marketplace (SQL-backed)
    const ozon = report.byMarketplace.find((m) => m.marketplace === "ozon")!;
    const wb = report.byMarketplace.find((m) => m.marketplace === "wb")!;
    assert.equal(ozon.revenue, 5400);
    assert.equal(ozon.profit, 1410);
    assert.equal(wb.revenue, 1500);
    assert.equal(wb.profit, 200);

    repo.close();
  });

  it("filters by period while preserving prior FIFO lot consumption", () => {
    const repo = new SqliteAnalyticsRepository(":memory:");
    const service = new AnalyticsService(repo);

    // Exclude 05.12 sale: 06.12 WB Товар А must still take from 03.12 (1000 ₽), NOT 01.12 (800 ₽)
    const report = service.getReport({ from: "2025-12-06", to: "2025-12-07" });

    assert.equal(report.sales.length, 2);
    assert.equal(report.sales[0]?.cogs, 1000);
    assert.equal(report.summary.revenue, 3900);
    assert.equal(report.summary.cogs, 2200);
    assert.equal(report.summary.profit, 960);

    repo.close();
  });

  it("recalculates FIFO automatically on new receipt and sale, and rolls back on insufficient stock", () => {
    const repo = new SqliteAnalyticsRepository(":memory:");
    const service = new AnalyticsService(repo);
    const productA = service.getReport().products.find((p) => p.sku === "SKU-A")!;

    // Add receipt of 2 units at 700 ₽ on 08.12
    const afterReceipt = service.addReceipt({
      productId: productA.id,
      date: "2025-12-08",
      quantity: 2,
      unitCost: 700,
    });
    assert.equal(afterReceipt.summary.inventoryQuantity, 6);
    assert.equal(afterReceipt.summary.inventoryValue, 4200);

    // Sell 2 units on 09.12: must take remaining 1×1000 ₽ (03.12) + 1×700 ₽ (08.12) = 1700 ₽ COGS
    const afterSale = service.addSale({
      productId: productA.id,
      marketplace: "wb",
      date: "2025-12-09",
      quantity: 2,
      unitPrice: 1600,
      expenses: { commission: 200, logistics: 100, ads: 100 },
    });
    const lastSale = afterSale.sales.at(-1)!;
    assert.equal(lastSale.cogs, 1700);
    assert.equal(lastSale.profit, 1100);
    assert.equal(afterSale.summary.inventoryQuantity, 4);
    assert.equal(afterSale.summary.inventoryValue, 2500);

    // Attempting to sell 99 units rolls back cleanly
    assert.throws(
      () =>
        service.addSale({
          productId: productA.id,
          marketplace: "ozon",
          date: "2025-12-10",
          quantity: 99,
          unitPrice: 1500,
          expenses: { commission: 0, logistics: 0, ads: 0 },
        }),
      InsufficientStockError,
    );
    assert.equal(service.getReport().sales.length, 4);

    // Validation error on invalid date range
    assert.throws(() => service.getReport({ from: "2025-12-10", to: "2025-12-01" }), ValidationError);

    repo.close();
  });
});

describe("AnalyticsServer HTTP API", () => {
  it("serves dashboard HTML, report JSON, and mutating endpoints", async () => {
    const repo = new SqliteAnalyticsRepository(":memory:");
    const service = new AnalyticsService(repo);
    const server = new AnalyticsServer(service);
    const port = await server.listen(0);
    const base = `http://127.0.0.1:${port}`;

    try {
      const health = await fetch(`${base}/health`);
      assert.equal(health.status, 200);

      const page = await fetch(`${base}/`);
      assert.equal(page.status, 200);
      assert.match(await page.text(), /EXPIM - Управленческая аналитика/);

      const initial = (await (await fetch(`${base}/api/report`)).json()) as {
        summary: { profit: number; inventoryValue: number };
      };
      assert.equal(initial.summary.profit, 1610);
      assert.equal(initial.summary.inventoryValue, 2800);

      const badSale = await fetch(`${base}/api/sales`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: 1,
          marketplace: "ozon",
          date: "2025-12-09",
          quantity: 100,
          unitPrice: 1500,
          expenses: { commission: 0, logistics: 0, ads: 0 },
        }),
      });
      assert.equal(badSale.status, 400);

      const addReceipt = await fetch(`${base}/api/receipts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: 1, date: "2025-12-08", quantity: 2, unitCost: 700 }),
      });
      assert.equal(addReceipt.status, 201);

      const reset = await fetch(`${base}/api/reset`, { method: "POST" });
      assert.equal(reset.status, 200);
      const resetReport = (await reset.json()) as { summary: { inventoryQuantity: number } };
      assert.equal(resetReport.summary.inventoryQuantity, 4);

      const exportRes = await fetch(`${base}/api/export/xlsx`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sheetName: "Продажи и FIFO",
          headers: ["Дата", "Товар", "Прибыль"],
          rows: [
            ["07.12.2025", "Товар Б", 760],
            ["05.12.2025", "Товар А", 650],
          ],
        }),
      });
      assert.equal(exportRes.status, 200);
      assert.equal(
        exportRes.headers.get("content-type"),
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      );
      const xlsxBytes = new Uint8Array(await exportRes.arrayBuffer());
      assert.equal(xlsxBytes[0], 0x50);
      assert.equal(xlsxBytes[1], 0x4b);
      assert.equal(xlsxBytes[2], 0x03);
      assert.equal(xlsxBytes[3], 0x04);
      const decoded = new TextDecoder().decode(xlsxBytes);
      assert.match(decoded, /xl\/worksheets\/sheet1\.xml/);
      assert.match(decoded, /Товар Б/);
      assert.match(decoded, /<v>760<\/v>/);

      const missing = await fetch(`${base}/unknown`);
      assert.equal(missing.status, 404);
    } finally {
      await server.close();
      repo.close();
    }
  });
});

describe("buildXlsx", () => {
  it("generates a valid OOXML archive preserving exact row and column order", () => {
    const bytes = buildXlsx(
      "Прибыль по товарам",
      ["Товар", "Прибыль"],
      [
        ["Товар А", 850],
        ["Товар Б", 760],
      ],
    );
    assert.equal(bytes[0], 0x50);
    assert.equal(bytes[1], 0x4b);
    const text = new TextDecoder().decode(bytes);
    assert.ok(text.indexOf("Товар А") < text.indexOf("Товар Б"));
    assert.match(text, /<v>850<\/v>/);
    assert.match(text, /<v>760<\/v>/);
  });
});

describe("tableView pagination, search and selection export", () => {
  const sampleRows = [
    { id: 1, date: "2025-12-01", product: "Товар А", profit: 100 },
    { id: 2, date: "2025-12-02", product: "Товар Б", profit: 450 },
    { id: 3, date: "2025-12-03", product: "Товар А", profit: 250 },
    { id: 4, date: "2025-12-04", product: "Товар Б", profit: 760 },
    { id: 5, date: "2025-12-05", product: "Товар А", profit: 650 },
    { id: 6, date: "2025-12-06", product: "Товар А", profit: 200 },
    { id: 7, date: "2025-12-07", product: "Товар Б", profit: 900 },
  ];

  it("hides search and pagination when rows fit on one page", () => {
    const view = computeTableView({
      rows: sampleRows.slice(0, 3),
      query: "",
      matches: (row, q) => row.product.toLowerCase().includes(q),
      sortBy: (row) => row.date,
      direction: "desc",
      page: 1,
      pageSize: 6,
    });

    assert.equal(view.showSearch, false);
    assert.equal(view.showPagination, false);
    assert.equal(view.totalPages, 1);
    assert.deepEqual(
      view.pageRows.map((r) => r.id),
      [3, 2, 1],
    );
  });

  it("shows search and pagination when rows exceed one page and exports exact filtered/sorted selection", () => {
    const page2 = computeTableView({
      rows: sampleRows,
      query: "",
      matches: (row, q) => row.product.toLowerCase().includes(q),
      sortBy: (row) => row.profit,
      direction: "desc",
      page: 2,
      pageSize: 6,
    });

    assert.equal(page2.showSearch, true);
    assert.equal(page2.showPagination, true);
    assert.equal(page2.totalPages, 2);
    assert.equal(page2.pageRows.length, 1);
    assert.equal(page2.pageRows[0]?.profit, 100);

    const searched = computeTableView({
      rows: sampleRows,
      query: "товар б",
      matches: (row, q) => row.product.toLowerCase().includes(q),
      sortBy: (row) => row.profit,
      direction: "desc",
      page: 1,
      pageSize: 6,
    });

    assert.equal(searched.filteredCount, 3);
    assert.deepEqual(
      searched.sortedRows.map((r) => r.profit),
      [900, 760, 450],
    );

    const xlsx = buildXlsx(
      "Продажи и FIFO",
      ["Дата", "Товар", "Прибыль"],
      searched.sortedRows.map((r) => [r.date, r.product, r.profit]),
    );
    const xml = new TextDecoder().decode(xlsx);
    assert.ok(xml.indexOf("<v>900</v>") < xml.indexOf("<v>760</v>"));
    assert.ok(xml.indexOf("<v>760</v>") < xml.indexOf("<v>450</v>"));
    assert.doesNotMatch(xml, /Товар А/);
  });
});
