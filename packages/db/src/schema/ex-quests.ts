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

export const exQuests = pgTable(
  "ex_quests",
  {
    id: serial("id").primaryKey(),
    monsterNumber: integer("monster_number")
      .notNull()
      .references(() => monsters.number, { onDelete: "restrict" }),
    category: text("category").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("ex_quests_monster_category_uidx").on(table.monsterNumber, table.category),
    index("ex_quests_category_idx").on(table.category),
  ],
);

export type ExQuestRow = typeof exQuests.$inferSelect;
export type NewExQuestRow = typeof exQuests.$inferInsert;
