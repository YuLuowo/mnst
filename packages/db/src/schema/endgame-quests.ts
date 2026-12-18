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

export const endgameQuests = pgTable(
  "endgame_quests",
  {
    id: serial("id").primaryKey(),
    series: text("series").notNull(), // "天魔的孤城" | "禁忌之獄" | "未開的沙宮" | "未開的幻洞" | "霸者之塔"
    subGroup: text("sub_group").notNull(),
    stageName: text("stage_name").notNull(),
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
    uniqueIndex("endgame_quests_guide_url_uidx").on(table.guideUrl),
    index("endgame_quests_series_sort_idx").on(table.series, table.subGroup, table.sortOrder),
  ],
);

export type EndgameQuestRow = typeof endgameQuests.$inferSelect;
export type NewEndgameQuestRow = typeof endgameQuests.$inferInsert;
