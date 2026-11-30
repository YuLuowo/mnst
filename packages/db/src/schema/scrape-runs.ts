import { index, integer, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const scrapeRuns = pgTable(
  "scrape_runs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    pipeline: text("pipeline").notNull(),
    status: text("status").notNull(),
    fetchedCount: integer("fetched_count").notNull().default(0),
    upsertedCount: integer("upserted_count").notNull().default(0),
    skippedCount: integer("skipped_count").notNull().default(0),
    durationMs: integer("duration_ms").notNull().default(0),
    errorMessage: text("error_message"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
  },
  (table) => [index("scrape_runs_pipeline_started_idx").on(table.pipeline, table.startedAt)],
);

export type ScrapeRunRow = typeof scrapeRuns.$inferSelect;
export type NewScrapeRunRow = typeof scrapeRuns.$inferInsert;
