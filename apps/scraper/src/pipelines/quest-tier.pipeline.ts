import { inArray, monsters, notInArray, questTierItems, sql } from "@mnst/db";
import { fetchText } from "../core/http.js";
import { SafetyGuardError, type ScraperPipeline, logInfo } from "../core/pipeline.js";
import { parseQuestTierItems } from "../sources/gamewith/quest-tier.parser.js";

const QUEST_TIER_URL = "https://xn--eckwa2aa3a9c8j8bve9d.gamewith.jp/article/show/507315";

export const questTierPipeline: ScraperPipeline = {
  name: "quest-tier",
  async run(ctx) {
    const html = await fetchText(QUEST_TIER_URL, { referer: QUEST_TIER_URL });
    const items = parseQuestTierItems(html, QUEST_TIER_URL);

    if (items.length === 0) {
      throw new SafetyGuardError("GameWith 攻略階層抓取結果為 0 筆，疑似來源結構變更");
    }

    if (ctx.dryRun || !ctx.db) {
      logInfo("quest-tier", `DRY-RUN 完成，共解析 ${items.length} 筆攻略階層項目`);
      return {
        fetchedCount: items.length,
        upsertedCount: 0,
        skippedCount: items.length,
        metadata: { dryRun: true },
      };
    }

    const monsterNums = [...new Set(items.map((item) => item.monsterNumber))];
    const existingMonsters = await ctx.db
      .select({ number: monsters.number })
      .from(monsters)
      .where(inArray(monsters.number, monsterNums));
    const existingSet = new Set(existingMonsters.map((m) => m.number));

    const now = new Date();
    const validRows = items
      .filter((item) => existingSet.has(item.monsterNumber))
      .map((item) => ({
        monsterNumber: item.monsterNumber,
        tier: item.tier,
        slotOrder: item.slotOrder,
        isActive: true,
        updatedAt: now,
      }));

    if (validRows.length > 0) {
      await ctx.db
        .insert(questTierItems)
        .values(validRows)
        .onConflictDoUpdate({
          target: [questTierItems.monsterNumber, questTierItems.tier],
          set: {
            slotOrder: sql`excluded.slot_order`,
            isActive: true,
            updatedAt: sql`excluded.updated_at`,
          },
        });

      const activePairs = validRows.map((r) => `${r.monsterNumber}:${r.tier}`);
      await ctx.db
        .update(questTierItems)
        .set({ isActive: false, updatedAt: now })
        .where(
          notInArray(
            sql`(${questTierItems.monsterNumber}::text || ':' || ${questTierItems.tier})`,
            activePairs,
          ),
        );
    }

    return {
      fetchedCount: items.length,
      upsertedCount: validRows.length,
      skippedCount: items.length - validRows.length,
    };
  },
};
