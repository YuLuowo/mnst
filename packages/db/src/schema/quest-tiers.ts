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

export const questTierItems = pgTable(
  "quest_tier_items",
  {
    id: serial("id").primaryKey(),
    monsterNumber: integer("monster_number")
      .notNull()
      .references(() => monsters.number, { onDelete: "restrict" }),
    tier: text("tier").notNull(),
    slotOrder: integer("slot_order").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("quest_tier_items_monster_tier_uidx").on(table.monsterNumber, table.tier),
    index("quest_tier_items_tier_slot_idx").on(table.tier, table.slotOrder),
  ],
);

export type QuestTierItemRow = typeof questTierItems.$inferSelect;
export type NewQuestTierItemRow = typeof questTierItems.$inferInsert;
