import { relations } from "drizzle-orm";
import { endgameQuests } from "./endgame-quests";
import { exQuests } from "./ex-quests";
import { gameEvents } from "./game-events";
import { monsters } from "./monsters";
import { questTierItems } from "./quest-tiers";
import { questSchedules } from "./schedules";
import { accounts, users } from "./users";
import { zekkyuQuests } from "./zekkyu-quests";

export * from "./monsters";
export * from "./schedules";
export * from "./ex-quests";
export * from "./quest-tiers";
export * from "./zekkyu-quests";
export * from "./endgame-quests";
export * from "./game-events";
export * from "./scrape-runs";
export * from "./users";
export * from "./user-data";

export { gameEvents };

export const monstersRelations = relations(monsters, ({ many }) => ({
  schedules: many(questSchedules),
  exQuests: many(exQuests),
  questTierItems: many(questTierItems),
  zekkyuQuests: many(zekkyuQuests),
  endgameQuests: many(endgameQuests),
}));

export const questSchedulesRelations = relations(questSchedules, ({ one }) => ({
  monster: one(monsters, {
    fields: [questSchedules.monsterNumber],
    references: [monsters.number],
  }),
}));

export const exQuestsRelations = relations(exQuests, ({ one }) => ({
  monster: one(monsters, {
    fields: [exQuests.monsterNumber],
    references: [monsters.number],
  }),
}));

export const questTierItemsRelations = relations(questTierItems, ({ one }) => ({
  monster: one(monsters, {
    fields: [questTierItems.monsterNumber],
    references: [monsters.number],
  }),
}));

export const zekkyuQuestsRelations = relations(zekkyuQuests, ({ one }) => ({
  monster: one(monsters, {
    fields: [zekkyuQuests.monsterNumber],
    references: [monsters.number],
  }),
}));

export const endgameQuestsRelations = relations(endgameQuests, ({ one }) => ({
  monster: one(monsters, {
    fields: [endgameQuests.monsterNumber],
    references: [monsters.number],
  }),
}));

export const usersRelations = relations(users, ({ many }) => ({
  accounts: many(accounts),
}));

export const accountsRelations = relations(accounts, ({ one }) => ({
  user: one(users, {
    fields: [accounts.userId],
    references: [users.id],
  }),
}));
