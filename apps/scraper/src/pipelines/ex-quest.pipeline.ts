import { and, exQuests, inArray, monsters, notInArray, sql } from "@mnst/db";
import { fetchText } from "../core/http.js";
import { SafetyGuardError, type ScraperPipeline, logInfo } from "../core/pipeline.js";
import { parseExQuests } from "../sources/gamewith/ex-quest.parser.js";

const EX_URL = "https://xn--eckwa2aa3a9c8j8bve9d.gamewith.jp/article/show/525865";

export const exQuestPipeline: ScraperPipeline = {
  name: "ex-quest",
  async run(ctx) {
    const html = await fetchText(EX_URL, { referer: EX_URL });
    const entries = parseExQuests(html, EX_URL);

    if (entries.length === 0) {
      throw new SafetyGuardError("GameWith EX 關卡抓取結果為 0 筆，疑似來源結構變更");
    }

    if (ctx.dryRun || !ctx.db) {
      logInfo("ex-quest", `DRY-RUN 完成，共解析 ${entries.length} 筆 EX 關卡`);
      return {
        fetchedCount: entries.length,
        upsertedCount: 0,
        skippedCount: entries.length,
        metadata: { dryRun: true },
      };
    }

    const monsterNums = [...new Set(entries.map((e) => e.monsterNumber))];
    const existingMonsters = await ctx.db
      .select({ number: monsters.number })
      .from(monsters)
      .where(inArray(monsters.number, monsterNums));
    const existingSet = new Set(existingMonsters.map((m) => m.number));

    const now = new Date();
    const validRows = entries
      .filter((entry) => existingSet.has(entry.monsterNumber))
      .map((entry) => ({
        monsterNumber: entry.monsterNumber,
        category: entry.category,
        sortOrder: entry.sortOrder,
        isActive: true,
        updatedAt: now,
      }));

    if (validRows.length > 0) {
      await ctx.db
        .insert(exQuests)
        .values(validRows)
        .onConflictDoUpdate({
          target: [exQuests.monsterNumber, exQuests.category],
          set: {
            sortOrder: sql`excluded.sort_order`,
            isActive: true,
            updatedAt: sql`excluded.updated_at`,
          },
        });

      // 將已不在最新清單中的舊紀錄標記為非活躍，保留歷史完整性
      const activePairs = validRows.map((r) => `${r.monsterNumber}:${r.category}`);
      await ctx.db
        .update(exQuests)
        .set({ isActive: false, updatedAt: now })
        .where(
          and(
            notInArray(
              sql`(${exQuests.monsterNumber}::text || ':' || ${exQuests.category})`,
              activePairs,
            ),
          ),
        );
    }

    return {
      fetchedCount: entries.length,
      upsertedCount: validRows.length,
      skippedCount: entries.length - validRows.length,
    };
  },
};
