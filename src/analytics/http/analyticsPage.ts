import { STATIC_CLIENT_SCRIPT } from "./staticRuntime.ts";

export function renderAnalyticsPage(options: { readonly staticMode?: boolean } = {}): string {
  const staticScript = options.staticMode === true ? `<script>${STATIC_CLIENT_SCRIPT}</script>` : "";
  return `<!doctype html>
<html lang="ru" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>EXPIM - Управленческая аналитика</title>
<style>
:root,
[data-theme="dark"] {
  --bg: #18171d;
  --surface: #1f1e24;
  --surface-head: #26252c;
  --surface-input: #1b1a20;
  --hover: #2b2a32;
  --border: #35343d;
  --border-strong: #4a4854;
  --text: #ececef;
  --text-soft: #bfbfc3;
  --muted: #89888d;
  --accent: #428fdc;
  --accent-hover: #589ee5;
  --accent-soft: rgba(66, 143, 220, 0.14);
  --green: #52b87a;
  --green-bg: rgba(82, 184, 122, 0.12);
  --green-border: rgba(82, 184, 122, 0.28);
  --red: #ec5941;
  --red-bg: rgba(236, 89, 65, 0.12);
  --red-border: rgba(236, 89, 65, 0.28);
  --amber: #d99530;
  --slate-bar: #7c8b9e;
  --ozon: #63a6e9;
  --ozon-bg: rgba(66, 143, 220, 0.12);
  --ozon-border: rgba(66, 143, 220, 0.3);
  --wb: #b88be0;
  --wb-bg: rgba(184, 139, 224, 0.12);
  --wb-border: rgba(184, 139, 224, 0.3);
  --tag-bg: #28272e;
  --tip-bg: #121116;
  --tip-border: #4a4854;
  --tip-text: #f3f3f6;
  --shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
  --backdrop: rgba(10, 10, 14, 0.65);
  color-scheme: dark;
}

[data-theme="light"] {
  --bg: #f6f6f8;
  --surface: #ffffff;
  --surface-head: #fbfbfd;
  --surface-input: #ffffff;
  --hover: #f2f2f5;
  --border: #dcdce0;
  --border-strong: #bfbfc5;
  --text: #1f1e24;
  --text-soft: #434249;
  --muted: #66656d;
  --accent: #1f75cb;
  --accent-hover: #1068bf;
  --accent-soft: rgba(31, 117, 203, 0.1);
  --green: #108548;
  --green-bg: #ecf4ee;
  --green-border: #c3e6cd;
  --red: #c91c00;
  --red-bg: #fcf1ef;
  --red-border: #f5c6be;
  --amber: #ab6100;
  --slate-bar: #6e7b8b;
  --ozon: #1f75cb;
  --ozon-bg: #e9f3fc;
  --ozon-border: #bddaf5;
  --wb: #7b46a8;
  --wb-bg: #f4eef9;
  --wb-border: #dcc8ee;
  --tag-bg: #f2f2f5;
  --tip-bg: #1f1e24;
  --tip-border: #35343d;
  --tip-text: #ffffff;
  --shadow: 0 8px 24px rgba(31, 30, 36, 0.12);
  --backdrop: rgba(31, 30, 36, 0.35);
  color-scheme: light;
}

* { box-sizing: border-box; }
html, body { height: 100%; margin: 0; }
body {
  font: 13px/1.45 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  color: var(--text);
  background: var(--bg);
  -webkit-font-smoothing: antialiased;
  display: flex;
  flex-direction: column;
}

.navbar {
  background: var(--surface);
  border-bottom: 1px solid var(--border);
  position: sticky;
  top: 0;
  z-index: 20;
  flex-shrink: 0;
}
.navbar-inner {
  max-width: 1380px;
  margin: 0 auto;
  padding: 10px 20px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 16px;
}
.brand { display: flex; align-items: center; gap: 9px; min-width: 0; }
.brand-mark {
  width: 24px; height: 24px; border-radius: 4px; flex-shrink: 0;
  background: var(--surface-head); border: 1px solid var(--border-strong);
  display: grid; place-items: center; color: var(--text);
}
.brand h1 { margin: 0; font-size: 14px; font-weight: 600; letter-spacing: -0.01em; white-space: nowrap; }

.toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.tool-group { display: inline-flex; align-items: center; gap: 6px; }

.date-picker-wrap { position: relative; }
.date-trigger {
  display: inline-flex; align-items: center; gap: 7px;
  height: 30px; padding: 0 10px; border-radius: 4px;
  background: var(--surface-input); border: 1px solid var(--border);
  color: var(--text); font-size: 12px; font-weight: 500;
  cursor: pointer; transition: border-color 0.12s ease, background 0.12s ease;
  white-space: nowrap; font-variant-numeric: tabular-nums;
}
.date-trigger:hover, .date-trigger.open { border-color: var(--border-strong); background: var(--hover); }
.date-trigger svg { color: var(--muted); flex-shrink: 0; }

.dp-popover {
  position: absolute; top: calc(100% + 6px); right: 0; left: auto; z-index: 70;
  background: var(--surface); border: 1px solid var(--border-strong);
  border-radius: 6px; box-shadow: var(--shadow);
  display: none; overflow: hidden; max-width: calc(100vw - 24px);
}
.dp-popover.open { display: flex; }
.dp-presets {
  width: 124px; border-right: 1px solid var(--border);
  background: var(--surface-head); padding: 6px;
  display: flex; flex-direction: column; gap: 2px; flex-shrink: 0;
}
.dp-preset {
  border: none; background: transparent; color: var(--text-soft);
  text-align: left; padding: 6px 9px; border-radius: 4px;
  font-size: 12px; font-weight: 500; cursor: pointer;
  transition: background 0.12s ease, color 0.12s ease;
}
.dp-preset:hover { background: var(--hover); color: var(--text); }
.dp-preset.active { background: var(--accent-soft); color: var(--accent); font-weight: 600; }

.dp-calendars { display: flex; gap: 14px; padding: 10px 12px; }
.dp-cal { width: 218px; }
.dp-cal-head {
  display: flex; align-items: center; justify-content: space-between; gap: 4px;
  margin-bottom: 8px; font-size: 12px; font-weight: 600; color: var(--text);
}
.dp-selects { display: inline-flex; align-items: center; gap: 4px; }
.dp-select {
  height: 24px; padding: 0 4px; border-radius: 4px;
  border: 1px solid transparent; background: transparent; color: var(--text);
  font-size: 12px; font-weight: 600; cursor: pointer; outline: none;
  transition: background 0.12s ease, border-color 0.12s ease;
}
.dp-select:hover, .dp-select:focus { background: var(--hover); border-color: var(--border); }
.dp-select option { background: var(--surface); color: var(--text); }
.dp-nav {
  width: 24px; height: 24px; border-radius: 4px; border: 1px solid transparent;
  background: transparent; color: var(--muted); cursor: pointer;
  display: inline-flex; align-items: center; justify-content: center;
}
.dp-nav:hover { background: var(--hover); border-color: var(--border); color: var(--text); }
.dp-weekdays {
  display: grid; grid-template-columns: repeat(7, 1fr);
  text-align: center; font-size: 10.5px; color: var(--muted);
  margin-bottom: 4px; font-weight: 600;
}
.dp-days { display: grid; grid-template-columns: repeat(7, 1fr); gap: 2px 0; }
.dp-day {
  height: 26px; border: none; background: transparent; color: var(--text-soft);
  font-size: 11.5px; font-variant-numeric: tabular-nums;
  cursor: pointer; border-radius: 3px; transition: background 0.1s ease, color 0.1s ease;
}
.dp-day:hover { background: var(--hover); color: var(--text); }
.dp-day.muted { color: var(--muted); opacity: 0.35; cursor: default; }
.dp-day.in-range { background: var(--accent-soft); color: var(--text); border-radius: 0; }
.dp-day.edge { background: var(--accent); color: #fff; font-weight: 600; border-radius: 3px; }
.dp-day.edge:hover { background: var(--accent-hover); }

button, input, select { font: inherit; }
.btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 5px;
  height: 30px; padding: 0 10px; border-radius: 4px; font-size: 12.5px; font-weight: 500;
  border: 1px solid var(--border); background: var(--surface-head); color: var(--text);
  cursor: pointer; transition: background 0.12s ease, border-color 0.12s ease;
  white-space: nowrap;
}
.btn:hover:not(:disabled) { background: var(--hover); border-color: var(--border-strong); }
.btn:disabled { opacity: 0.4; cursor: default; }
.btn.primary { background: var(--accent); border-color: var(--accent); color: #fff; }
.btn.primary:hover:not(:disabled) { background: var(--accent-hover); border-color: var(--accent-hover); }
.btn.subtle { background: transparent; border-color: transparent; color: var(--text-soft); }
.btn.subtle:hover:not(:disabled) { background: var(--hover); border-color: var(--border); color: var(--text); }
.btn.icon-only { width: 30px; padding: 0; }
.btn.xs { height: 24px; padding: 0 8px; font-size: 11.5px; gap: 4px; }
.btn.page-btn { height: 26px; min-width: 26px; padding: 0 7px; font-size: 12px; }
.btn.page-btn.active { background: var(--accent); border-color: var(--accent); color: #fff; }

.info-ico {
  display: inline-flex; align-items: center; justify-content: center;
  width: 16px; height: 16px; border-radius: 3px; color: var(--muted);
  cursor: help; transition: color 0.12s ease; flex-shrink: 0;
}
.info-ico:hover { color: var(--text); }

/* Main Viewport Container */
.container {
  width: 100%;
  max-width: 1380px;
  margin: 0 auto;
  padding: 14px 20px 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  flex: 1;
  min-height: 0;
}

.stat-strip {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 6px;
  overflow: hidden;
  flex-shrink: 0;
}
.stat-cell {
  padding: 12px 16px;
  border-right: 1px solid var(--border);
  min-width: 0;
  transition: background 0.12s ease;
}
.stat-cell:last-child { border-right: none; }
.stat-cell.interactive { cursor: pointer; }
.stat-cell.interactive:hover { background: var(--hover); }
.stat-label { font-size: 11.5px; color: var(--muted); font-weight: 500; }
.stat-val {
  font-size: 20px; font-weight: 600; letter-spacing: -0.02em;
  margin-top: 4px; font-variant-numeric: tabular-nums; white-space: nowrap;
}
.stat-sub {
  font-size: 11.5px; color: var(--muted); margin-top: 3px;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.stat-cell.profit .stat-val { color: var(--green); }
.stat-cell.loss .stat-val { color: var(--red); }

/* Equal-height Summary Row: Products (left) + Marketplaces & Expenses (right) */
.summary-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.3fr);
  gap: 14px;
  align-items: stretch;
  flex-shrink: 0;
}

.panel {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 6px;
  min-width: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.panel.main-panel {
  flex: 1;
  min-height: 220px;
}
.panel-head {
  background: var(--surface-head);
  border-bottom: 1px solid var(--border);
  padding: 0 14px;
  min-height: 38px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-shrink: 0;
}
.panel-title-group { display: inline-flex; align-items: center; gap: 6px; }
.panel-head h2 { margin: 0; font-size: 13px; font-weight: 600; color: var(--text); }
.panel-actions { display: inline-flex; align-items: center; gap: 8px; }

/* Marketplace + Vertical Expenses Split */
.mp-split {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 225px;
  flex: 1;
  min-height: 0;
}
.exp-vertical {
  border-left: 1px solid var(--border);
  background: var(--surface-head);
  padding: 10px 12px;
  display: flex;
  align-items: stretch;
  gap: 10px;
}
.vbar-track {
  width: 8px;
  border-radius: 3px;
  background: var(--bg);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  gap: 1px;
  flex-shrink: 0;
}
.vbar-seg { width: 100%; cursor: pointer; transition: opacity 0.12s ease; }
.vbar-seg:hover { opacity: 0.78; }
.exp-list {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 6px;
  min-width: 0;
}
.exp-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 11.5px;
  padding: 3px 5px;
  border-radius: 3px;
  cursor: pointer;
  transition: background 0.12s ease;
}
.exp-item:hover { background: var(--hover); }
.exp-item-left { display: inline-flex; align-items: center; gap: 6px; color: var(--text-soft); white-space: nowrap; }
.exp-item-left i { width: 7px; height: 7px; border-radius: 2px; display: inline-block; flex-shrink: 0; }
.exp-item-val { font-variant-numeric: tabular-nums; white-space: nowrap; color: var(--text); font-weight: 600; }
.exp-item-val span { color: var(--muted); font-weight: 400; margin-left: 3px; }

/* Search Input (visible only when pages > 1) */
.search-box {
  display: none;
  align-items: center;
  gap: 5px;
  height: 24px;
  padding: 0 7px;
  border-radius: 4px;
  border: 1px solid var(--border);
  background: var(--surface-input);
}
.search-box.visible { display: inline-flex; }
.search-box svg { color: var(--muted); flex-shrink: 0; }
.search-box input {
  border: none; background: transparent; color: var(--text);
  font-size: 12px; outline: none; width: 148px; padding: 0;
}
.search-box input::placeholder { color: var(--muted); }

/* Tabs */
.tabs-wrap { display: inline-flex; align-items: center; gap: 8px; max-width: 100%; }
.tabs { display: inline-flex; align-items: stretch; gap: 2px; height: 38px; max-width: 100%; overflow-x: auto; scrollbar-width: none; }
.tabs::-webkit-scrollbar { display: none; }
.tab {
  border: none; background: transparent; color: var(--muted);
  padding: 0 10px; font-size: 12.5px; font-weight: 500;
  cursor: pointer; border-bottom: 2px solid transparent;
  display: inline-flex; align-items: center; gap: 6px;
  transition: color 0.12s ease, border-color 0.12s ease; white-space: nowrap;
}
.tab:hover { color: var(--text); }
.tab.active { color: var(--text); border-bottom-color: var(--accent); font-weight: 600; }
.tab-badge {
  font-size: 11px; color: var(--muted); background: var(--tag-bg);
  padding: 1px 6px; border-radius: 10px; border: 1px solid var(--border);
}

/* Tables */
.table-wrap {
  width: 100%;
  overflow-x: auto;
  overflow-y: auto;
  flex: 1;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: thin;
  scrollbar-color: var(--border-strong) transparent;
}
.table-wrap::-webkit-scrollbar { height: 6px; width: 6px; }
.table-wrap::-webkit-scrollbar-thumb { background: var(--border-strong); border-radius: 3px; }

table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
thead th {
  text-align: left; font-size: 11px; color: var(--muted); font-weight: 600;
  padding: 8px 12px; border-bottom: 1px solid var(--border);
  background: var(--surface); white-space: nowrap; user-select: none;
  position: sticky; top: 0; z-index: 2;
}
thead th.sortable { cursor: pointer; transition: color 0.12s ease, background 0.12s ease; }
thead th.sortable:hover { color: var(--text); background: var(--hover); }
thead th.sortable .sort-ico {
  display: inline-block; margin-left: 4px; font-size: 10px; opacity: 0;
  transition: opacity 0.12s ease;
}
thead th.sortable:hover .sort-ico { opacity: 0.6; }
thead th.sortable.sorted { color: var(--accent); }
thead th.sortable.sorted .sort-ico { opacity: 1; }

tbody td {
  padding: 9px 12px; border-bottom: 1px solid var(--border);
  vertical-align: middle; white-space: nowrap;
}
tbody tr:last-child td { border-bottom: none; }
td.num, th.num { text-align: right; font-variant-numeric: tabular-nums; }
td b { font-weight: 600; }
tr.row-click { cursor: pointer; transition: background 0.1s ease; }
tr.row-click:hover { background: var(--hover); }
tr.row-active { background: var(--accent-soft); }
tr.row-active:hover { background: var(--accent-soft); }

/* Pagination Bar (only shown when pages > 1) */
.pagination-bar {
  display: none;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 14px;
  border-top: 1px solid var(--border);
  background: var(--surface-head);
  font-size: 11.5px;
  color: var(--muted);
  flex-shrink: 0;
}
.pagination-bar.visible { display: flex; }
.page-controls { display: inline-flex; align-items: center; gap: 4px; }

.tag {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 2px 6px; border-radius: 4px; font-size: 11px; font-weight: 600;
  border: 1px solid transparent; white-space: nowrap;
}
.tag.ozon { background: var(--ozon-bg); color: var(--ozon); border-color: var(--ozon-border); }
.tag.wb { background: var(--wb-bg); color: var(--wb); border-color: var(--wb-border); }
.tag.pos { background: var(--green-bg); color: var(--green); border-color: var(--green-border); }
.tag.neg { background: var(--red-bg); color: var(--red); border-color: var(--red-border); }
.tag.lot { background: var(--tag-bg); color: var(--text-soft); border-color: var(--border); font-weight: 500; }
.lots-inline { display: inline-flex; align-items: center; gap: 5px; }

.filter-pills { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.pill {
  display: inline-flex; align-items: center; gap: 5px;
  background: var(--accent-soft); color: var(--accent); border: 1px solid var(--ozon-border);
  padding: 2px 8px; border-radius: 4px; font-size: 11.5px; font-weight: 500;
}
.pill button {
  border: none; background: transparent; color: inherit; cursor: pointer;
  padding: 0; font-weight: 700; line-height: 1;
}

.lot-bar { width: 52px; height: 4px; background: var(--bg); border-radius: 2px; overflow: hidden; display: inline-block; vertical-align: middle; margin-right: 6px; }
.lot-bar > i { display: block; height: 100%; background: var(--accent); }

.empty { color: var(--muted); font-size: 12.5px; padding: 24px 14px; text-align: center; }

/* Custom Minimalist Tooltip */
.tooltip {
  position: fixed;
  z-index: 80;
  pointer-events: none;
  max-width: 260px;
  padding: 6px 9px;
  border-radius: 4px;
  background: var(--tip-bg);
  border: 1px solid var(--tip-border);
  color: var(--tip-text);
  font-size: 11.5px;
  line-height: 1.35;
  box-shadow: var(--shadow);
  opacity: 0;
  transform: translateY(3px);
  transition: opacity 0.12s ease, transform 0.12s ease;
}
.tooltip.visible { opacity: 1; transform: translateY(0); }

.drawer-backdrop {
  position: fixed; inset: 0; background: var(--backdrop);
  opacity: 0; pointer-events: none; transition: opacity 0.16s ease; z-index: 40;
}
.drawer-backdrop.open { opacity: 1; pointer-events: auto; }
.drawer {
  position: fixed; top: 0; right: 0; bottom: 0; width: min(440px, 100vw);
  background: var(--surface); border-left: 1px solid var(--border);
  box-shadow: var(--shadow); z-index: 50;
  transform: translateX(100%); transition: transform 0.18s cubic-bezier(0.16, 1, 0.3, 1);
  display: flex; flex-direction: column;
}
.drawer.open { transform: translateX(0); }
.drawer-head {
  display: flex; align-items: center; justify-content: space-between;
  padding: 12px 16px; background: var(--surface-head); border-bottom: 1px solid var(--border);
}
.drawer-head h3 { margin: 0; font-size: 14px; font-weight: 600; }
.drawer-body { padding: 16px; overflow-y: auto; flex: 1; display: flex; flex-direction: column; gap: 12px; }

.form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.field { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.field.full { grid-column: 1 / -1; }
.field label { font-size: 11.5px; color: var(--text-soft); font-weight: 500; }
.field input, .field select {
  width: 100%; height: 32px; padding: 0 9px; border-radius: 4px;
  border: 1px solid var(--border); background: var(--surface-input); color: var(--text);
  outline: none; transition: border-color 0.12s ease;
}
.field input:focus, .field select:focus { border-color: var(--accent); }
.preview-box {
  background: var(--surface-head); border: 1px solid var(--border); border-radius: 4px;
  padding: 9px 12px; font-size: 12px; display: flex; justify-content: space-between; gap: 8px; color: var(--muted);
}
.preview-box b { color: var(--text); white-space: nowrap; }
.form-msg { font-size: 12px; min-height: 16px; }
.form-msg.err { color: var(--red); }
.form-msg.ok { color: var(--green); }

.wf-list { border: 1px solid var(--border); border-radius: 4px; overflow: hidden; }
.wf-row {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding: 9px 12px; border-bottom: 1px solid var(--border); font-size: 12.5px;
  background: var(--surface);
}
.wf-row:last-child { border-bottom: none; }
.wf-row.sub { background: var(--surface-head); padding-left: 22px; font-size: 12px; color: var(--text-soft); }
.wf-row.total { background: var(--surface-head); font-weight: 600; font-size: 13px; }

.toast {
  position: fixed; bottom: 16px; right: 20px;
  background: var(--surface-head); color: var(--text); border: 1px solid var(--border-strong);
  box-shadow: var(--shadow); padding: 9px 14px; border-radius: 4px;
  font-size: 12.5px; font-weight: 500; opacity: 0; pointer-events: none;
  transform: translateY(12px); transition: opacity 0.18s ease, transform 0.18s ease; z-index: 60;
}
.toast.show { opacity: 1; transform: translateY(0); }
.toast.ok { border-left: 3px solid var(--green); }

@media (max-width: 1120px) {
  html, body { height: auto; min-height: 100%; }
  .stat-strip { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .stat-cell { border-bottom: 1px solid var(--border); }
  .stat-cell:nth-child(3n) { border-right: none; }
  .stat-cell:nth-child(n+4) { border-bottom: none; }
  .summary-row { grid-template-columns: 1fr; }
}

@media (max-width: 720px) {
  .mp-split { grid-template-columns: 1fr; }
  .exp-vertical { border-left: none; border-top: 1px solid var(--border); }
}

@media (max-width: 640px) {
  .navbar-inner { padding: 10px 12px; }
  .container { padding: 12px 12px 20px; gap: 12px; }
  .toolbar { width: 100%; justify-content: space-between; }
  .tool-group { width: 100%; flex-wrap: wrap; }
  .date-picker-wrap { flex: 1; }
  .date-trigger { width: 100%; justify-content: space-between; }
  .dp-popover { left: 0; right: 0; flex-direction: column; width: min(340px, calc(100vw - 24px)); }
  .dp-presets { width: 100%; flex-direction: row; flex-wrap: wrap; border-right: none; border-bottom: 1px solid var(--border); }
  .dp-calendars { justify-content: center; }
  .dp-cal:first-child { display: none; }
  .stat-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .stat-cell { padding: 11px 12px; border-right: 1px solid var(--border); border-bottom: 1px solid var(--border); }
  .stat-cell:nth-child(2n) { border-right: none; }
  .stat-cell:nth-child(3n) { border-right: 1px solid var(--border); }
  .stat-cell:last-child { grid-column: 1 / -1; border-right: none; border-bottom: none; }
  .stat-val { font-size: 17px; }
  .form-grid { grid-template-columns: 1fr; }
  .toast { left: 12px; right: 12px; bottom: 12px; }
}
</style>
</head>
<body>
<header class="navbar">
  <div class="navbar-inner">
    <div class="brand">
      <div class="brand-mark" aria-hidden="true">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square">
          <path d="M2 12.5V3.5M6 12.5V7M10 12.5V5M14 12.5V2"/>
        </svg>
      </div>
      <h1>EXPIM</h1>
    </div>

    <div class="toolbar">
      <div class="tool-group">
        <div class="date-picker-wrap" id="date-picker-wrap">
          <button type="button" class="date-trigger" id="dp-trigger" data-tip="Выбрать период отчёта">
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
              <rect x="2" y="3" width="12" height="11" rx="1.5"/><path d="M2 6.5h12M5.5 1.5v3M10.5 1.5v3"/>
            </svg>
            <span id="dp-label">01.12.2025 - 31.12.2025</span>
            <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M4 6l4 4 4-4"/></svg>
          </button>
          <div class="dp-popover" id="dp-popover">
            <div class="dp-presets" id="dp-presets">
              <button type="button" class="dp-preset" data-preset="today">Сегодня</button>
              <button type="button" class="dp-preset" data-preset="yesterday">Вчера</button>
              <button type="button" class="dp-preset" data-preset="week">Неделя</button>
              <button type="button" class="dp-preset active" data-preset="month">Месяц</button>
              <button type="button" class="dp-preset" data-preset="quarter">Квартал</button>
              <button type="button" class="dp-preset" data-preset="year">Год</button>
            </div>
            <div class="dp-calendars" id="dp-calendars"></div>
          </div>
        </div>
      </div>

      <div class="tool-group">
        <button id="btn-open-receipt" class="btn" data-tip="Добавить новое поступление товара">
          <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M8 3v10M3 8h10"/></svg>
          Поступление
        </button>
        <button id="btn-open-sale" class="btn primary" data-tip="Провести продажу со списанием FIFO">
          <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M8 3v10M3 8h10"/></svg>
          Продажа
        </button>
        <button id="btn-reset" class="btn icon-only" data-tip="Сбросить к тестовым данным EXPIM" aria-label="Сброс">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M2.5 8a5.5 5.5 0 1 1 1.4 3.7"/><path d="M2.5 4.5v3.5H6"/>
          </svg>
        </button>
        <button id="btn-theme" class="btn icon-only" data-tip="Переключить тему интерфейса" aria-label="Тема"></button>
      </div>
    </div>
  </div>
</header>

<div class="container">
  <section class="stat-strip" id="kpis"></section>

  <section class="summary-row">
    <div class="panel">
      <div class="panel-head">
        <div class="panel-title-group">
          <h2>Прибыль по товарам</h2>
          <span class="info-ico" data-tip="Клик - фильтр">
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="8" cy="8" r="6"/><path d="M8 7.5v3.5M8 5.2v.2"/></svg>
          </span>
        </div>
        <button class="btn xs" id="btn-export-product" data-tip="Экспорт таблицы в XLSX">
          <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M8 2.5v8M5 7.5l3 3 3-3M2.5 12.5h11"/>
          </svg>
          XLSX
        </button>
      </div>
      <div class="table-wrap" id="by-product"></div>
    </div>

    <div class="panel">
      <div class="panel-head">
        <div class="panel-title-group">
          <h2>Маркетплейсы и расходы</h2>
          <span class="info-ico" data-tip="Клик по строке - фильтр, клик по расходам - детализация">
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="8" cy="8" r="6"/><path d="M8 7.5v3.5M8 5.2v.2"/></svg>
          </span>
        </div>
        <button class="btn xs" id="btn-export-marketplace" data-tip="Экспорт таблицы в XLSX">
          <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M8 2.5v8M5 7.5l3 3 3-3M2.5 12.5h11"/>
          </svg>
          XLSX
        </button>
      </div>
      <div class="mp-split">
        <div class="table-wrap" id="by-marketplace"></div>
        <div class="exp-vertical" id="expenses-bar"></div>
      </div>
    </div>
  </section>

  <section class="panel main-panel">
    <div class="panel-head">
      <div class="tabs-wrap">
        <div class="tabs" role="tablist">
          <button class="tab active" data-tab="sales">Продажи и FIFO <span class="tab-badge" id="cnt-sales">0</span></button>
          <button class="tab" data-tab="inventory">Остатки <span class="tab-badge" id="cnt-inv">0</span></button>
          <button class="tab" data-tab="receipts">Поступления <span class="tab-badge" id="cnt-rec">0</span></button>
        </div>
        <span class="info-ico" id="main-tip" data-tip="Клик по строке - детализация FIFO">
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="8" cy="8" r="6"/><path d="M8 7.5v3.5M8 5.2v.2"/></svg>
        </span>
      </div>
      <div class="panel-actions">
        <div class="filter-pills" id="active-filters"></div>
        <div class="search-box" id="table-search-box">
          <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14"/></svg>
          <input type="search" id="table-search" placeholder="Поиск по таблице" aria-label="Поиск по таблице">
        </div>
        <button class="btn xs" id="btn-export-main" data-tip="Экспорт текущей таблицы в XLSX">
          <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M8 2.5v8M5 7.5l3 3 3-3M2.5 12.5h11"/>
          </svg>
          XLSX
        </button>
      </div>
    </div>
    <div class="table-wrap" id="main-panel"></div>
    <div class="pagination-bar" id="pagination-bar"></div>
  </section>
</div>

<div class="drawer-backdrop" id="drawer-backdrop"></div>
<aside class="drawer" id="drawer" aria-hidden="true">
  <div class="drawer-head">
    <h3 id="drawer-title"></h3>
    <button class="btn subtle icon-only" id="drawer-close" data-tip="Закрыть панель (Esc)" aria-label="Закрыть">
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
        <path d="M4 4l8 8M12 4l-8 8"/>
      </svg>
    </button>
  </div>
  <div class="drawer-body" id="drawer-body"></div>
</aside>

<div class="tooltip" id="tooltip" role="tooltip"></div>
<div class="toast" id="toast"></div>
${staticScript}
<script>
const apiFetch = (url, opts) => (window.__EXPIM_STATIC_FETCH__ ? window.__EXPIM_STATIC_FETCH__(url, opts) : fetch(url, opts));
const APP_NAME = "EXPIM";
const DEFAULT_FROM = "2025-12-01";
const DEFAULT_TO = "2025-12-31";
const PAGE_SIZE = 6;

const ICON_SUN = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="8" cy="8" r="3"/><path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1"/></svg>';
const ICON_MOON = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M13.2 10.1A5.5 5.5 0 0 1 5.9 2.8a5.5 5.5 0 1 0 7.3 7.3z"/></svg>';

const state = {
  report: null,
  tab: "sales",
  filterFrom: DEFAULT_FROM,
  filterTo: DEFAULT_TO,
  activePreset: "month",
  dpLeftYear: 2025,
  dpLeftMonth: 10, // November 2025
  dpRightYear: 2025,
  dpRightMonth: 11, // December 2025
  dpDraftStart: null,
  dpHoverDate: null,
  filterProductId: null,
  filterMarketplace: null,
  search: "",
  page: 1,
  sort: {
    sales: { key: "date", dir: "desc" },
    inventory: { key: "value", dir: "desc" },
    receipts: { key: "date", dir: "desc" },
    byProduct: { key: "profit", dir: "desc" },
    byMarketplace: { key: "profit", dir: "desc" },
  },
};

const fmtMoney = (v) => new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 }).format(v) + "\u00a0₽";
const fmtPct = (v) => new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 }).format(v) + "%";
const fmtDate = (iso) => {
  const [y, m, d] = iso.split("-");
  return d && m ? d + "." + m + "." + y : iso;
};
const esc = (s) => String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const mpLabel = (mp) => mp === "ozon" ? "Ozon" : "WB";

// Custom Tooltip controller
const tipEl = document.getElementById("tooltip");
let tipTarget = null;

function positionTip(target) {
  const rect = target.getBoundingClientRect();
  const tw = tipEl.offsetWidth;
  const th = tipEl.offsetHeight;
  let left = rect.left + rect.width / 2 - tw / 2;
  left = Math.max(8, Math.min(left, window.innerWidth - tw - 8));
  let top = rect.top - th - 8;
  if (top < 8) top = rect.bottom + 8;
  tipEl.style.left = left + "px";
  tipEl.style.top = top + "px";
}

function showTip(target) {
  const text = target.getAttribute("data-tip");
  if (!text) return;
  tipTarget = target;
  tipEl.textContent = text;
  tipEl.classList.add("visible");
  positionTip(target);
}

function hideTip() {
  tipTarget = null;
  tipEl.classList.remove("visible");
}

document.addEventListener("pointerover", (e) => {
  const el = e.target instanceof Element ? e.target.closest("[data-tip]") : null;
  if (el && el !== tipTarget) showTip(el);
});
document.addEventListener("pointerout", (e) => {
  if (!tipTarget) return;
  const next = e.relatedTarget instanceof Element ? e.relatedTarget.closest("[data-tip]") : null;
  if (next !== tipTarget) hideTip();
});
document.addEventListener("focusin", (e) => {
  const el = e.target instanceof Element ? e.target.closest("[data-tip]") : null;
  if (el) showTip(el);
});
document.addEventListener("focusout", hideTip);
window.addEventListener("scroll", hideTip, true);

// Sorting engine
function sortRows(rows, tableKey) {
  const { key, dir } = state.sort[tableKey];
  const mult = dir === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const va = a[key];
    const vb = b[key];
    if (typeof va === "number" && typeof vb === "number") return (va - vb) * mult;
    return String(va ?? "").localeCompare(String(vb ?? ""), "ru") * mult;
  });
}

function toggleSort(tableKey, colKey) {
  const cur = state.sort[tableKey];
  if (cur.key === colKey) cur.dir = cur.dir === "desc" ? "asc" : "desc";
  else state.sort[tableKey] = { key: colKey, dir: colKey.includes("Name") || colKey === "marketplace" ? "asc" : "desc" };
  state.page = 1;
  render();
}

function thCell(tableKey, colKey, label, isNum = false) {
  const cur = state.sort[tableKey];
  const isSorted = cur.key === colKey;
  const ico = isSorted ? (cur.dir === "asc" ? "↑" : "↓") : "↕";
  const cls = "sortable" + (isNum ? " num" : "") + (isSorted ? " sorted" : "");
  return '<th class="' + cls + '" data-sort-table="' + tableKey + '" data-sort-key="' + colKey + '">' +
    esc(label) + '<span class="sort-ico">' + ico + '</span></th>';
}

function bindSortHeaders(container) {
  container.querySelectorAll("th[data-sort-table]").forEach((th) => {
    th.onclick = () => toggleSort(th.dataset.sortTable, th.dataset.sortKey);
  });
}

// Filtering + Search + Pagination helpers
function getBaseFiltered(r) {
  const sales = r.sales.filter((s) =>
    (state.filterProductId === null || s.productId === state.filterProductId) &&
    (state.filterMarketplace === null || s.marketplace === state.filterMarketplace)
  );
  const receipts = r.receipts.filter((rec) =>
    state.filterProductId === null || rec.productId === state.filterProductId
  );
  const inventory = r.inventory.filter((inv) =>
    state.filterProductId === null || inv.productId === state.filterProductId
  );
  return { sales, receipts, inventory };
}

function matchesSearch(tab, row, query) {
  if (!query) return true;
  const q = query.toLowerCase();
  if (tab === "sales") {
    return (
      fmtDate(row.date).toLowerCase().includes(q) ||
      mpLabel(row.marketplace).toLowerCase().includes(q) ||
      row.productName.toLowerCase().includes(q) ||
      String(row.revenue).includes(q) ||
      String(row.profit).includes(q)
    );
  }
  if (tab === "inventory") {
    return (
      row.productName.toLowerCase().includes(q) ||
      String(row.quantity).includes(q) ||
      String(row.value).includes(q)
    );
  }
  return (
    fmtDate(row.date).toLowerCase().includes(q) ||
    row.productName.toLowerCase().includes(q) ||
    String(row.unitCost).includes(q) ||
    String(row.totalCost).includes(q)
  );
}

// XLSX Export (strictly 1-to-1 with current visible table: filters + search + sort)
function exportTimestamp() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return pad(now.getDate()) + "." + pad(now.getMonth() + 1) + "." + now.getFullYear() + " " + pad(now.getHours()) + " " + pad(now.getMinutes());
}

async function exportTableXlsx(tableKey) {
  const r = state.report;
  if (!r) return;
  const { sales, receipts, inventory } = getBaseFiltered(r);
  const q = state.search.trim();

  let scope = "";
  let headers = [];
  let rows = [];

  if (tableKey === "sales") {
    scope = "Продажи и FIFO";
    headers = ["Дата", "МП", "Товар", "Шт", "Выручка", "FIFO", "Расходы", "Прибыль"];
    rows = sortRows(sales.filter((row) => matchesSearch("sales", row, q)), "sales").map((s) => [
      fmtDate(s.date), mpLabel(s.marketplace), s.productName, s.quantity, s.revenue, s.cogs, s.totalExpenses, s.profit
    ]);
  } else if (tableKey === "inventory") {
    scope = "Остатки";
    headers = ["Товар", "Остаток", "Средняя себестоимость", "Стоимость", "Оставшиеся партии FIFO"];
    rows = sortRows(inventory.filter((row) => matchesSearch("inventory", row, q)), "inventory").map((item) => [
      item.productName,
      item.quantity,
      item.averageCost,
      item.value,
      item.lots.map((l) => l.remainingQuantity + " шт x " + l.unitCost + " (" + fmtDate(l.date) + ")").join("; "),
    ]);
  } else if (tableKey === "receipts") {
    scope = "Поступления";
    headers = ["Дата", "Товар", "Количество", "Закупка", "Сумма", "Остаток партии"];
    rows = sortRows(receipts.filter((row) => matchesSearch("receipts", row, q)), "receipts").map((rec) => [
      fmtDate(rec.date), rec.productName, rec.quantity, rec.unitCost, rec.totalCost, rec.remainingQuantity
    ]);
  } else if (tableKey === "byProduct") {
    scope = "Прибыль по товарам";
    headers = ["Товар", "Шт", "Выручка", "Прибыль", "Маржа %"];
    rows = sortRows(r.byProduct, "byProduct").map((p) => [
      p.productName, p.soldQuantity, p.revenue, p.profit, p.marginPct
    ]);
  } else if (tableKey === "byMarketplace") {
    scope = "Маркетплейсы";
    headers = ["Площадка", "Шт", "Выручка", "Расходы", "Прибыль"];
    rows = sortRows(r.byMarketplace, "byMarketplace").map((m) => [
      mpLabel(m.marketplace), m.soldQuantity, m.revenue, m.totalExpenses, m.profit
    ]);
  }

  const fileName = APP_NAME + ". " + scope + ". " + exportTimestamp() + ".xlsx";
  const res = await apiFetch("/api/export/xlsx", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sheetName: scope, headers, rows }),
  });
  if (!res.ok) {
    showToast("Не удалось сформировать XLSX");
    return;
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast('Экспортировано: "' + fileName + '"');
}

document.getElementById("btn-export-main").onclick = () => exportTableXlsx(state.tab);
document.getElementById("btn-export-product").onclick = () => exportTableXlsx("byProduct");
document.getElementById("btn-export-marketplace").onclick = () => exportTableXlsx("byMarketplace");

document.getElementById("table-search").oninput = (e) => {
  state.search = e.target.value;
  state.page = 1;
  render();
};

// Theme (dark by default)
function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  document.getElementById("btn-theme").innerHTML = theme === "dark" ? ICON_SUN : ICON_MOON;
  try { localStorage.setItem("expim-theme", theme); } catch {}
}
applyTheme((() => {
  try { return localStorage.getItem("expim-theme") || "dark"; } catch { return "dark"; }
})());
document.getElementById("btn-theme").onclick = () => {
  const current = document.documentElement.getAttribute("data-theme");
  applyTheme(current === "dark" ? "light" : "dark");
};

let toastTimer = null;
function showToast(text) {
  const el = document.getElementById("toast");
  el.textContent = text;
  el.className = "toast ok show";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.className = "toast"; }, 2800);
}

function openDrawer(title, html) {
  hideTip();
  document.getElementById("drawer-title").textContent = title;
  document.getElementById("drawer-body").innerHTML = html;
  document.getElementById("drawer-backdrop").classList.add("open");
  const d = document.getElementById("drawer");
  d.classList.add("open");
  d.setAttribute("aria-hidden", "false");
}
function closeDrawer() {
  document.getElementById("drawer-backdrop").classList.remove("open");
  const d = document.getElementById("drawer");
  d.classList.remove("open");
  d.setAttribute("aria-hidden", "true");
}
document.getElementById("drawer-close").onclick = closeDrawer;
document.getElementById("drawer-backdrop").onclick = closeDrawer;
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeDrawer(); });

async function loadReport() {
  const from = state.filterFrom;
  const to = state.filterTo;
  document.getElementById("dp-label").textContent = fmtDate(from) + " - " + fmtDate(to);
  const params = new URLSearchParams();
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  const qs = params.toString();
  const res = await apiFetch("/api/report" + (qs ? "?" + qs : ""));
  const data = await res.json();
  if (!res.ok) {
    showToast(data.error || "Ошибка загрузки отчёта");
    return;
  }
  state.report = data;
  render();
}

function render() {
  const r = state.report;
  if (!r) return;
  renderKpis(r.summary);
  renderByProduct(r.byProduct);
  renderByMarketplace(r.byMarketplace, r.summary);
  renderMainPanel(r);
}

function renderKpis(s) {
  const profitCls = s.profit >= 0 ? "profit" : "loss";
  document.getElementById("kpis").innerHTML = [
    statCell("Выручка", fmtMoney(s.revenue), "Итого продажи за период"),
    statCell("Себестоимость (FIFO)", fmtMoney(s.cogs), "Списание по партиям закупки"),
    statCell("Расходы МП", fmtMoney(s.totalExpenses), "Ком. " + fmtMoney(s.commission) + " · Лог. " + fmtMoney(s.logistics) + " · Рекл. " + fmtMoney(s.ads)),
    statCell("Чистая прибыль", fmtMoney(s.profit), "Маржинальность " + fmtPct(s.marginPct), profitCls),
    statCell("Товарные остатки", fmtMoney(s.inventoryValue), s.inventoryQuantity + " шт на складе", "interactive", "kpi-inv"),
  ].join("");
  const invCard = document.getElementById("kpi-inv");
  if (invCard) invCard.onclick = () => switchTab("inventory");
}

function statCell(label, val, sub, cls = "", id = "", tip = "") {
  return '<div class="stat-cell ' + cls + '"' + (id ? ' id="' + id + '"' : "") + (tip ? ' data-tip="' + esc(tip) + '"' : "") + '>' +
    '<div class="stat-label">' + esc(label) + '</div>' +
    '<div class="stat-val">' + esc(val) + '</div>' +
    '<div class="stat-sub">' + esc(sub) + '</div>' +
  '</div>';
}

function switchTab(tab) {
  state.tab = tab;
  state.page = 1;
  state.search = "";
  document.getElementById("table-search").value = "";
  document.querySelectorAll(".tab").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === tab);
  });
  const tipMap = {
    sales: "Клик по строке - детализация FIFO",
    inventory: "Оценка остатков по партиям FIFO",
    receipts: "Хронология поступлений для списания FIFO",
  };
  document.getElementById("main-tip").setAttribute("data-tip", tipMap[tab] || "");
  render();
}
document.querySelectorAll(".tab").forEach((btn) => {
  btn.onclick = () => switchTab(btn.dataset.tab);
});

function renderByProduct(rows) {
  const el = document.getElementById("by-product");
  if (!rows.length) { el.innerHTML = '<div class="empty">Нет продаж за выбранный период</div>'; return; }
  const sorted = sortRows(rows, "byProduct");
  el.innerHTML = '<table><thead><tr>' +
    thCell("byProduct", "productName", "Товар") +
    thCell("byProduct", "soldQuantity", "Шт", true) +
    thCell("byProduct", "revenue", "Выручка", true) +
    thCell("byProduct", "profit", "Прибыль", true) +
    thCell("byProduct", "marginPct", "Маржа", true) +
  '</tr></thead><tbody>' +
    sorted.map((p) => {
      const active = state.filterProductId === p.productId ? " row-active" : "";
      const cls = p.profit >= 0 ? "pos" : "neg";
      return '<tr class="row-click' + active + '" data-product="' + p.productId + '">' +
        '<td><b>' + esc(p.productName) + '</b></td>' +
        '<td class="num">' + p.soldQuantity + '</td>' +
        '<td class="num">' + fmtMoney(p.revenue) + '</td>' +
        '<td class="num"><span class="tag ' + cls + '">' + fmtMoney(p.profit) + '</span></td>' +
        '<td class="num">' + fmtPct(p.marginPct) + '</td>' +
      '</tr>';
    }).join("") + '</tbody></table>';
  bindSortHeaders(el);
  el.querySelectorAll("tr[data-product]").forEach((tr) => {
    tr.onclick = () => {
      const id = Number(tr.dataset.product);
      state.filterProductId = state.filterProductId === id ? null : id;
      state.page = 1;
      render();
    };
  });
}

function renderByMarketplace(rows, s) {
  const el = document.getElementById("by-marketplace");
  const expEl = document.getElementById("expenses-bar");
  if (!rows.length) {
    el.innerHTML = '<div class="empty">Нет продаж за выбранный период</div>';
    expEl.innerHTML = '<div class="empty" style="padding:12px">Нет расходов</div>';
    return;
  }
  const sorted = sortRows(rows, "byMarketplace");
  el.innerHTML = '<table><thead><tr>' +
    thCell("byMarketplace", "marketplace", "Площадка") +
    thCell("byMarketplace", "soldQuantity", "Шт", true) +
    thCell("byMarketplace", "revenue", "Выручка", true) +
    thCell("byMarketplace", "totalExpenses", "Расходы", true) +
    thCell("byMarketplace", "profit", "Прибыль", true) +
  '</tr></thead><tbody>' +
    sorted.map((m) => {
      const active = state.filterMarketplace === m.marketplace ? " row-active" : "";
      const cls = m.profit >= 0 ? "pos" : "neg";
      return '<tr class="row-click' + active + '" data-mp="' + m.marketplace + '">' +
        '<td><span class="tag ' + m.marketplace + '">' + mpLabel(m.marketplace) + '</span></td>' +
        '<td class="num">' + m.soldQuantity + '</td>' +
        '<td class="num">' + fmtMoney(m.revenue) + '</td>' +
        '<td class="num">' + fmtMoney(m.totalExpenses) + '</td>' +
        '<td class="num"><span class="tag ' + cls + '">' + fmtMoney(m.profit) + '</span></td>' +
      '</tr>';
    }).join("") + '</tbody></table>';
  bindSortHeaders(el);
  el.querySelectorAll("tr[data-mp]").forEach((tr) => {
    tr.onclick = () => {
      const mp = tr.dataset.mp;
      state.filterMarketplace = state.filterMarketplace === mp ? null : mp;
      state.page = 1;
      render();
    };
  });

  const total = s.totalExpenses;
  if (total > 0) {
    const pC = (s.commission / total) * 100;
    const pL = (s.logistics / total) * 100;
    const pA = (s.ads / total) * 100;
    expEl.innerHTML =
      '<div class="vbar-track">' +
        '<div class="vbar-seg" data-exp-type="commission" style="height:' + pC + '%;background:var(--accent)" data-tip="Комиссия: ' + fmtMoney(s.commission) + ' (' + fmtPct(pC) + ')"></div>' +
        '<div class="vbar-seg" data-exp-type="logistics" style="height:' + pL + '%;background:var(--amber)" data-tip="Логистика: ' + fmtMoney(s.logistics) + ' (' + fmtPct(pL) + ')"></div>' +
        '<div class="vbar-seg" data-exp-type="ads" style="height:' + pA + '%;background:var(--slate-bar)" data-tip="Реклама: ' + fmtMoney(s.ads) + ' (' + fmtPct(pA) + ')"></div>' +
      '</div>' +
      '<div class="exp-list">' +
        '<div class="exp-item" data-exp-type="commission" data-tip="Детализация комиссии"><span class="exp-item-left"><i style="background:var(--accent)"></i>Комиссия</span><span class="exp-item-val">' + fmtMoney(s.commission) + '<span>' + fmtPct(pC) + '</span></span></div>' +
        '<div class="exp-item" data-exp-type="logistics" data-tip="Детализация логистики"><span class="exp-item-left"><i style="background:var(--amber)"></i>Логистика</span><span class="exp-item-val">' + fmtMoney(s.logistics) + '<span>' + fmtPct(pL) + '</span></span></div>' +
        '<div class="exp-item" data-exp-type="ads" data-tip="Детализация рекламы"><span class="exp-item-left"><i style="background:var(--slate-bar)"></i>Реклама</span><span class="exp-item-val">' + fmtMoney(s.ads) + '<span>' + fmtPct(pA) + '</span></span></div>' +
      '</div>';
    expEl.querySelectorAll("[data-exp-type]").forEach((node) => {
      node.onclick = () => openExpenseInspector(node.dataset.expType);
    });
  } else {
    expEl.innerHTML = '<div class="empty" style="padding:12px">Нет расходов</div>';
  }
}

function renderPagination(totalItems, totalPages) {
  const bar = document.getElementById("pagination-bar");
  if (totalPages <= 1) {
    bar.classList.remove("visible");
    bar.innerHTML = "";
    return;
  }
  const start = (state.page - 1) * PAGE_SIZE + 1;
  const end = Math.min(state.page * PAGE_SIZE, totalItems);
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
  bar.classList.add("visible");
  bar.innerHTML =
    '<span>' + start + '-' + end + ' из ' + totalItems + '</span>' +
    '<div class="page-controls">' +
      '<button class="btn page-btn" data-page="' + (state.page - 1) + '"' + (state.page <= 1 ? " disabled" : "") + '>‹</button>' +
      pages.map((p) => '<button class="btn page-btn' + (p === state.page ? " active" : "") + '" data-page="' + p + '">' + p + '</button>').join("") +
      '<button class="btn page-btn" data-page="' + (state.page + 1) + '"' + (state.page >= totalPages ? " disabled" : "") + '>›</button>' +
    '</div>';
  bar.querySelectorAll("button[data-page]").forEach((btn) => {
    btn.onclick = () => {
      const target = Number(btn.dataset.page);
      if (target >= 1 && target <= totalPages) {
        state.page = target;
        render();
      }
    };
  });
}

function renderMainPanel(r) {
  const pills = [];
  if (state.filterProductId !== null) {
    const p = r.products.find((x) => x.id === state.filterProductId);
    pills.push('<span class="pill">Товар: ' + esc(p ? p.name : state.filterProductId) + ' <button onclick="state.filterProductId=null;state.page=1;render()">×</button></span>');
  }
  if (state.filterMarketplace !== null) {
    pills.push('<span class="pill">' + mpLabel(state.filterMarketplace) + ' <button onclick="state.filterMarketplace=null;state.page=1;render()">×</button></span>');
  }
  document.getElementById("active-filters").innerHTML = pills.join("");

  const { sales, receipts, inventory } = getBaseFiltered(r);

  document.getElementById("cnt-sales").textContent = String(sales.length);
  document.getElementById("cnt-inv").textContent = String(inventory.reduce((sum, x) => sum + x.quantity, 0)) + " шт";
  document.getElementById("cnt-rec").textContent = String(receipts.length);

  const rawList = state.tab === "sales" ? sales : state.tab === "inventory" ? inventory : receipts;
  const searchBox = document.getElementById("table-search-box");
  const showSearch = rawList.length > PAGE_SIZE || state.search.trim() !== "";
  searchBox.classList.toggle("visible", showSearch);

  const q = state.search.trim();
  const searched = rawList.filter((row) => matchesSearch(state.tab, row, q));
  const sorted = sortRows(searched, state.tab);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  if (state.page > totalPages) state.page = totalPages;
  const pageSlice = sorted.slice((state.page - 1) * PAGE_SIZE, state.page * PAGE_SIZE);

  renderPagination(sorted.length, totalPages);

  const host = document.getElementById("main-panel");

  if (state.tab === "sales") {
    if (!pageSlice.length) {
      host.innerHTML = '<div class="empty">Нет продаж по выбранным условиям</div>';
      return;
    }
    host.innerHTML = '<table><thead><tr>' +
      thCell("sales", "date", "Дата") +
      thCell("sales", "marketplace", "МП") +
      thCell("sales", "productName", "Товар") +
      thCell("sales", "quantity", "Шт", true) +
      thCell("sales", "revenue", "Выручка", true) +
      thCell("sales", "cogs", "FIFO", true) +
      thCell("sales", "totalExpenses", "Расходы", true) +
      thCell("sales", "profit", "Прибыль", true) +
    '</tr></thead><tbody>' +
      pageSlice.map((s) => {
        const cls = s.profit >= 0 ? "pos" : "neg";
        return '<tr class="row-click" data-sale-id="' + s.id + '">' +
          '<td>' + fmtDate(s.date) + '</td>' +
          '<td><span class="tag ' + s.marketplace + '">' + mpLabel(s.marketplace) + '</span></td>' +
          '<td><b>' + esc(s.productName) + '</b></td>' +
          '<td class="num">' + s.quantity + '</td>' +
          '<td class="num">' + fmtMoney(s.revenue) + '</td>' +
          '<td class="num">' + fmtMoney(s.cogs) + '</td>' +
          '<td class="num">' + fmtMoney(s.totalExpenses) + '</td>' +
          '<td class="num"><span class="tag ' + cls + '">' + fmtMoney(s.profit) + '</span></td>' +
        '</tr>';
      }).join("") + '</tbody></table>';
    bindSortHeaders(host);
    host.querySelectorAll("tr[data-sale-id]").forEach((tr) => {
      tr.onclick = () => {
        const sale = sales.find((x) => x.id === Number(tr.dataset.saleId));
        if (sale) openSaleInspector(sale);
      };
    });
    return;
  }

  if (state.tab === "inventory") {
    if (!pageSlice.length) {
      host.innerHTML = '<div class="empty">Нет остатков по выбранным условиям</div>';
      return;
    }
    host.innerHTML = '<table><thead><tr>' +
      thCell("inventory", "productName", "Товар") +
      thCell("inventory", "quantity", "Остаток", true) +
      thCell("inventory", "averageCost", "Ср. себест.", true) +
      thCell("inventory", "value", "Стоимость", true) +
      '<th>Оставшиеся партии FIFO</th>' +
    '</tr></thead><tbody>' +
      pageSlice.map((item) => {
        const lotsHtml = item.lots.length
          ? '<span class="lots-inline">' + item.lots.map((l) => '<span class="tag lot">' + l.remainingQuantity + ' шт × ' + fmtMoney(l.unitCost) + ' (' + fmtDate(l.date) + ')</span>').join("") + '</span>'
          : '<span style="color:var(--muted)">Нет остатков</span>';
        return '<tr>' +
          '<td><b>' + esc(item.productName) + '</b></td>' +
          '<td class="num">' + item.quantity + ' шт</td>' +
          '<td class="num">' + fmtMoney(item.averageCost) + '</td>' +
          '<td class="num"><b>' + fmtMoney(item.value) + '</b></td>' +
          '<td>' + lotsHtml + '</td>' +
        '</tr>';
      }).join("") + '</tbody></table>';
    bindSortHeaders(host);
    return;
  }

  if (!pageSlice.length) {
    host.innerHTML = '<div class="empty">Нет поступлений по выбранным условиям</div>';
    return;
  }
  host.innerHTML = '<table><thead><tr>' +
    thCell("receipts", "date", "Дата") +
    thCell("receipts", "productName", "Товар") +
    thCell("receipts", "quantity", "Кол-во", true) +
    thCell("receipts", "unitCost", "Закупка", true) +
    thCell("receipts", "totalCost", "Сумма", true) +
    thCell("receipts", "remainingQuantity", "Остаток партии", true) +
  '</tr></thead><tbody>' +
    pageSlice.map((rec) => {
      const pct = rec.quantity > 0 ? Math.round((rec.remainingQuantity / rec.quantity) * 100) : 0;
      return '<tr>' +
        '<td>' + fmtDate(rec.date) + '</td>' +
        '<td><b>' + esc(rec.productName) + '</b></td>' +
        '<td class="num">' + rec.quantity + ' шт</td>' +
        '<td class="num">' + fmtMoney(rec.unitCost) + '</td>' +
        '<td class="num">' + fmtMoney(rec.totalCost) + '</td>' +
        '<td class="num"><span class="lot-bar"><i style="width:' + pct + '%"></i></span>' + rec.remainingQuantity + ' / ' + rec.quantity + ' шт</td>' +
      '</tr>';
    }).join("") + '</tbody></table>';
  bindSortHeaders(host);
}

function openExpenseInspector(expType) {
  const r = state.report;
  if (!r) return;
  const labels = { commission: "Комиссия", logistics: "Логистика", ads: "Реклама" };
  const label = labels[expType] || expType;
  const rows = [...r.sales].sort((a, b) => (b[expType] || 0) - (a[expType] || 0));
  const total = rows.reduce((sum, s) => sum + (s[expType] || 0), 0);
  const itemsHtml = rows.map((s) => {
    const val = s[expType] || 0;
    const share = total > 0 ? (val / total) * 100 : 0;
    return '<div class="wf-row">' +
      '<div><b>' + esc(s.productName) + '</b> <span class="tag ' + s.marketplace + '">' + mpLabel(s.marketplace) + '</span>' +
      '<div style="font-size:11.5px;color:var(--muted)">' + fmtDate(s.date) + ' - ' + s.quantity + ' шт</div></div>' +
      '<div style="text-align:right"><b>' + fmtMoney(val) + '</b><div style="font-size:11.5px;color:var(--muted)">' + fmtPct(share) + '</div></div>' +
    '</div>';
  }).join("");
  openDrawer(
    "Детализация расходов - " + label,
    '<div class="wf-list">' +
      itemsHtml +
      '<div class="wf-row total"><span>Итого - ' + esc(label) + '</span><b>' + fmtMoney(total) + '</b></div>' +
    '</div>'
  );
}

function openSaleInspector(s) {
  const cls = s.profit >= 0 ? "pos" : "neg";
  const lotsHtml = s.allocations.map((a) =>
    '<div class="wf-row sub"><span>Партия от ' + fmtDate(a.receiptDate) + ' (' + a.quantity + ' шт × ' + fmtMoney(a.unitCost) + ')</span><span>-' + fmtMoney(a.totalCost) + '</span></div>'
  ).join("");
  openDrawer(
    "Детализация продажи - " + fmtDate(s.date),
    '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px">' +
      '<div><b style="font-size:14px">' + esc(s.productName) + '</b><div style="font-size:12px;color:var(--muted)">' + s.quantity + ' шт × ' + fmtMoney(s.unitPrice) + '</div></div>' +
      '<span class="tag ' + s.marketplace + '">' + mpLabel(s.marketplace) + '</span>' +
    '</div>' +
    '<div class="wf-list">' +
      '<div class="wf-row"><span>Выручка</span><b>' + fmtMoney(s.revenue) + '</b></div>' +
      '<div class="wf-row"><span>Себестоимость (FIFO)</span><b>-' + fmtMoney(s.cogs) + '</b></div>' +
      lotsHtml +
      '<div class="wf-row"><span>Расходы маркетплейса</span><b>-' + fmtMoney(s.totalExpenses) + '</b></div>' +
      '<div class="wf-row sub"><span>Комиссия</span><span>-' + fmtMoney(s.commission) + '</span></div>' +
      '<div class="wf-row sub"><span>Логистика</span><span>-' + fmtMoney(s.logistics) + '</span></div>' +
      '<div class="wf-row sub"><span>Реклама</span><span>-' + fmtMoney(s.ads) + '</span></div>' +
      '<div class="wf-row total"><span>Чистая прибыль (' + fmtPct(s.marginPct) + ')</span><span class="tag ' + cls + '">' + fmtMoney(s.profit) + '</span></div>' +
    '</div>'
  );
}

function productOptions() {
  return (state.report?.products || [])
    .map((p) => '<option value="' + p.id + '">' + esc(p.name) + ' (' + esc(p.sku) + ')</option>')
    .join("");
}

function openReceiptDrawer() {
  openDrawer(
    "Новое поступление товара",
    '<form id="drawer-receipt-form" style="display:flex;flex-direction:column;gap:12px">' +
      '<div class="form-grid">' +
        '<div class="field full"><label>Товар</label><select name="productId" required>' + productOptions() + '</select></div>' +
        '<div class="field"><label>Дата</label><input type="date" name="date" value="2025-12-08" required></div>' +
        '<div class="field"><label>Количество, шт</label><input type="number" name="quantity" min="1" step="1" value="2" required></div>' +
        '<div class="field full"><label>Цена закупки за ед, ₽</label><input type="number" name="unitCost" min="0" step="0.01" value="700" required></div>' +
      '</div>' +
      '<div class="preview-box"><span>Сумма партии</span><b id="rec-total">1\u00a0400\u00a0₽</b></div>' +
      '<div class="form-msg" id="drawer-msg"></div>' +
      '<button type="submit" class="btn primary" style="height:34px">Сохранить поступление</button>' +
    '</form>'
  );
  const form = document.getElementById("drawer-receipt-form");
  form.oninput = () => {
    const q = Number(form.quantity.value) || 0;
    const c = Number(form.unitCost.value) || 0;
    document.getElementById("rec-total").textContent = fmtMoney(q * c);
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    await submitDrawerForm("/api/receipts", {
      productId: Number(fd.get("productId")),
      date: String(fd.get("date")),
      quantity: Number(fd.get("quantity")),
      unitCost: Number(fd.get("unitCost")),
    }, "Поступление добавлено, FIFO пересчитан");
  };
}

function openSaleDrawer() {
  openDrawer(
    "Новая продажа",
    '<form id="drawer-sale-form" style="display:flex;flex-direction:column;gap:12px">' +
      '<div class="form-grid">' +
        '<div class="field"><label>Товар</label><select name="productId" required>' + productOptions() + '</select></div>' +
        '<div class="field"><label>Площадка</label><select name="marketplace" required><option value="ozon">Ozon</option><option value="wb">Wildberries</option></select></div>' +
        '<div class="field"><label>Дата</label><input type="date" name="date" value="2025-12-09" required></div>' +
        '<div class="field"><label>Количество, шт</label><input type="number" name="quantity" min="1" step="1" value="1" required></div>' +
        '<div class="field full"><label>Цена продажи за ед, ₽</label><input type="number" name="unitPrice" min="0" step="0.01" value="1500" required></div>' +
        '<div class="field"><label>Комиссия, ₽</label><input type="number" name="commission" min="0" step="0.01" value="150" required></div>' +
        '<div class="field"><label>Логистика, ₽</label><input type="number" name="logistics" min="0" step="0.01" value="60" required></div>' +
        '<div class="field full"><label>Реклама, ₽</label><input type="number" name="ads" min="0" step="0.01" value="90" required></div>' +
      '</div>' +
      '<div class="preview-box"><span>Выручка / Расходы МП</span><b id="sale-preview">1\u00a0500\u00a0₽ / 300\u00a0₽</b></div>' +
      '<div class="form-msg" id="drawer-msg"></div>' +
      '<button type="submit" class="btn primary" style="height:34px">Сохранить продажу</button>' +
    '</form>'
  );
  const form = document.getElementById("drawer-sale-form");
  form.oninput = () => {
    const rev = (Number(form.quantity.value) || 0) * (Number(form.unitPrice.value) || 0);
    const exp = (Number(form.commission.value) || 0) + (Number(form.logistics.value) || 0) + (Number(form.ads.value) || 0);
    document.getElementById("sale-preview").textContent = fmtMoney(rev) + " / " + fmtMoney(exp);
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    await submitDrawerForm("/api/sales", {
      productId: Number(fd.get("productId")),
      marketplace: String(fd.get("marketplace")),
      date: String(fd.get("date")),
      quantity: Number(fd.get("quantity")),
      unitPrice: Number(fd.get("unitPrice")),
      expenses: {
        commission: Number(fd.get("commission")),
        logistics: Number(fd.get("logistics")),
        ads: Number(fd.get("ads")),
      },
    }, "Продажа проведена, себестоимость FIFO списана");
  };
}

async function submitDrawerForm(url, payload, successText) {
  const msg = document.getElementById("drawer-msg");
  msg.className = "form-msg";
  msg.textContent = "Сохранение";
  const res = await apiFetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    msg.className = "form-msg err";
    const errText = String(data.error || "Ошибка сохранения");
    msg.textContent = errText.endsWith(".") ? errText.slice(0, -1) : errText;
    return;
  }
  closeDrawer();
  showToast(successText);
  await loadReport();
}

// Dual-calendar Date Range Picker
const MONTHS_RU = ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"];
const WEEKDAYS_RU = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

function toIso(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());
}

function getAnchorDate() {
  return new Date(2025, 11, 7);
}

function applyPresetRange(preset) {
  const anchor = getAnchorDate();
  const y = anchor.getFullYear();
  const m = anchor.getMonth();
  let from = new Date(anchor);
  let to = new Date(anchor);
  if (preset === "yesterday") {
    from.setDate(from.getDate() - 1);
    to = new Date(from);
  } else if (preset === "week") {
    from.setDate(from.getDate() - 6);
  } else if (preset === "month") {
    from = new Date(y, m, 1);
    to = new Date(y, m + 1, 0);
  } else if (preset === "quarter") {
    const qStart = Math.floor(m / 3) * 3;
    from = new Date(y, qStart, 1);
    to = new Date(y, qStart + 3, 0);
  } else if (preset === "year") {
    from = new Date(y, 0, 1);
    to = new Date(y, 11, 31);
  }
  state.filterFrom = toIso(from);
  state.filterTo = toIso(to);
  state.activePreset = preset;
  state.dpDraftStart = null;
  state.dpHoverDate = null;
  state.dpRightYear = to.getFullYear();
  state.dpRightMonth = to.getMonth();
  const prevM = new Date(state.dpRightYear, state.dpRightMonth - 1, 1);
  state.dpLeftYear = prevM.getFullYear();
  state.dpLeftMonth = prevM.getMonth();
  state.page = 1;
  closeDatePicker();
  loadReport();
}

function monthIndex(year, month) {
  return year * 12 + month;
}

function setCalendarMonth(side, year, month) {
  if (side === "left") {
    state.dpLeftYear = year;
    state.dpLeftMonth = month;
    if (monthIndex(state.dpLeftYear, state.dpLeftMonth) >= monthIndex(state.dpRightYear, state.dpRightMonth)) {
      const next = new Date(year, month + 1, 1);
      state.dpRightYear = next.getFullYear();
      state.dpRightMonth = next.getMonth();
    }
  } else {
    state.dpRightYear = year;
    state.dpRightMonth = month;
    if (monthIndex(state.dpRightYear, state.dpRightMonth) <= monthIndex(state.dpLeftYear, state.dpLeftMonth)) {
      const prev = new Date(year, month - 1, 1);
      state.dpLeftYear = prev.getFullYear();
      state.dpLeftMonth = prev.getMonth();
    }
  }
}

function renderCalendarMonth(year, month, side) {
  const firstDay = new Date(year, month, 1);
  const offset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevBtn = side === "left" ? '<button type="button" class="dp-nav" data-dp-nav="-1" aria-label="Предыдущий месяц">‹</button>' : '<span style="width:24px"></span>';
  const nextBtn = side === "right" ? '<button type="button" class="dp-nav" data-dp-nav="1" aria-label="Следующий месяц">›</button>' : '<span style="width:24px"></span>';

  const years = [2023, 2024, 2025, 2026, 2027, 2028];
  const monthOpts = MONTHS_RU.map((name, idx) => '<option value="' + idx + '"' + (idx === month ? " selected" : "") + '>' + name + '</option>').join("");
  const yearOpts = years.map((y) => '<option value="' + y + '"' + (y === year ? " selected" : "") + '>' + y + '</option>').join("");

  const start = state.dpDraftStart ?? state.filterFrom;
  const end = state.dpDraftStart ? (state.dpHoverDate ?? state.dpDraftStart) : state.filterTo;
  const rangeMin = start <= end ? start : end;
  const rangeMax = start <= end ? end : start;

  let cells = "";
  for (let i = 0; i < offset; i++) cells += '<span class="dp-day muted"></span>';
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = toIso(new Date(year, month, d));
    const isEdge = iso === rangeMin || iso === rangeMax;
    const isIn = iso > rangeMin && iso < rangeMax;
    const cls = "dp-day" + (isEdge ? " edge" : isIn ? " in-range" : "");
    cells += '<button type="button" class="' + cls + '" data-dp-date="' + iso + '">' + d + '</button>';
  }

  return '<div class="dp-cal">' +
    '<div class="dp-cal-head">' +
      prevBtn +
      '<div class="dp-selects">' +
        '<select class="dp-select" data-dp-side="' + side + '" data-dp-part="month" aria-label="Месяц">' + monthOpts + '</select>' +
        '<select class="dp-select" data-dp-side="' + side + '" data-dp-part="year" aria-label="Год">' + yearOpts + '</select>' +
      '</div>' +
      nextBtn +
    '</div>' +
    '<div class="dp-weekdays">' + WEEKDAYS_RU.map((w) => '<span>' + w + '</span>').join("") + '</div>' +
    '<div class="dp-days">' + cells + '</div>' +
  '</div>';
}

function updateRangeHighlight() {
  const start = state.dpDraftStart ?? state.filterFrom;
  const end = state.dpDraftStart ? (state.dpHoverDate ?? state.dpDraftStart) : state.filterTo;
  const rangeMin = start <= end ? start : end;
  const rangeMax = start <= end ? end : start;
  document.querySelectorAll("#dp-calendars [data-dp-date]").forEach((btn) => {
    const iso = btn.dataset.dpDate;
    btn.classList.toggle("edge", iso === rangeMin || iso === rangeMax);
    btn.classList.toggle("in-range", iso > rangeMin && iso < rangeMax);
  });
}

function renderDatePicker() {
  document.querySelectorAll("#dp-presets .dp-preset").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.preset === state.activePreset);
  });
  const host = document.getElementById("dp-calendars");
  host.innerHTML =
    renderCalendarMonth(state.dpLeftYear, state.dpLeftMonth, "left") +
    renderCalendarMonth(state.dpRightYear, state.dpRightMonth, "right");

  host.querySelectorAll("[data-dp-nav]").forEach((btn) => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const delta = Number(btn.dataset.dpNav);
      const nextL = new Date(state.dpLeftYear, state.dpLeftMonth + delta, 1);
      const nextR = new Date(state.dpRightYear, state.dpRightMonth + delta, 1);
      state.dpLeftYear = nextL.getFullYear();
      state.dpLeftMonth = nextL.getMonth();
      state.dpRightYear = nextR.getFullYear();
      state.dpRightMonth = nextR.getMonth();
      renderDatePicker();
    };
  });

  host.querySelectorAll("select[data-dp-side]").forEach((sel) => {
    sel.onclick = (e) => e.stopPropagation();
    sel.onchange = (e) => {
      e.stopPropagation();
      const side = sel.dataset.dpSide;
      const part = sel.dataset.dpPart;
      const val = Number(sel.value);
      if (side === "left") {
        setCalendarMonth("left", part === "year" ? val : state.dpLeftYear, part === "month" ? val : state.dpLeftMonth);
      } else {
        setCalendarMonth("right", part === "year" ? val : state.dpRightYear, part === "month" ? val : state.dpRightMonth);
      }
      renderDatePicker();
    };
  });

  host.querySelectorAll("[data-dp-date]").forEach((btn) => {
    btn.onmouseenter = () => {
      if (state.dpDraftStart) {
        state.dpHoverDate = btn.dataset.dpDate;
        updateRangeHighlight();
      }
    };
    btn.onclick = (e) => {
      e.stopPropagation();
      const picked = btn.dataset.dpDate;
      if (!state.dpDraftStart) {
        state.dpDraftStart = picked;
        state.dpHoverDate = picked;
        state.activePreset = null;
        updateRangeHighlight();
      } else {
        state.filterFrom = picked < state.dpDraftStart ? picked : state.dpDraftStart;
        state.filterTo = picked < state.dpDraftStart ? state.dpDraftStart : picked;
        state.dpDraftStart = null;
        state.dpHoverDate = null;
        state.activePreset = null;
        state.page = 1;
        closeDatePicker();
        loadReport();
      }
    };
  });
}

function openDatePicker() {
  hideTip();
  renderDatePicker();
  document.getElementById("dp-popover").classList.add("open");
  document.getElementById("dp-trigger").classList.add("open");
}

function closeDatePicker() {
  state.dpDraftStart = null;
  state.dpHoverDate = null;
  document.getElementById("dp-popover").classList.remove("open");
  document.getElementById("dp-trigger").classList.remove("open");
}

document.getElementById("dp-trigger").onclick = (e) => {
  e.stopPropagation();
  const isOpen = document.getElementById("dp-popover").classList.contains("open");
  if (isOpen) closeDatePicker();
  else openDatePicker();
};
document.querySelectorAll("#dp-presets .dp-preset").forEach((btn) => {
  btn.onclick = (e) => {
    e.stopPropagation();
    applyPresetRange(btn.dataset.preset);
  };
});
document.addEventListener("click", (e) => {
  const wrap = document.getElementById("date-picker-wrap");
  if (wrap && e.target instanceof Node && !wrap.contains(e.target)) closeDatePicker();
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeDatePicker(); });

document.getElementById("btn-open-receipt").onclick = openReceiptDrawer;
document.getElementById("btn-open-sale").onclick = openSaleDrawer;
document.getElementById("btn-reset").onclick = async () => {
  const res = await apiFetch("/api/reset", { method: "POST" });
  if (res.ok) {
    state.filterFrom = DEFAULT_FROM;
    state.filterTo = DEFAULT_TO;
    state.activePreset = "month";
    state.dpLeftYear = 2025;
    state.dpLeftMonth = 10;
    state.dpRightYear = 2025;
    state.dpRightMonth = 11;
    state.filterProductId = null;
    state.filterMarketplace = null;
    state.search = "";
    state.page = 1;
    document.getElementById("table-search").value = "";
    await loadReport();
    showToast("Тестовые данные EXPIM восстановлены");
  }
};

loadReport();
</script>
</body>
</html>`;
}
