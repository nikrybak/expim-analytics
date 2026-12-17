import { createServer, type IncomingMessage, type Server } from "node:http";
import type { AddressInfo } from "node:net";

import { Logger } from "~/logger";

import { InsufficientStockError, type Marketplace, type NewReceiptInput, type NewSaleInput } from "../domain/index.ts";
import { buildXlsx, type XlsxCell } from "../export/index.ts";
import { ValidationError, type AnalyticsService } from "../service/index.ts";
import { renderAnalyticsPage } from "./analyticsPage.ts";

const PORT_ATTEMPTS = 50;
const MAX_PORT = 65_535;
const ANY_FREE_PORT = 0;
const MAX_BODY_BYTES = 64 * 1024;
const BUSY = new Set(["EADDRINUSE", "EACCES"]);

type HttpResponse = {
  readonly status: number;
  readonly type: string;
  readonly body: string | Uint8Array;
  readonly headers?: Readonly<Record<string, string>>;
};

async function readJsonBody(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    const buffer = typeof chunk === "string" ? Buffer.from(chunk) : (chunk as Buffer);
    size += buffer.length;
    if (size > MAX_BODY_BYTES) {
      throw new ValidationError("Тело запроса превышает допустимый размер");
    }
    chunks.push(buffer);
  }
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (raw === "") return {};
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    throw new ValidationError("Некорректный JSON в теле запроса");
  }
}

function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new ValidationError("Ожидается JSON-объект");
  }
  return value as Record<string, unknown>;
}

function parseReceiptInput(body: unknown): NewReceiptInput {
  const obj = asRecord(body);
  return {
    productId: Number(obj.productId),
    date: typeof obj.date === "string" ? obj.date : "",
    quantity: Number(obj.quantity),
    unitCost: Number(obj.unitCost),
  };
}

function parseSaleInput(body: unknown): NewSaleInput {
  const obj = asRecord(body);
  const exp = obj.expenses === undefined ? {} : asRecord(obj.expenses);
  return {
    productId: Number(obj.productId),
    marketplace: (typeof obj.marketplace === "string" ? obj.marketplace : "") as Marketplace,
    date: typeof obj.date === "string" ? obj.date : "",
    quantity: Number(obj.quantity),
    unitPrice: Number(obj.unitPrice),
    expenses: {
      commission: Number(exp.commission ?? 0),
      logistics: Number(exp.logistics ?? 0),
      ads: Number(exp.ads ?? 0),
    },
  };
}

function parseExportInput(body: unknown): {
  readonly sheetName: string;
  readonly headers: readonly string[];
  readonly rows: readonly (readonly XlsxCell[])[];
} {
  const obj = asRecord(body);
  const sheetName = typeof obj.sheetName === "string" && obj.sheetName.trim() !== "" ? obj.sheetName.trim() : "Report";
  if (!Array.isArray(obj.headers) || !obj.headers.every((h) => typeof h === "string")) {
    throw new ValidationError("Некорректные заголовки таблицы для экспорта");
  }
  if (!Array.isArray(obj.rows)) {
    throw new ValidationError("Некорректные строки таблицы для экспорта");
  }
  const rows: XlsxCell[][] = obj.rows.map((row) => {
    if (!Array.isArray(row)) throw new ValidationError("Каждая строка экспорта должна быть массивом");
    return row.map((cell) => (typeof cell === "number" && Number.isFinite(cell) ? cell : String(cell ?? "")));
  });
  return { sheetName, headers: obj.headers, rows };
}

function json(status: number, payload: unknown): HttpResponse {
  return { status, type: "application/json; charset=utf-8", body: JSON.stringify(payload) };
}

export class AnalyticsServer {
  readonly #service: AnalyticsService;
  readonly #log = Logger.get();
  readonly #server: Server;

  constructor(service: AnalyticsService) {
    this.#service = service;
    this.#server = createServer((request, response) => {
      this.#handle(request)
        .then(({ status, type, body, headers }) => {
          response.writeHead(status, { "Content-Type": type, "Cache-Control": "no-store", ...headers });
          response.end(body);
        })
        .catch((error: unknown) => {
          if (error instanceof ValidationError || error instanceof InsufficientStockError) {
            const payload = JSON.stringify({ error: error.message });
            response.writeHead(400, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
            response.end(payload);
            return;
          }
          this.#log.error("analytics.http_failed", { error: String(error) });
          response.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
          response.end(JSON.stringify({ error: "Internal server error" }));
        });
    });
  }

  async listen(port: number, host = "127.0.0.1"): Promise<number> {
    const candidates =
      port === ANY_FREE_PORT
        ? [ANY_FREE_PORT]
        : [...Array.from({ length: PORT_ATTEMPTS }, (_, i) => port + i).filter((p) => p <= MAX_PORT), ANY_FREE_PORT];
    for (let i = 0; i < candidates.length; i++) {
      const candidate = candidates[i] ?? ANY_FREE_PORT;
      const last = i === candidates.length - 1;
      try {
        const bound = await this.#bind(candidate, host);
        this.#log.info("analytics.listening", { url: `http://localhost:${bound}` });
        return bound;
      } catch (error) {
        const code = (error as NodeJS.ErrnoException).code ?? "";
        if (!BUSY.has(code) || last) throw error;
      }
    }
    throw new Error("Unable to bind analytics server port");
  }

  async close(): Promise<void> {
    await new Promise<void>((resolve) => {
      this.#server.close(() => {
        resolve();
      });
    });
  }

  #bind(port: number, host: string): Promise<number> {
    return new Promise((resolve, reject) => {
      const done = (error?: Error) => {
        this.#server.off("error", done).off("listening", done);
        if (error === undefined) resolve((this.#server.address() as AddressInfo).port);
        else reject(error);
      };
      this.#server.once("error", done).once("listening", done);
      this.#server.listen(port, host);
    });
  }

  async #handle(request: IncomingMessage): Promise<HttpResponse> {
    const method = request.method ?? "GET";
    const parsed = new URL(request.url ?? "/", "http://localhost");
    const path = parsed.pathname;

    if (method === "GET" && path === "/health") {
      return json(200, { status: "ok" });
    }
    if (method === "GET" && path === "/") {
      return { status: 200, type: "text/html; charset=utf-8", body: renderAnalyticsPage() };
    }
    if (method === "GET" && path === "/api/report") {
      const from = parsed.searchParams.get("from") ?? undefined;
      const to = parsed.searchParams.get("to") ?? undefined;
      const report = this.#service.getReport({
        ...(from === undefined ? {} : { from }),
        ...(to === undefined ? {} : { to }),
      });
      return json(200, report);
    }
    if (method === "POST" && path === "/api/receipts") {
      const body = await readJsonBody(request);
      return json(201, this.#service.addReceipt(parseReceiptInput(body)));
    }
    if (method === "POST" && path === "/api/sales") {
      const body = await readJsonBody(request);
      return json(201, this.#service.addSale(parseSaleInput(body)));
    }
    if (method === "POST" && path === "/api/reset") {
      return json(200, this.#service.resetDemoData());
    }
    if (method === "POST" && path === "/api/export/xlsx") {
      const body = await readJsonBody(request);
      const { sheetName, headers, rows } = parseExportInput(body);
      const buffer = buildXlsx(sheetName, headers, rows);
      return {
        status: 200,
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        body: buffer,
      };
    }
    return json(404, { error: "Not found" });
  }
}
