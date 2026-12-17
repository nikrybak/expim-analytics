export const STATIC_CLIENT_SCRIPT = `
const STORAGE_KEY = "expim-demo-ledger-v1";
const SEED_STATE = {
  products: [
    { id: 1, sku: "SKU-A", name: "Товар А" },
    { id: 2, sku: "SKU-B", name: "Товар Б" },
  ],
  receipts: [
    { id: 1, productId: 1, date: "2025-12-01", quantity: 1, unitCost: 800 },
    { id: 2, productId: 1, date: "2025-12-03", quantity: 3, unitCost: 1000 },
    { id: 3, productId: 2, date: "2025-12-04", quantity: 5, unitCost: 600 },
  ],
  sales: [
    { id: 1, productId: 1, marketplace: "ozon", date: "2025-12-05", quantity: 2, unitPrice: 1500, expenses: { commission: 300, logistics: 100, ads: 150 } },
    { id: 2, productId: 1, marketplace: "wb", date: "2025-12-06", quantity: 1, unitPrice: 1500, expenses: { commission: 150, logistics: 50, ads: 100 } },
    { id: 3, productId: 2, marketplace: "ozon", date: "2025-12-07", quantity: 2, unitPrice: 1200, expenses: { commission: 240, logistics: 120, ads: 80 } },
  ],
};

function loadLedger() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return structuredClone(SEED_STATE);
}

function saveLedger(data) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch {}
}

function roundM(v) { return Math.round(v * 100) / 100; }

function metricsOf(revenue, cogs, commission, logistics, ads) {
  const totalExpenses = roundM(commission + logistics + ads);
  const profit = roundM(revenue - cogs - totalExpenses);
  const marginPct = revenue > 0 ? roundM((profit / revenue) * 100) : 0;
  return { revenue: roundM(revenue), cogs: roundM(cogs), commission: roundM(commission), logistics: roundM(logistics), ads: roundM(ads), totalExpenses, profit, marginPct };
}

function runFifoClient(receipts, sales) {
  const byChrono = (a, b) => a.date.localeCompare(b.date) || a.id - b.id;
  const lots = [...receipts].sort(byChrono).map((r) => ({ receiptId: r.id, productId: r.productId, date: r.date, initialQuantity: r.quantity, remainingQuantity: r.quantity, unitCost: r.unitCost }));
  const allocations = [];
  for (const s of [...sales].sort(byChrono)) {
    const eligible = lots.filter((l) => l.productId === s.productId && l.date <= s.date);
    const avail = eligible.reduce((sum, l) => sum + l.remainingQuantity, 0);
    if (avail < s.quantity) throw new Error("Недостаточно остатка для товара #" + s.productId + ": запрошено " + s.quantity + " шт, доступно " + avail + " шт");
    let need = s.quantity;
    for (const lot of eligible) {
      if (need === 0) break;
      if (lot.remainingQuantity === 0) continue;
      const take = Math.min(lot.remainingQuantity, need);
      lot.remainingQuantity -= take;
      need -= take;
      allocations.push({ saleId: s.id, receiptId: lot.receiptId, receiptDate: lot.date, quantity: take, unitCost: lot.unitCost, totalCost: roundM(take * lot.unitCost) });
    }
  }
  return { allocations, lots: lots.map((l) => ({ ...l, remainingValue: roundM(l.remainingQuantity * l.unitCost) })) };
}

function buildReportClient(from, to) {
  const db = loadLedger();
  const names = new Map(db.products.map((p) => [p.id, p.name]));
  const rEnd = to ? db.receipts.filter((r) => r.date <= to) : db.receipts;
  const sEnd = to ? db.sales.filter((s) => s.date <= to) : db.sales;
  const fifo = runFifoClient(rEnd, sEnd);
  const allocMap = new Map();
  for (const a of fifo.allocations) {
    const list = allocMap.get(a.saleId) || [];
    list.push(a);
    allocMap.set(a.saleId, list);
  }
  const lotMap = new Map(fifo.lots.map((l) => [l.receiptId, l]));
  const filteredSales = sEnd.filter((s) => !from || s.date >= from);
  const sales = filteredSales.map((s) => {
    const allocations = allocMap.get(s.id) || [];
    const cogs = roundM(allocations.reduce((sum, a) => sum + a.totalCost, 0));
    return { id: s.id, date: s.date, marketplace: s.marketplace, productId: s.productId, productName: names.get(s.productId) || "#" + s.productId, quantity: s.quantity, unitPrice: s.unitPrice, allocations, ...metricsOf(s.quantity * s.unitPrice, cogs, s.expenses.commission, s.expenses.logistics, s.expenses.ads) };
  });
  const receipts = rEnd.filter((r) => !from || r.date >= from).map((r) => {
    const lot = lotMap.get(r.id);
    return { ...r, productName: names.get(r.productId) || "#" + r.productId, totalCost: roundM(r.quantity * r.unitCost), remainingQuantity: lot ? lot.remainingQuantity : r.quantity, remainingValue: lot ? lot.remainingValue : roundM(r.quantity * r.unitCost) };
  });
  const prodGroups = new Map();
  const mpGroups = new Map();
  for (const s of sales) {
    const pg = prodGroups.get(s.productId) || { productId: s.productId, productName: s.productName, soldQuantity: 0, r: 0, c: 0, cm: 0, lg: 0, ad: 0 };
    pg.soldQuantity += s.quantity; pg.r += s.revenue; pg.c += s.cogs; pg.cm += s.commission; pg.lg += s.logistics; pg.ad += s.ads;
    prodGroups.set(s.productId, pg);
    const mg = mpGroups.get(s.marketplace) || { marketplace: s.marketplace, soldQuantity: 0, r: 0, c: 0, cm: 0, lg: 0, ad: 0 };
    mg.soldQuantity += s.quantity; mg.r += s.revenue; mg.c += s.cogs; mg.cm += s.commission; mg.lg += s.logistics; mg.ad += s.ads;
    mpGroups.set(s.marketplace, mg);
  }
  const byProduct = [...prodGroups.values()].map((g) => ({ productId: g.productId, productName: g.productName, soldQuantity: g.soldQuantity, ...metricsOf(g.r, g.c, g.cm, g.lg, g.ad) }));
  const byMarketplace = [...mpGroups.values()].map((g) => ({ marketplace: g.marketplace, soldQuantity: g.soldQuantity, ...metricsOf(g.r, g.c, g.cm, g.lg, g.ad) }));
  const inventory = db.products.map((p) => {
    const pLots = fifo.lots.filter((l) => l.productId === p.id && l.remainingQuantity > 0);
    const qty = pLots.reduce((sum, l) => sum + l.remainingQuantity, 0);
    const val = roundM(pLots.reduce((sum, l) => sum + l.remainingValue, 0));
    return { productId: p.id, productName: p.name, quantity: qty, value: val, averageCost: qty > 0 ? roundM(val / qty) : 0, lots: pLots };
  });
  const tot = byProduct.reduce((a, b) => ({ r: a.r + b.revenue, c: a.c + b.cogs, cm: a.cm + b.commission, lg: a.lg + b.logistics, ad: a.ad + b.ads }), { r: 0, c: 0, cm: 0, lg: 0, ad: 0 });
  return {
    period: { from: from || null, to: to || null },
    products: db.products,
    summary: { ...metricsOf(tot.r, tot.c, tot.cm, tot.lg, tot.ad), inventoryQuantity: inventory.reduce((s, i) => s + i.quantity, 0), inventoryValue: roundM(inventory.reduce((s, i) => s + i.value, 0)) },
    byProduct, byMarketplace, inventory, sales, receipts,
  };
}

function buildCsvBlob(headers, rows) {
  const escCell = (v) => {
    const s = String(v ?? "");
    return /[;"\\n]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;
  };
  const lines = [headers, ...rows].map((row) => row.map(escCell).join(";")).join("\\r\\n");
  return new Blob(["\\uFEFF" + lines], { type: "application/vnd.ms-excel;charset=utf-8" });
}

window.__EXPIM_STATIC_FETCH__ = async (url, opts) => {
  const method = (opts && opts.method) || "GET";
  const parsed = new URL(url, window.location.origin);
  const path = parsed.pathname;
  try {
    if (method === "GET" && path === "/api/report") {
      const data = buildReportClient(parsed.searchParams.get("from") || undefined, parsed.searchParams.get("to") || undefined);
      return new Response(JSON.stringify(data), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    if (method === "POST" && path === "/api/receipts") {
      const body = JSON.parse(opts.body);
      const db = loadLedger();
      const nextId = Math.max(0, ...db.receipts.map((r) => r.id)) + 1;
      db.receipts.push({ id: nextId, productId: body.productId, date: body.date, quantity: body.quantity, unitCost: body.unitCost });
      runFifoClient(db.receipts, db.sales);
      saveLedger(db);
      return new Response(JSON.stringify(buildReportClient()), { status: 201, headers: { "Content-Type": "application/json" } });
    }
    if (method === "POST" && path === "/api/sales") {
      const body = JSON.parse(opts.body);
      const db = loadLedger();
      const nextId = Math.max(0, ...db.sales.map((s) => s.id)) + 1;
      db.sales.push({ id: nextId, productId: body.productId, marketplace: body.marketplace, date: body.date, quantity: body.quantity, unitPrice: body.unitPrice, expenses: body.expenses });
      runFifoClient(db.receipts, db.sales);
      saveLedger(db);
      return new Response(JSON.stringify(buildReportClient()), { status: 201, headers: { "Content-Type": "application/json" } });
    }
    if (method === "POST" && path === "/api/reset") {
      saveLedger(structuredClone(SEED_STATE));
      return new Response(JSON.stringify(buildReportClient()), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    if (method === "POST" && path === "/api/export/xlsx") {
      const body = JSON.parse(opts.body);
      return new Response(buildCsvBlob(body.headers, body.rows), { status: 200 });
    }
    return new Response(JSON.stringify({ error: "Not found" }), { status: 404 });
  } catch (err) {
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }), { status: 400, headers: { "Content-Type": "application/json" } });
  }
};
`;
