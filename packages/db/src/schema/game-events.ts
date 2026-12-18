import {
  boolean,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const gameEvents = pgTable(
  "game_events",
  {
    id: serial("id").primaryKey(),
    eventKey: text("event_key").notNull(),
    source: text("source").notNull(), // "biligame" | "gamewith"
    category: text("category").notNull(), // "聯動" | "活動" | "限定" | ...
    title: text("title").notNull(),
    description: text("description"),
    startDate: text("start_date"),
    endDate: text("end_date"),
    periodLabel: text("period_label"),
    year: integer("year"),
    bannerUrl: text("banner_url"),
    linkUrl: text("link_url"),
    sortOrder: integer("sort_order").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("game_events_key_uidx").on(table.eventKey),
    index("game_events_category_year_idx").on(table.category, table.year, table.sortOrder),
  ],
);

export type GameEventRow = typeof gameEvents.$inferSelect;
export type NewGameEventRow = typeof gameEvents.$inferInsert;
