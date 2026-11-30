import type { PipelineName } from "@mnst/core";
import { type DbInstance, createDb } from "@mnst/db";
import { config } from "dotenv";
import { executePipeline } from "./core/pipeline.js";
import { pipelines } from "./pipelines/index.js";

config({ path: "../../.env" });
config();

function parseArgs(argv: string[]) {
  const names: string[] = [];
  let dryRun = false;
  let force = false;
  let limit: number | undefined;

  for (const arg of argv) {
    if (arg === "--dry-run") {
      dryRun = true;
    } else if (arg === "--force") {
      force = true;
    } else if (arg.startsWith("--limit=")) {
      const parsed = Number.parseInt(arg.slice("--limit=".length), 10);
      if (Number.isFinite(parsed) && parsed > 0) limit = parsed;
    } else if (!arg.startsWith("-")) {
      names.push(arg);
    }
  }

  return { names, dryRun, force, limit };
}

async function main(): Promise<void> {
  const { names, dryRun, force, limit } = parseArgs(process.argv.slice(2));
  const available = Object.keys(pipelines) as PipelineName[];
  const selected = names.length > 0 ? names : available;

  let dbInstance: DbInstance | null = null;
  const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
  if (connectionString) {
    dbInstance = createDb({ connectionString });
  } else if (!dryRun) {
    throw new Error("缺少資料庫連線字串（DIRECT_URL 或 DATABASE_URL），或請加上 --dry-run 測試");
  }

  let hasFailure = false;

  try {
    for (const name of selected) {
      const pipeline = pipelines[name as PipelineName];
      if (!pipeline) {
        console.error(`找不到 Pipeline "${name}"。可用項目: ${available.join(", ")}`);
        hasFailure = true;
        continue;
      }

      const result = await executePipeline(pipeline, {
        db: dbInstance?.db ?? null,
        dryRun,
        force,
        limit,
      });

      if (result.status !== "SUCCESS") {
        hasFailure = true;
      }
    }
  } finally {
    await dbInstance?.close();
  }

  process.exitCode = hasFailure ? 1 : 0;
}

void main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
