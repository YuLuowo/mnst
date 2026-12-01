import { buildQuestKey } from "@mnst/core";
import { type NewQuestScheduleRow, and, gte, lt, notInArray, questSchedules, sql } from "@mnst/db";
import { fetchText } from "../core/http.js";
import { SafetyGuardError, type ScraperPipeline, logInfo } from "../core/pipeline.js";
import { parseGameWithSchedule } from "../sources/gamewith/schedule.parser.js";

const GAMEWITH_HOME = "https://xn--eckwa2aa3a9c8j8bve9d.gamewith.jp/";
const RETENTION_DAYS = 30;

export const schedulePipeline: ScraperPipeline = {
  name: "schedule",
  async run(ctx) {
    const html = await fetchText(GAMEWITH_HOME, { referer: GAMEWITH_HOME });
    const entries = parseGameWithSchedule(html, GAMEWITH_HOME);

    if (entries.length === 0) {
      throw new SafetyGuardError("GameWith 降臨排程抓取結果為 0 筆，疑似來源結構變更");
    }

    const now = new Date();
    const deduped = new Map<string, NewQuestScheduleRow>();

    for (const entry of entries) {
      const questKey = buildQuestKey(
        entry.monsterNumber,
        entry.startAt,
        entry.endAt,
        entry.difficulty,
      );
      deduped.set(questKey, {
        monsterNumber: entry.monsterNumber,
        questKey,
        startAt: new Date(entry.startAt),
        endAt: new Date(entry.endAt),
        difficulty: entry.difficulty,
        questName: entry.questName,
        questUrl: entry.questUrl,
        sourceImageUrl: entry.sourceImageUrl,
        updatedAt: now,
      });
    }

    const rows = [...deduped.values()];

    if (ctx.dryRun || !ctx.db) {
      logInfo("schedule", `DRY-RUN 完成，共解析 ${rows.length} 筆降臨排程`);
      return {
        fetchedCount: rows.length,
        upsertedCount: 0,
        skippedCount: rows.length,
        metadata: { dryRun: true },
      };
    }

    await ctx.db
      .insert(questSchedules)
      .values(rows)
      .onConflictDoUpdate({
        target: questSchedules.questKey,
        set: {
          questName: sql`excluded.quest_name`,
          questUrl: sql`excluded.quest_url`,
          sourceImageUrl: sql`excluded.source_image_url`,
          updatedAt: sql`excluded.updated_at`,
        },
      });

    // 移除已不在最新排程中的未來舊鍵（例如時區修正或排程異動）
    const activeKeys = rows.map((r) => r.questKey);
    if (activeKeys.length > 0) {
      await ctx.db
        .delete(questSchedules)
        .where(
          and(gte(questSchedules.endAt, now), notInArray(questSchedules.questKey, activeKeys)),
        );
    }

    // 定期清理超過 30 天前的歷史降臨排程，避免資料表無限膨脹
    const cutoff = new Date(Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000);
    await ctx.db.delete(questSchedules).where(lt(questSchedules.endAt, cutoff));

    return {
      fetchedCount: rows.length,
      upsertedCount: rows.length,
      skippedCount: 0,
    };
  },
};
