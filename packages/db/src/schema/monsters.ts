import { sql } from "drizzle-orm";
import { boolean, index, integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export interface EvolutionChainEntry {
  number: number;
  form: string;
}

export const monsters = pgTable(
  "monsters",
  {
    number: integer("number").primaryKey(),
    name: text("name"),
    jpName: text("jp_name"),
    cdnImageUrl: text("cdn_image_url"),
    sourceImageUrl: text("source_image_url"),
    cdnArtworkUrl: text("cdn_artwork_url"),
    sourceArtworkUrl: text("source_artwork_url"),
    sourceUrl: text("source_url"),
    element: text("element"),
    battleType: text("battle_type"),
    evolution: text("evolution"),
    obtainMethod: text("obtain_method"),
    star: integer("star"),
    category: text("category"),
    race: text("race"),
    warType: text("war_type"),
    luckSkill: text("luck_skill"),
    series: text("series"),
    cv: text("cv"),
    heroSlots: text("hero_slots"),
    recommendedFruits: text("recommended_fruits"),
    info: text("info").array().notNull().default(sql`'{}'::text[]`),
    passives: text("passives").array().notNull().default(sql`'{}'::text[]`),
    gaugePassives: text("gauge_passives").array().notNull().default(sql`'{}'::text[]`),
    abilities: text("abilities").array().notNull().default(sql`'{}'::text[]`),
    connectSkill: text("connect_skill"),
    connectCondition: text("connect_condition"),
    shotSkill: text("shot_skill"),
    assistSkill: text("assist_skill"),
    mainBump: text("main_bump"),
    mainBumpElement: text("main_bump_element"),
    mainBumpPower: text("main_bump_power"),
    subBump: text("sub_bump"),
    subBumpElement: text("sub_bump_element"),
    subBumpPower: text("sub_bump_power"),
    hp: text("hp"),
    attack: text("attack"),
    speed: text("speed"),
    hp99: text("hp99"),
    attack99: text("attack99"),
    speed99: text("speed99"),
    strikeShot: text("strike_shot"),
    ssStage1: text("ss_stage1"),
    ssStage2: text("ss_stage2"),
    ssVoice: text("ss_voice"),
    evolutionChain: jsonb("evolution_chain")
      .$type<EvolutionChainEntry[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    contentHash: text("content_hash").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    imageSyncedAt: timestamp("image_synced_at", { withTimezone: true }),
    artworkSyncedAt: timestamp("artwork_synced_at", { withTimezone: true }),
    detailSyncedAt: timestamp("detail_synced_at", { withTimezone: true }),
    lastSyncedAt: timestamp("last_synced_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("monsters_element_star_idx").on(table.element, table.star),
    index("monsters_name_idx").on(table.name),
    index("monsters_jp_name_idx").on(table.jpName),
    index("monsters_abilities_gin_idx").using("gin", table.abilities),
  ],
);

export type MonsterRow = typeof monsters.$inferSelect;
export type NewMonsterRow = typeof monsters.$inferInsert;
