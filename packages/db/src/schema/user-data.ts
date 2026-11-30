import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { users } from "./users";

export const userMonsters = pgTable(
  "user_monsters",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    monsterNumber: integer("monster_number").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.monsterNumber] }),
    index("user_monsters_user_id_idx").on(table.userId),
  ],
);

export const userQuestProgress = pgTable(
  "user_quest_progress",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    questKey: text("quest_key").notNull(),
    cleared: boolean("cleared").notNull().default(false),
    luckMax: boolean("luck_max").notNull().default(false),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.questKey] }),
    index("user_quest_progress_user_id_idx").on(table.userId),
  ],
);

export const userExCounters = pgTable(
  "user_ex_counters",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    counterId: text("counter_id").notNull(),
    data: jsonb("data").$type<Record<string, unknown>>().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.counterId] }),
    index("user_ex_counters_user_id_idx").on(table.userId),
  ],
);

export const userTeams = pgTable(
  "user_teams",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    slug: text("slug").notNull().unique(),
    questName: text("quest_name").notNull().default(""),
    strategyNote: text("strategy_note").notNull().default(""),
    monsterNumbers: integer("monster_numbers").array().notNull().default(sql`'{}'::integer[]`),
    slotMemos: text("slot_memos").array().notNull().default(sql`'{}'::text[]`),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("user_teams_user_id_idx").on(table.userId)],
);
