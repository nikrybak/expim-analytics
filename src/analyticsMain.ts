import { join } from "node:path";

import { AnalyticsServer, AnalyticsService, SqliteAnalyticsRepository } from "~/analytics";
import { ConsoleSink, Logger } from "~/logger";

async function main(): Promise<void> {
  const log = Logger.configure([new ConsoleSink()], "info");
  const port = Number(process.env.ANALYTICS_PORT ?? 8380);
  const dbPath = process.env.ANALYTICS_DB_PATH ?? join(process.cwd(), "data", "analytics.sqlite");

  const repository = new SqliteAnalyticsRepository(dbPath);
  const service = new AnalyticsService(repository);
  const server = new AnalyticsServer(service);

  const boundPort = await server.listen(Number.isInteger(port) && port >= 0 ? port : 8380, "127.0.0.1");
  log.info("analytics.ready", { url: `http://localhost:${boundPort}`, db: dbPath });

  const shutdown = async (signal: string) => {
    log.info("analytics.stopping", { signal });
    await server.close();
    repository.close();
    process.exit(0);
  };

  process.once("SIGINT", () => void shutdown("SIGINT"));
  process.once("SIGTERM", () => void shutdown("SIGTERM"));
}

main().catch((error: unknown) => {
  Logger.get().error("analytics.failed", {
    error: error instanceof Error ? (error.stack ?? error.message) : String(error),
  });
  process.exitCode = 1;
});
