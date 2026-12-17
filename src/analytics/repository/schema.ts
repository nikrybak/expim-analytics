export const ANALYTICS_SCHEMA_SQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sku TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS marketplace_listings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  marketplace TEXT NOT NULL CHECK (marketplace IN ('ozon', 'wb')),
  external_id TEXT NOT NULL,
  UNIQUE (marketplace, external_id)
);

CREATE TABLE IF NOT EXISTS receipts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  receipt_date TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_cost REAL NOT NULL CHECK (unit_cost >= 0)
);

CREATE INDEX IF NOT EXISTS idx_receipts_product_date ON receipts (product_id, receipt_date, id);

CREATE TABLE IF NOT EXISTS sales (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  marketplace TEXT NOT NULL CHECK (marketplace IN ('ozon', 'wb')),
  sale_date TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price REAL NOT NULL CHECK (unit_price >= 0)
);

CREATE INDEX IF NOT EXISTS idx_sales_date_marketplace ON sales (sale_date, marketplace);
CREATE INDEX IF NOT EXISTS idx_sales_product_date ON sales (product_id, sale_date, id);

CREATE TABLE IF NOT EXISTS sale_expenses (
  sale_id INTEGER PRIMARY KEY REFERENCES sales(id) ON DELETE CASCADE,
  commission REAL NOT NULL DEFAULT 0 CHECK (commission >= 0),
  logistics REAL NOT NULL DEFAULT 0 CHECK (logistics >= 0),
  ads REAL NOT NULL DEFAULT 0 CHECK (ads >= 0)
);

CREATE TABLE IF NOT EXISTS fifo_allocations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sale_id INTEGER NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  receipt_id INTEGER NOT NULL REFERENCES receipts(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_cost REAL NOT NULL CHECK (unit_cost >= 0),
  total_cost REAL NOT NULL CHECK (total_cost >= 0)
);

CREATE INDEX IF NOT EXISTS idx_fifo_sale ON fifo_allocations (sale_id);
CREATE INDEX IF NOT EXISTS idx_fifo_receipt ON fifo_allocations (receipt_id);
`;

/**
 * Analytical P&L report grouped by product with FIFO COGS and marketplace expenses.
 */
export const REPORT_BY_PRODUCT_SQL = `
WITH sale_cogs AS (
  SELECT sale_id, SUM(total_cost) AS cogs
  FROM fifo_allocations
  GROUP BY sale_id
)
SELECT
  p.id AS product_id,
  p.name AS product_name,
  COALESCE(SUM(s.quantity), 0) AS sold_quantity,
  COALESCE(SUM(s.quantity * s.unit_price), 0) AS revenue,
  COALESCE(SUM(COALESCE(sc.cogs, 0)), 0) AS cogs,
  COALESCE(SUM(COALESCE(e.commission, 0)), 0) AS commission,
  COALESCE(SUM(COALESCE(e.logistics, 0)), 0) AS logistics,
  COALESCE(SUM(COALESCE(e.ads, 0)), 0) AS ads
FROM sales s
JOIN products p ON p.id = s.product_id
LEFT JOIN sale_cogs sc ON sc.sale_id = s.id
LEFT JOIN sale_expenses e ON e.sale_id = s.id
WHERE (? IS NULL OR s.sale_date >= ?)
  AND (? IS NULL OR s.sale_date <= ?)
GROUP BY p.id, p.name
ORDER BY (revenue - cogs - commission - logistics - ads) DESC, p.id ASC;
`;

/**
 * Analytical P&L report grouped by marketplace (Ozon / Wildberries).
 */
export const REPORT_BY_MARKETPLACE_SQL = `
WITH sale_cogs AS (
  SELECT sale_id, SUM(total_cost) AS cogs
  FROM fifo_allocations
  GROUP BY sale_id
)
SELECT
  s.marketplace AS marketplace,
  COALESCE(SUM(s.quantity), 0) AS sold_quantity,
  COALESCE(SUM(s.quantity * s.unit_price), 0) AS revenue,
  COALESCE(SUM(COALESCE(sc.cogs, 0)), 0) AS cogs,
  COALESCE(SUM(COALESCE(e.commission, 0)), 0) AS commission,
  COALESCE(SUM(COALESCE(e.logistics, 0)), 0) AS logistics,
  COALESCE(SUM(COALESCE(e.ads, 0)), 0) AS ads
FROM sales s
LEFT JOIN sale_cogs sc ON sc.sale_id = s.id
LEFT JOIN sale_expenses e ON e.sale_id = s.id
WHERE (? IS NULL OR s.sale_date >= ?)
  AND (? IS NULL OR s.sale_date <= ?)
GROUP BY s.marketplace
ORDER BY (revenue - cogs - commission - logistics - ads) DESC, s.marketplace ASC;
`;

/**
 * Remaining stock and FIFO inventory valuation by product as of period end.
 */
export const INVENTORY_VALUATION_SQL = `
WITH lot_consumed AS (
  SELECT fa.receipt_id, SUM(fa.quantity) AS consumed_qty
  FROM fifo_allocations fa
  JOIN sales s ON s.id = fa.sale_id
  WHERE (? IS NULL OR s.sale_date <= ?)
  GROUP BY fa.receipt_id
)
SELECT
  p.id AS product_id,
  p.name AS product_name,
  COALESCE(SUM(r.quantity - COALESCE(lc.consumed_qty, 0)), 0) AS remaining_qty,
  COALESCE(SUM((r.quantity - COALESCE(lc.consumed_qty, 0)) * r.unit_cost), 0) AS remaining_value
FROM products p
LEFT JOIN receipts r ON r.product_id = p.id AND (? IS NULL OR r.receipt_date <= ?)
LEFT JOIN lot_consumed lc ON lc.receipt_id = r.id
GROUP BY p.id, p.name
ORDER BY p.id ASC;
`;
