import type { PipelineName, ScrapeStatus } from "@mnst/core";
import { type Database, eq, scrapeRuns } from "@mnst/db";
import { sendDiscordAlert } from "./notifier.js";

export interface PipelineContext {
  db: Database | null;
  dryRun: boolean;
  force: boolean;
  limit?: number;
}

export interface PipelineMetrics {
  fetchedCount: number;
  upsertedCount: number;
  skippedCount: number;
  metadata?: Record<string, unknown>;
}

export interface ScraperPipeline {
  name: PipelineName;
  run(ctx: PipelineContext): Promise<PipelineMetrics>;
}

export class SafetyGuardError extends Error {
  constructor(
    message: string,
    public readonly metadata?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "SafetyGuardError";
  }
}

export function logInfo(pipeline: string, message: string): void {
  console.log(`[${new Date().toISOString()}] [${pipeline}] ${message}`);
}

export async function executePipeline(
  pipeline: ScraperPipeline,
  ctx: PipelineContext,
): Promise<{ status: ScrapeStatus; metrics?: PipelineMetrics; error?: Error }> {
  const startedAt = new Date();
  let runId: string | null = null;

  if (!ctx.dryRun && ctx.db) {
    const [inserted] = await ctx.db
      .insert(scrapeRuns)
      .values({
        pipeline: pipeline.name,
        status: "RUNNING",
        startedAt,
      })
      .returning({ id: scrapeRuns.id });
    runId = inserted?.id ?? null;
  }

  logInfo(pipeline.name, `開始執行${ctx.dryRun ? " (DRY-RUN)" : ""}${ctx.force ? " (FORCE)" : ""}`);

  try {
    const metrics = await pipeline.run(ctx);
    const finishedAt = new Date();
    const durationMs = finishedAt.getTime() - startedAt.getTime();

    if (runId && ctx.db) {
      await ctx.db
        .update(scrapeRuns)
        .set({
          status: "SUCCESS",
          fetchedCount: metrics.fetchedCount,
          upsertedCount: metrics.upsertedCount,
          skippedCount: metrics.skippedCount,
          durationMs,
          metadata: metrics.metadata ?? null,
          finishedAt,
        })
        .where(eq(scrapeRuns.id, runId));
    }

    logInfo(
      pipeline.name,
      `完成 (${durationMs}ms) — 抓取: ${metrics.fetchedCount}, 寫入/更新: ${metrics.upsertedCount}, 略過: ${metrics.skippedCount}`,
    );

    return { status: "SUCCESS", metrics };
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err));
    const finishedAt = new Date();
    const durationMs = finishedAt.getTime() - startedAt.getTime();
    const status: ScrapeStatus = error instanceof SafetyGuardError ? "ABORTED" : "FAILED";
    const metadata = error instanceof SafetyGuardError ? error.metadata : undefined;

    if (runId && ctx.db) {
      await ctx.db
        .update(scrapeRuns)
        .set({
          status,
          durationMs,
          errorMessage: error.message,
          metadata: metadata ?? null,
          finishedAt,
        })
        .where(eq(scrapeRuns.id, runId));
    }

    console.error(`[${new Date().toISOString()}] [${pipeline.name}] ${status}: ${error.message}`);

    if (!ctx.dryRun) {
      await sendDiscordAlert({
        pipeline: pipeline.name,
        status,
        message: error.message,
        details: metadata,
      });
    }

    return { status, error };
  }
}
