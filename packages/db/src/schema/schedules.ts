import { index, integer, pgTable, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

export const questSchedules = pgTable(
  "quest_schedules",
  {
    id: serial("id").primaryKey(),
    monsterNumber: integer("monster_number").notNull(),
    questKey: text("quest_key").notNull(),
    startAt: timestamp("start_at", { withTimezone: true }).notNull(),
    endAt: timestamp("end_at", { withTimezone: true }).notNull(),
    difficulty: text("difficulty").notNull().default(""),
    questName: text("quest_name"),
    questUrl: text("quest_url"),
    sourceImageUrl: text("source_image_url"),
    cdnImageUrl: text("cdn_image_url"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("quest_schedules_quest_key_uidx").on(table.questKey),
    index("quest_schedules_monster_number_idx").on(table.monsterNumber),
    index("quest_schedules_end_start_idx").on(table.endAt, table.startAt),
  ],
);

export type QuestScheduleRow = typeof questSchedules.$inferSelect;
export type NewQuestScheduleRow = typeof questSchedules.$inferInsert;
