import { computeContentHash, normalizeElement } from "@mnst/core";
import { type NewMonsterRow, eq, monsters, sql } from "@mnst/db";
import { toTraditionalArray, toTraditionalNullable } from "../core/converter.js";
import { SafetyGuardError, type ScraperPipeline, logInfo } from "../core/pipeline.js";
import { parseMonsters } from "../sources/biligame/monster.parser.js";
import { fetchAllWikiPages } from "../sources/biligame/wiki-client.js";

const WIKI_PAGE = "https://wiki.biligame.com/gwdz/%E5%BC%B9%E7%8F%A0%E5%85%A8%E5%9B%BE%E9%89%B4";
const WIKI_API = "https://wiki.biligame.com/gwdz/api.php";
const WIKI_BASE = "https://wiki.biligame.com/gwdz";
const UPSERT_CHUNK_SIZE = 200;

export const monsterPipeline: ScraperPipeline = {
  name: "monster",
  async run(ctx) {
    const { rows, totalReported, pagesFetched } = await fetchAllWikiPages({
      pageUrl: WIKI_PAGE,
      apiUrl: WIKI_API,
      parsePage: (html) => parseMonsters(html, WIKI_BASE),
      getKey: (row) => row.number,
      concurrency: 3,
      delayMs: 200,
      maxPages: ctx.limit ? Math.max(1, Math.ceil(ctx.limit / 100)) : undefined,
    });

    const sliced = ctx.limit ? rows.slice(0, ctx.limit) : rows;
    if (sliced.length === 0) {
      throw new SafetyGuardError("BiliGame 圖鑑抓取結果為 0 筆，疑似來源結構變更", {
        totalReported,
        pagesFetched,
      });
    }

    const now = new Date();
    const prepared: NewMonsterRow[] = sliced.map((row) => {
      const name = toTraditionalNullable(row.name);
      const element = normalizeElement(toTraditionalNullable(row.element));
      const battleType = toTraditionalNullable(row.battleType);
      const evolution = toTraditionalNullable(row.evolution);
      const obtainMethod = toTraditionalNullable(row.obtainMethod);
      const category = toTraditionalNullable(row.category);
      const info = toTraditionalArray(row.info);
      const passives = toTraditionalArray(row.passives);
      const strikeShot = toTraditionalNullable(row.strikeShot);

      const contentHash = computeContentHash({
        number: row.number,
        name,
        sourceImageUrl: row.sourceImageUrl,
        sourceUrl: row.sourceUrl,
        element,
        battleType,
        evolution,
        obtainMethod,
        star: row.star,
        category,
        info,
        passives,
        abilities: row.abilities,
        strikeShot,
      });

      return {
        number: row.number,
        name,
        sourceImageUrl: row.sourceImageUrl,
        sourceUrl: row.sourceUrl,
        element,
        battleType,
        evolution,
        obtainMethod,
        star: row.star,
        category,
        info,
        passives,
        abilities: row.abilities,
        strikeShot,
        contentHash,
        isActive: true,
        lastSyncedAt: now,
        updatedAt: now,
      };
    });

    if (ctx.dryRun || !ctx.db) {
      logInfo("monster", `DRY-RUN 完成，共解析 ${prepared.length} 筆怪物資料`);
      return {
        fetchedCount: prepared.length,
        upsertedCount: 0,
        skippedCount: prepared.length,
        metadata: { totalReported, pagesFetched, dryRun: true },
      };
    }

    const existingRows = await ctx.db
      .select({
        number: monsters.number,
        sourceUrl: monsters.sourceUrl,
        contentHash: monsters.contentHash,
        sourceImageUrl: monsters.sourceImageUrl,
      })
      .from(monsters)
      .where(eq(monsters.isActive, true));

    // 以「獨立角色頁數 (sourceUrl)」比對 Safety Guard，避免全進化形態收錄（~9,000+）後誤觸發
    const uniqueCharacterPages = new Set(existingRows.map((r) => r.sourceUrl).filter(Boolean)).size;
    if (!ctx.force && !ctx.limit && uniqueCharacterPages > 100) {
      const minExpected = Math.floor(uniqueCharacterPages * 0.85);
      if (prepared.length < minExpected) {
        throw new SafetyGuardError(
          `Safety Guard 觸發：本次抓取 ${prepared.length} 筆，低於既有獨立角色頁數的 85% (${minExpected} 筆)`,
          { fetched: prepared.length, uniqueCharacterPages, minExpected },
        );
      }
    }

    const existingHashMap = new Map(existingRows.map((r) => [r.number, r.contentHash]));
    const toUpsert = ctx.force
      ? prepared
      : prepared.filter((row) => existingHashMap.get(row.number) !== row.contentHash);

    for (let i = 0; i < toUpsert.length; i += UPSERT_CHUNK_SIZE) {
      const chunk = toUpsert.slice(i, i + UPSERT_CHUNK_SIZE);
      await ctx.db
        .insert(monsters)
        .values(chunk)
        .onConflictDoUpdate({
          target: monsters.number,
          set: {
            name: sql`excluded.name`,
            sourceImageUrl: sql`excluded.source_image_url`,
            sourceUrl: sql`excluded.source_url`,
            element: sql`excluded.element`,
            battleType: sql`excluded.battle_type`,
            evolution: sql`excluded.evolution`,
            obtainMethod: sql`excluded.obtain_method`,
            star: sql`excluded.star`,
            category: sql`excluded.category`,
            info: sql`excluded.info`,
            passives: sql`excluded.passives`,
            abilities: sql`excluded.abilities`,
            strikeShot: sql`excluded.strike_shot`,
            contentHash: sql`excluded.content_hash`,
            isActive: true,
            lastSyncedAt: sql`excluded.last_synced_at`,
            updatedAt: sql`excluded.updated_at`,
            // 若來源圖片 URL 改變，清空 imageSyncedAt 觸發 sync-images 重新同步
            imageSyncedAt: sql`CASE WHEN ${monsters.sourceImageUrl} IS DISTINCT FROM excluded.source_image_url THEN NULL ELSE ${monsters.imageSyncedAt} END`,
          },
        });
    }

    return {
      fetchedCount: prepared.length,
      upsertedCount: toUpsert.length,
      skippedCount: prepared.length - toUpsert.length,
      metadata: { totalReported, pagesFetched },
    };
  },
};
