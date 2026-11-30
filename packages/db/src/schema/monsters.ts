import { sql } from "drizzle-orm";
import { boolean, index, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const monsters = pgTable(
  "monsters",
  {
    number: integer("number").primaryKey(),
    name: text("name"),
    cdnImageUrl: text("cdn_image_url"),
    sourceImageUrl: text("source_image_url"),
    sourceUrl: text("source_url"),
    element: text("element"),
    battleType: text("battle_type"),
    evolution: text("evolution"),
    obtainMethod: text("obtain_method"),
    star: integer("star"),
    category: text("category"),
    info: text("info").array().notNull().default(sql`'{}'::text[]`),
    passives: text("passives").array().notNull().default(sql`'{}'::text[]`),
    abilities: text("abilities").array().notNull().default(sql`'{}'::text[]`),
    strikeShot: text("strike_shot"),
    contentHash: text("content_hash").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    imageSyncedAt: timestamp("image_synced_at", { withTimezone: true }),
    lastSyncedAt: timestamp("last_synced_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("monsters_element_star_idx").on(table.element, table.star),
    index("monsters_name_idx").on(table.name),
    index("monsters_abilities_gin_idx").using("gin", table.abilities),
  ],
);

export type MonsterRow = typeof monsters.$inferSelect;
export type NewMonsterRow = typeof monsters.$inferInsert;
