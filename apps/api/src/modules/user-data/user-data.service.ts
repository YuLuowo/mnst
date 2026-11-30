import { randomBytes } from "node:crypto";
import {
  type Database,
  and,
  desc,
  eq,
  sql,
  userExCounters,
  userMonsters,
  userQuestProgress,
  userTeams,
} from "@mnst/db";
import { Inject, Injectable } from "@nestjs/common";
import { DRIZZLE_DB } from "../../database/database.module.js";

@Injectable()
export class UserDataService {
  constructor(@Inject(DRIZZLE_DB) private readonly db: Database) {}

  async getAllSyncData(userId: string) {
    const [monsterRows, progressRows, counterRows, teamRows] = await Promise.all([
      this.db
        .select({ monsterNumber: userMonsters.monsterNumber })
        .from(userMonsters)
        .where(eq(userMonsters.userId, userId)),
      this.db.select().from(userQuestProgress).where(eq(userQuestProgress.userId, userId)),
      this.db.select().from(userExCounters).where(eq(userExCounters.userId, userId)),
      this.db
        .select()
        .from(userTeams)
        .where(eq(userTeams.userId, userId))
        .orderBy(desc(userTeams.updatedAt))
        .limit(50),
    ]);

    const questProgress: Record<string, { cleared: boolean; luckMax: boolean }> = {};
    for (const row of progressRows) {
      questProgress[row.questKey] = {
        cleared: row.cleared,
        luckMax: row.luckMax,
      };
    }

    const exCounters: Record<string, Record<string, unknown>> = {};
    for (const row of counterRows) {
      exCounters[row.counterId] = row.data;
    }

    return {
      ownedMonsters: monsterRows.map((r) => r.monsterNumber),
      questProgress,
      exCounters,
      teams: teamRows,
    };
  }

  async replaceOwnedMonsters(userId: string, numbers: number[]) {
    const unique = [...new Set(numbers.filter((n) => Number.isInteger(n) && n > 0))];
    await this.db.delete(userMonsters).where(eq(userMonsters.userId, userId));
    if (unique.length > 0) {
      await this.db
        .insert(userMonsters)
        .values(unique.map((monsterNumber) => ({ userId, monsterNumber })))
        .onConflictDoNothing();
    }
    return { count: unique.length };
  }

  async upsertQuestProgress(
    userId: string,
    entries: Record<string, { cleared: boolean; luckMax: boolean }>,
  ) {
    const rows = Object.entries(entries).map(([questKey, val]) => ({
      userId,
      questKey,
      cleared: Boolean(val.cleared),
      luckMax: Boolean(val.luckMax),
      updatedAt: new Date(),
    }));

    if (rows.length > 0) {
      await this.db
        .insert(userQuestProgress)
        .values(rows)
        .onConflictDoUpdate({
          target: [userQuestProgress.userId, userQuestProgress.questKey],
          set: {
            cleared: sql`excluded.cleared`,
            luckMax: sql`excluded.luck_max`,
            updatedAt: sql`excluded.updated_at`,
          },
        });
    }
    return { count: rows.length };
  }

  async upsertExCounters(userId: string, counters: Record<string, Record<string, unknown>>) {
    const rows = Object.entries(counters).map(([counterId, data]) => ({
      userId,
      counterId,
      data,
      updatedAt: new Date(),
    }));

    if (rows.length > 0) {
      await this.db
        .insert(userExCounters)
        .values(rows)
        .onConflictDoUpdate({
          target: [userExCounters.userId, userExCounters.counterId],
          set: {
            data: sql`excluded.data`,
            updatedAt: sql`excluded.updated_at`,
          },
        });
    }
    return { count: rows.length };
  }

  async createTeam(
    userId: string,
    payload: {
      questName: string;
      strategyNote: string;
      monsterNumbers: number[];
      slotMemos: string[];
    },
  ) {
    const slug = randomBytes(5).toString("hex");
    const [created] = await this.db
      .insert(userTeams)
      .values({
        userId,
        slug,
        questName: payload.questName.slice(0, 120),
        strategyNote: payload.strategyNote.slice(0, 500),
        monsterNumbers: payload.monsterNumbers.slice(0, 4),
        slotMemos: payload.slotMemos.slice(0, 4),
      })
      .returning();
    return created;
  }

  async deleteTeam(userId: string, teamId: string) {
    await this.db
      .delete(userTeams)
      .where(and(eq(userTeams.id, teamId), eq(userTeams.userId, userId)));
    return { ok: true };
  }
}
