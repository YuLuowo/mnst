import { inArray, monsters, notInArray, sql, zekkyuQuests } from "@mnst/db";
import { fetchText } from "../core/http.js";
import { SafetyGuardError, type ScraperPipeline, logInfo } from "../core/pipeline.js";
import { parseZekkyuQuests } from "../sources/gamewith/zekkyu-quest.parser.js";

const ZEKKYU_QUESTS_URL = "https://xn--eckwa2aa3a9c8j8bve9d.gamewith.jp/article/show/21559";

export const zekkyuQuestPipeline: ScraperPipeline = {
  name: "zekkyu-quest",
  async run(ctx) {
    const html = await fetchText(ZEKKYU_QUESTS_URL, { referer: ZEKKYU_QUESTS_URL });
    const items = parseZekkyuQuests(html, ZEKKYU_QUESTS_URL);

    if (items.length === 0) {
      throw new SafetyGuardError("GameWith 絕級關卡一覽抓取結果為 0 筆，疑似來源結構變更");
    }

    if (items.length < 100 && !ctx.force) {
      throw new SafetyGuardError(
        `GameWith 絕級關卡一覽僅抓到 ${items.length} 筆（預期 ≥ 100 筆），觸發安全保護中止更新`,
      );
    }

    if (ctx.dryRun || !ctx.db) {
      logInfo("zekkyu-quest", `DRY-RUN 完成，共解析 ${items.length} 筆絕級關卡`);
      return {
        fetchedCount: items.length,
        upsertedCount: 0,
        skippedCount: items.length,
        metadata: { dryRun: true },
      };
    }

    // 批次查詢現有怪物編號（包含 n 與 n+1，以相容初代轟絕等以進化前編號標示頭像之角色）
    const candidateNums = [
      ...new Set(
        items
          .map((item) => item.monsterNumber)
          .filter((n): n is number => n !== null)
          .flatMap((n) => [n, n + 1]),
      ),
    ];

    const existingSet = new Set<number>();
    if (candidateNums.length > 0) {
      const existingMonsters = await ctx.db
        .select({ number: monsters.number })
        .from(monsters)
        .where(inArray(monsters.number, candidateNums));
      for (const row of existingMonsters) {
        existingSet.add(row.number);
      }
    }

    const now = new Date();
    const rows = items.map((item) => {
      let resolvedMonsterNumber: number | null = null;
      if (item.monsterNumber !== null) {
        if (existingSet.has(item.monsterNumber)) {
          resolvedMonsterNumber = item.monsterNumber;
        } else if (existingSet.has(item.monsterNumber + 1)) {
          resolvedMonsterNumber = item.monsterNumber + 1;
        }
      }

      return {
        difficulty: item.difficulty,
        questName: item.questName,
        subLabel: item.subLabel,
        guideUrl: item.guideUrl,
        monsterNumber: resolvedMonsterNumber,
        sourceImageUrl: item.sourceImageUrl,
        sortOrder: item.sortOrder,
        isActive: true,
        updatedAt: now,
      };
    });

    await ctx.db
      .insert(zekkyuQuests)
      .values(rows)
      .onConflictDoUpdate({
        target: zekkyuQuests.guideUrl,
        set: {
          difficulty: sql`excluded.difficulty`,
          questName: sql`excluded.quest_name`,
          subLabel: sql`excluded.sub_label`,
          monsterNumber: sql`excluded.monster_number`,
          sourceImageUrl: sql`excluded.source_image_url`,
          sortOrder: sql`excluded.sort_order`,
          isActive: true,
          updatedAt: sql`excluded.updated_at`,
        },
      });

    const activeUrls = rows.map((r) => r.guideUrl);
    await ctx.db
      .update(zekkyuQuests)
      .set({ isActive: false, updatedAt: now })
      .where(notInArray(zekkyuQuests.guideUrl, activeUrls));

    const matchedMonsters = rows.filter((r) => r.monsterNumber !== null).length;
    logInfo(
      "zekkyu-quest",
      `已同步 ${rows.length} 筆絕級關卡（其中 ${matchedMonsters} 筆已對應繁中圖鑑角色）`,
    );

    return {
      fetchedCount: items.length,
      upsertedCount: rows.length,
      skippedCount: 0,
      metadata: { matchedMonsters },
    };
  },
};
