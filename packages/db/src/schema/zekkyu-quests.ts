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
import { monsters } from "./monsters";

export const zekkyuQuests = pgTable(
  "zekkyu_quests",
  {
    id: serial("id").primaryKey(),
    difficulty: text("difficulty").notNull(),
    questName: text("quest_name").notNull(),
    subLabel: text("sub_label"),
    guideUrl: text("guide_url").notNull(),
    monsterNumber: integer("monster_number").references(() => monsters.number, {
      onDelete: "set null",
    }),
    sourceImageUrl: text("source_image_url"),
    sortOrder: integer("sort_order").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("zekkyu_quests_guide_url_uidx").on(table.guideUrl),
    index("zekkyu_quests_difficulty_sort_idx").on(table.difficulty, table.sortOrder),
  ],
);

export type ZekkyuQuestRow = typeof zekkyuQuests.$inferSelect;
export type NewZekkyuQuestRow = typeof zekkyuQuests.$inferInsert;
