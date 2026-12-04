import { z } from "zod";
import { EX_QUEST_CATEGORIES, ZEKKYU_DIFFICULTIES } from "./constants.js";

export const monsterInputSchema = z.object({
  number: z.number().int().positive(),
  name: z.string().min(1).nullable(),
  sourceImageUrl: z.string().url().nullable(),
  sourceUrl: z.string().url().nullable(),
  element: z.string().nullable(),
  battleType: z.string().nullable(),
  evolution: z.string().nullable(),
  obtainMethod: z.string().nullable(),
  star: z.number().int().min(1).max(10).nullable(),
  category: z.string().nullable(),
  info: z.array(z.string()),
  passives: z.array(z.string()),
  abilities: z.array(z.string()),
  strikeShot: z.string().nullable(),
});
export type MonsterInput = z.infer<typeof monsterInputSchema>;

export const questScheduleInputSchema = z.object({
  monsterNumber: z.number().int().positive(),
  startAt: z.string().datetime({ offset: true }),
  endAt: z.string().datetime({ offset: true }),
  difficulty: z.string(),
  questName: z.string().nullable(),
  questUrl: z.string().url().nullable(),
  sourceImageUrl: z.string().url().nullable(),
});
export type QuestScheduleInput = z.infer<typeof questScheduleInputSchema>;

export const exQuestInputSchema = z.object({
  monsterNumber: z.number().int().positive(),
  category: z.enum(EX_QUEST_CATEGORIES),
  sortOrder: z.number().int().nonnegative(),
});
export type ExQuestInput = z.infer<typeof exQuestInputSchema>;

export const questTierItemInputSchema = z.object({
  monsterNumber: z.number().int().positive(),
  tier: z.string().min(1),
  slotOrder: z.number().int().positive(),
});
export type QuestTierItemInput = z.infer<typeof questTierItemInputSchema>;

export const zekkyuQuestInputSchema = z.object({
  difficulty: z.enum(ZEKKYU_DIFFICULTIES),
  questName: z.string().min(1),
  subLabel: z.string().nullable(),
  guideUrl: z.string().url(),
  monsterNumber: z.number().int().positive().nullable(),
  sourceImageUrl: z.string().url().nullable(),
  sortOrder: z.number().int().positive(),
});
export type ZekkyuQuestInput = z.infer<typeof zekkyuQuestInputSchema>;

export const monsterQuerySchema = z.object({
  q: z.string().trim().min(1).max(100).optional(),
  element: z.string().trim().optional(),
  star: z.coerce.number().int().min(1).max(10).optional(),
  battleType: z.string().trim().optional(),
  evolution: z.string().trim().optional(),
  abilities: z
    .union([z.string(), z.array(z.string())])
    .transform((val) =>
      (Array.isArray(val) ? val : val.split(",")).map((s) => s.trim()).filter(Boolean),
    )
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(24),
});
export type MonsterQuery = z.infer<typeof monsterQuerySchema>;

export const scheduleQuerySchema = z.object({
  status: z.enum(["active", "upcoming", "today", "all"]).default("upcoming"),
  difficulty: z.string().trim().optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});
export type ScheduleQuery = z.infer<typeof scheduleQuerySchema>;
