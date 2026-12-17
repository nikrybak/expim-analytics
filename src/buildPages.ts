import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { renderAnalyticsPage } from "~/analytics";

const outDir = join(process.cwd(), "dist");
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "index.html"), renderAnalyticsPage({ staticMode: true }), "utf8");
writeFileSync(join(outDir, ".nojekyll"), "", "utf8");
