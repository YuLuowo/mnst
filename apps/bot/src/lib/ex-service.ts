import { and, asc, eq, exQuests, monsters, sql, userExCounters, users } from "@mnst/db";
import type { User as DiscordUser } from "discord.js";
import { getBotDb } from "./db.js";

export interface ExEncounterRecord {
  id: string;
  timestamp: string;
  streakBefore: number;
  drops: number;
  treasure: boolean;
  luckyResult: boolean;
  defeated: boolean;
}

export interface ExCounterData {
  customName?: string;
  runs: number;
  currentStreak: number;
  encounters: number;
  luck: number;
  defeats: number;
  treasureCount: number;
  luckyResultCount: number;
  minStreak: number | null;
  maxStreak: number | null;
  history: ExEncounterRecord[];
  updatedAt?: string;
}

export interface ExTargetInfo {
  counterId: string;
  name: string;
  category: string;
  monsterNumber?: number;
  imageUrl: string | null;
}

export function createEmptyExCounter(): ExCounterData {
  return {
    runs: 0,
    currentStreak: 0,
    encounters: 0,
    luck: 0,
    defeats: 0,
    treasureCount: 0,
    luckyResultCount: 0,
    minStreak: null,
    maxStreak: null,
    history: [],
    updatedAt: new Date().toISOString(),
  };
}

export async function ensureUserByDiscord(discordUser: DiscordUser): Promise<string> {
  const { db } = getBotDb();
  const avatarUrl = discordUser.displayAvatarURL({ size: 128, extension: "png" });
  const displayName = discordUser.globalName || discordUser.username;
  const now = new Date();

  const [row] = await db
    .insert(users)
    .values({
      discordId: discordUser.id,
      username: discordUser.username,
      name: displayName,
      image: avatarUrl,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: users.discordId,
      set: {
        username: sql`excluded.username`,
        name: sql`excluded.name`,
        image: sql`excluded.image`,
        updatedAt: now,
      },
    })
    .returning({ id: users.id });

  if (!row) throw new Error("無法建立或取得使用者資料");
  return row.id;
}

let exCache: { fetchedAt: number; items: ExTargetInfo[] } | null = null;

export async function listExTargets(): Promise<ExTargetInfo[]> {
  if (exCache && Date.now() - exCache.fetchedAt < 5 * 60 * 1000) {
    return exCache.items;
  }

  const { db } = getBotDb();
  const rows = await db
    .select({
      monsterNumber: exQuests.monsterNumber,
      category: exQuests.category,
      name: monsters.name,
      cdnImageUrl: monsters.cdnImageUrl,
      sourceImageUrl: monsters.sourceImageUrl,
    })
    .from(exQuests)
    .innerJoin(monsters, eq(exQuests.monsterNumber, monsters.number))
    .where(eq(exQuests.isActive, true))
    .orderBy(asc(exQuests.category), asc(exQuests.sortOrder));

  const customSlots: ExTargetInfo[] = Array.from({ length: 5 }, (_, i) => ({
    counterId: `custom:${i + 1}`,
    name: `自訂計數器 ${i + 1}`,
    category: "自訂計數",
    imageUrl: null,
  }));

  const items: ExTargetInfo[] = [
    ...rows.map((r) => ({
      counterId: `ex:${r.monsterNumber}`,
      name: r.name ?? `No.${r.monsterNumber}`,
      category: r.category,
      monsterNumber: r.monsterNumber,
      imageUrl: r.cdnImageUrl ?? r.sourceImageUrl ?? null,
    })),
    ...customSlots,
  ];

  exCache = { fetchedAt: Date.now(), items };
  return items;
}

export async function resolveExTarget(counterId: string): Promise<ExTargetInfo | null> {
  const all = await listExTargets();
  return all.find((item) => item.counterId === counterId) ?? null;
}

export async function getExCounter(userId: string, counterId: string): Promise<ExCounterData> {
  const { db } = getBotDb();
  const [row] = await db
    .select({ data: userExCounters.data })
    .from(userExCounters)
    .where(and(eq(userExCounters.userId, userId), eq(userExCounters.counterId, counterId)))
    .limit(1);

  if (!row?.data) return createEmptyExCounter();
  return {
    ...createEmptyExCounter(),
    ...(row.data as unknown as Partial<ExCounterData>),
  };
}

export async function saveExCounter(
  userId: string,
  counterId: string,
  data: ExCounterData,
): Promise<ExCounterData> {
  const { db } = getBotDb();
  const now = new Date();
  const next: ExCounterData = {
    ...data,
    updatedAt: now.toISOString(),
  };

  await db
    .insert(userExCounters)
    .values({
      userId,
      counterId,
      data: next as unknown as Record<string, unknown>,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [userExCounters.userId, userExCounters.counterId],
      set: {
        data: sql`excluded.data`,
        updatedAt: now,
      },
    });

  return next;
}

export async function mutateExRun(
  userId: string,
  counterId: string,
  delta: 1 | -1,
): Promise<ExCounterData> {
  const current = await getExCounter(userId, counterId);
  const next: ExCounterData = {
    ...current,
    runs: Math.max(0, current.runs + delta),
    currentStreak: Math.max(0, current.currentStreak + delta),
  };
  return saveExCounter(userId, counterId, next);
}

export async function recordExEncounter(
  userId: string,
  counterId: string,
  payload: { drops: number; treasure: boolean; luckyResult: boolean },
): Promise<ExCounterData> {
  const current = await getExCounter(userId, counterId);
  const defeated = payload.drops === 0;
  const streakBefore = current.currentStreak;
  const nextRuns = Math.max(current.runs, current.encounters + 1);

  const record: ExEncounterRecord = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    streakBefore,
    drops: payload.drops,
    treasure: defeated ? false : payload.treasure,
    luckyResult: defeated ? false : payload.luckyResult,
    defeated,
  };

  const nextMin =
    current.minStreak === null ? streakBefore : Math.min(current.minStreak, streakBefore);
  const nextMax =
    current.maxStreak === null ? streakBefore : Math.max(current.maxStreak, streakBefore);

  const next: ExCounterData = {
    ...current,
    runs: nextRuns,
    currentStreak: 0,
    encounters: current.encounters + 1,
    luck: current.luck + payload.drops,
    defeats: current.defeats + (defeated ? 1 : 0),
    treasureCount: current.treasureCount + (!defeated && payload.treasure ? 1 : 0),
    luckyResultCount: current.luckyResultCount + (!defeated && payload.luckyResult ? 1 : 0),
    minStreak: nextMin,
    maxStreak: nextMax,
    history: [...current.history, record],
  };

  return saveExCounter(userId, counterId, next);
}
