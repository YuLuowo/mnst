import { computeContentHash } from "@mnst/core";
import { eq, monsters, sql } from "@mnst/db";
import { fetchText, mapWithConcurrency } from "../core/http.js";
import { type ScraperPipeline, logInfo } from "../core/pipeline.js";
import {
  type ParsedMonsterDetail,
  parseBiliMonsterDetailWikitext,
} from "../sources/biligame/monster-detail.parser.js";

const BILI_API = "https://wiki.biligame.com/gwdz/api.php";
const BILI_REFERER = "https://wiki.biligame.com/gwdz/";
const BILI_PAGE_BASE = "https://wiki.biligame.com/gwdz/";
const UPSERT_CHUNK_SIZE = 150;

function extractWikiTitle(sourceUrl: string | null): string | null {
  if (!sourceUrl) return null;
  try {
    const u = new URL(sourceUrl);
    if (!u.hostname.includes("wiki.biligame.com")) return null;
    const match = u.pathname.match(/\/gwdz\/(.+)$/);
    if (!match?.[1]) return null;
    const title = decodeURIComponent(match[1]).replaceAll("_", " ").trim();
    if (!title || title.startsWith("index.php") || title.includes("action=edit")) return null;
    return title;
  } catch {
    return null;
  }
}

function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

async function sleep(ms: number) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchAllCategoryTitles(categoryTitle: string): Promise<string[]> {
  const titles: string[] = [];
  let cmcontinue: string | undefined;

  while (true) {
    const sp = new URLSearchParams({
      action: "query",
      list: "categorymembers",
      cmtitle: categoryTitle,
      cmnamespace: "0",
      cmlimit: "500",
      format: "json",
      formatversion: "2",
    });
    if (cmcontinue) sp.set("cmcontinue", cmcontinue);

    const raw = await fetchText(`${BILI_API}?${sp.toString()}`, {
      referer: BILI_REFERER,
      maxRetries: 3,
    });
    const json = JSON.parse(raw) as {
      continue?: { cmcontinue?: string };
      query?: { categorymembers?: Array<{ title?: string }> };
    };

    for (const member of json.query?.categorymembers ?? []) {
      if (member.title) titles.push(member.title);
    }

    cmcontinue = json.continue?.cmcontinue;
    if (!cmcontinue) break;
    await sleep(80);
  }

  return titles;
}

async function fetchWikitextBatch(titles: string[]): Promise<Map<string, string>> {
  const sp = new URLSearchParams({
    action: "query",
    titles: titles.join("|"),
    prop: "revisions",
    rvprop: "content",
    redirects: "1",
    format: "json",
    formatversion: "2",
  });
  const raw = await fetchText(`${BILI_API}?${sp.toString()}`, {
    referer: BILI_REFERER,
    maxRetries: 3,
  });
  const json = JSON.parse(raw) as {
    query?: {
      pages?: Array<{
        title?: string;
        missing?: boolean;
        revisions?: Array<{ content?: string }>;
      }>;
    };
  };

  const out = new Map<string, string>();
  for (const page of json.query?.pages ?? []) {
    if (page.missing || !page.title) continue;
    const content = page.revisions?.[0]?.content;
    if (content) out.set(page.title, content);
  }
  return out;
}

async function fetchFileUrlsBatch(fileTitles: string[]): Promise<Map<string, string>> {
  const sp = new URLSearchParams({
    action: "query",
    titles: fileTitles.join("|"),
    prop: "imageinfo",
    iiprop: "url",
    format: "json",
    formatversion: "2",
  });
  const raw = await fetchText(`${BILI_API}?${sp.toString()}`, {
    referer: BILI_REFERER,
    maxRetries: 3,
  });
  const json = JSON.parse(raw) as {
    query?: {
      pages?: Array<{
        title?: string;
        missing?: boolean;
        imageinfo?: Array<{ url?: string }>;
      }>;
    };
  };

  const out = new Map<string, string>();
  for (const page of json.query?.pages ?? []) {
    if (page.missing || !page.title) continue;
    const url = page.imageinfo?.[0]?.url;
    if (url) {
      const base = page.title.replace(/^(?:文件|File):/i, "");
      out.set(base.toLowerCase(), url);
    }
  }
  return out;
}

export const monsterDetailPipeline: ScraperPipeline = {
  name: "monster-detail",
  async run(ctx) {
    if (!ctx.db) {
      logInfo("monster-detail", "DRY-RUN 未連線資料庫，略過全形態詳細資料同步");
      return { fetchedCount: 0, upsertedCount: 0, skippedCount: 0 };
    }

    const existingRows = await ctx.db
      .select({
        number: monsters.number,
        sourceUrl: monsters.sourceUrl,
        sourceImageUrl: monsters.sourceImageUrl,
        sourceArtworkUrl: monsters.sourceArtworkUrl,
        detailSyncedAt: monsters.detailSyncedAt,
      })
      .from(monsters)
      .where(eq(monsters.isActive, true));

    const existingByNumber = new Map(existingRows.map((r) => [r.number, r]));
    const syncedTitles = new Set<string>();
    for (const r of existingRows) {
      if (r.detailSyncedAt) {
        const t = extractWikiTitle(r.sourceUrl);
        if (t) syncedTitles.add(t);
      }
    }

    // 取得 BiliWiki 完整「分类:角色名称」全部獨立頁面（約 4,485 頁，每頁含所有進化形態）
    const categoryTitles = await fetchAllCategoryTitles("分类:角色名称");
    const dbTitles = existingRows
      .map((r) => extractWikiTitle(r.sourceUrl))
      .filter((t): t is string => Boolean(t));
    const allUniqueTitles = [...new Set([...categoryTitles, ...dbTitles])];

    // 若 --force 或目前怪物總數尚未包含全進化形態（< 頁面數 * 1.5），則全量掃描所有頁面
    const needsFullAllForms = ctx.force || existingRows.length < allUniqueTitles.length * 1.5;
    const candidateTitles = needsFullAllForms
      ? allUniqueTitles
      : allUniqueTitles.filter((t) => !syncedTitles.has(t));

    const limitedTitles = ctx.limit ? candidateTitles.slice(0, ctx.limit) : candidateTitles;
    logInfo(
      "monster-detail",
      `分類共 ${allUniqueTitles.length} 頁，本次待抓取 ${limitedTitles.length} 頁（${needsFullAllForms ? "全形態全量模式" : "增量模式"}）`,
    );

    if (limitedTitles.length === 0) {
      logInfo("monster-detail", "所有角色形態資料皆已是最新，無需更新");
      return { fetchedCount: 0, upsertedCount: 0, skippedCount: 0 };
    }

    if (ctx.dryRun) {
      const sample = limitedTitles.slice(0, 10);
      const batch = await fetchWikitextBatch(sample);
      let parsedCount = 0;
      for (const content of batch.values()) {
        parsedCount += parseBiliMonsterDetailWikitext(content).length;
      }
      logInfo(
        "monster-detail",
        `DRY-RUN 測試前 ${sample.length} 頁成功，共解析 ${parsedCount} 個進化形態`,
      );
      return {
        fetchedCount: limitedTitles.length,
        upsertedCount: 0,
        skippedCount: limitedTitles.length,
        metadata: { dryRun: true, sampleParsed: parsedCount },
      };
    }

    const detailMap = new Map<number, { detail: ParsedMonsterDetail; pageTitle: string }>();
    const titleBatches = chunkArray(limitedTitles, 25);
    let completedWikitext = 0;

    await mapWithConcurrency(
      titleBatches,
      4,
      async (batchTitles, i) => {
        try {
          const pages = await fetchWikitextBatch(batchTitles);
          for (const [pageTitle, content] of pages.entries()) {
            const parsedList = parseBiliMonsterDetailWikitext(content);
            for (const d of parsedList) {
              // 全形態收錄（不再過濾掉進化前/進化/神化等未在列表頁出現的編號）
              detailMap.set(d.number, { detail: d, pageTitle });
            }
          }
        } catch (err) {
          console.error(
            `[monster-detail] Wikitext 批次 ${i + 1}/${titleBatches.length} 失敗:`,
            err instanceof Error ? err.message : String(err),
          );
        }
        completedWikitext++;
        if (completedWikitext % 30 === 0 || completedWikitext === titleBatches.length) {
          logInfo(
            "monster-detail",
            `已完成 Wikitext 批次 ${completedWikitext}/${titleBatches.length}，累計解析 ${detailMap.size} 個角色形態`,
          );
        }
      },
      40,
    );

    // 僅針對缺少 sourceImageUrl / sourceArtworkUrl 的編號批次查詢 MediaWiki imageinfo
    const filesToFetch: string[] = [];
    for (const num of detailMap.keys()) {
      const existing = existingByNumber.get(num);
      if (!existing?.sourceImageUrl) filesToFetch.push(`文件:${num}.jpg`);
      if (!existing?.sourceArtworkUrl) filesToFetch.push(`文件:${num}.png`);
    }

    const fileUrlMap = new Map<string, string>();
    const fileBatches = chunkArray(filesToFetch, 50);
    if (fileBatches.length > 0) {
      logInfo(
        "monster-detail",
        `待查詢 ${filesToFetch.length} 筆缺少的頭像/立繪 URL（共 ${fileBatches.length} 批次）`,
      );
      let completedFiles = 0;
      await mapWithConcurrency(
        fileBatches,
        4,
        async (batchFiles, i) => {
          try {
            const urls = await fetchFileUrlsBatch(batchFiles);
            for (const [k, v] of urls.entries()) fileUrlMap.set(k, v);
          } catch (err) {
            console.error(
              `[monster-detail] 圖片 URL 批次 ${i + 1}/${fileBatches.length} 失敗:`,
              err instanceof Error ? err.message : String(err),
            );
          }
          completedFiles++;
          if (completedFiles % 40 === 0 || completedFiles === fileBatches.length) {
            logInfo("monster-detail", `圖片 URL 進度 ${completedFiles}/${fileBatches.length}`);
          }
        },
        30,
      );
    }

    // 批次 Bulk Upsert（每次 150 筆，全量 ~9,000+ 筆僅需幾秒鐘）
    const now = new Date();
    const allEntries = [...detailMap.values()];
    let insertedCount = 0;
    let updatedCount = 0;

    for (let i = 0; i < allEntries.length; i += UPSERT_CHUNK_SIZE) {
      const chunk = allEntries.slice(i, i + UPSERT_CHUNK_SIZE).map(({ detail, pageTitle }) => {
        const existing = existingByNumber.get(detail.number);
        if (existing) updatedCount++;
        else insertedCount++;

        const sourceUrl = `${BILI_PAGE_BASE}${encodeURIComponent(pageTitle)}`;
        const sourceImageUrl =
          fileUrlMap.get(`${detail.number}.jpg`) ?? existing?.sourceImageUrl ?? null;
        const sourceArtworkUrl =
          fileUrlMap.get(`${detail.number}.png`) ?? existing?.sourceArtworkUrl ?? null;

        const contentHash = computeContentHash({
          number: detail.number,
          name: detail.name,
          jpName: detail.jpName,
          element: detail.element,
          evolution: detail.evolution,
          star: detail.star,
          passives: detail.passives,
          gaugePassives: detail.gaugePassives,
          mainBump: detail.mainBump,
          subBump: detail.subBump,
          strikeShot: detail.strikeShot,
          hp: detail.hp,
          attack: detail.attack,
          speed: detail.speed,
        });

        return {
          number: detail.number,
          name: detail.name ?? `No.${detail.number}`,
          jpName: detail.jpName,
          sourceImageUrl,
          sourceArtworkUrl,
          sourceUrl,
          element: detail.element,
          battleType: detail.battleType,
          evolution: detail.evolution,
          obtainMethod: detail.obtainMethod,
          star: detail.star,
          category: detail.category,
          race: detail.race,
          warType: detail.warType,
          luckSkill: detail.luckSkill,
          series: detail.series,
          cv: detail.cv,
          heroSlots: detail.heroSlots,
          recommendedFruits: detail.recommendedFruits,
          info: detail.info,
          passives: detail.passives ?? [],
          gaugePassives: detail.gaugePassives,
          abilities: detail.abilities,
          connectSkill: detail.connectSkill,
          connectCondition: detail.connectCondition,
          shotSkill: detail.shotSkill,
          assistSkill: detail.assistSkill,
          mainBump: detail.mainBump,
          mainBumpElement: detail.mainBumpElement,
          mainBumpPower: detail.mainBumpPower,
          subBump: detail.subBump,
          subBumpElement: detail.subBumpElement,
          subBumpPower: detail.subBumpPower,
          hp: detail.hp,
          attack: detail.attack,
          speed: detail.speed,
          hp99: detail.hp99,
          attack99: detail.attack99,
          speed99: detail.speed99,
          strikeShot: detail.strikeShot,
          ssStage1: detail.ssStage1,
          ssStage2: detail.ssStage2,
          ssVoice: detail.ssVoice,
          evolutionChain: detail.evolutionChain,
          contentHash,
          isActive: true,
          detailSyncedAt: now,
          lastSyncedAt: now,
          updatedAt: now,
        };
      });

      await ctx.db
        .insert(monsters)
        .values(chunk)
        .onConflictDoUpdate({
          target: monsters.number,
          set: {
            name: sql`COALESCE(excluded.name, ${monsters.name})`,
            jpName: sql`COALESCE(excluded.jp_name, ${monsters.jpName})`,
            sourceImageUrl: sql`COALESCE(excluded.source_image_url, ${monsters.sourceImageUrl})`,
            sourceArtworkUrl: sql`COALESCE(excluded.source_artwork_url, ${monsters.sourceArtworkUrl})`,
            sourceUrl: sql`excluded.source_url`,
            element: sql`COALESCE(excluded.element, ${monsters.element})`,
            battleType: sql`COALESCE(excluded.battle_type, ${monsters.battleType})`,
            evolution: sql`COALESCE(excluded.evolution, ${monsters.evolution})`,
            obtainMethod: sql`COALESCE(excluded.obtain_method, ${monsters.obtainMethod})`,
            star: sql`COALESCE(excluded.star, ${monsters.star})`,
            category: sql`COALESCE(excluded.category, ${monsters.category})`,
            race: sql`excluded.race`,
            warType: sql`excluded.war_type`,
            luckSkill: sql`excluded.luck_skill`,
            series: sql`excluded.series`,
            cv: sql`excluded.cv`,
            heroSlots: sql`excluded.hero_slots`,
            recommendedFruits: sql`excluded.recommended_fruits`,
            info: sql`CASE WHEN cardinality(excluded.info) > 0 THEN excluded.info ELSE ${monsters.info} END`,
            passives: sql`CASE WHEN cardinality(excluded.passives) > 0 THEN excluded.passives ELSE ${monsters.passives} END`,
            gaugePassives: sql`excluded.gauge_passives`,
            abilities: sql`CASE WHEN cardinality(excluded.abilities) > 0 THEN excluded.abilities ELSE ${monsters.abilities} END`,
            connectSkill: sql`excluded.connect_skill`,
            connectCondition: sql`excluded.connect_condition`,
            shotSkill: sql`excluded.shot_skill`,
            assistSkill: sql`excluded.assist_skill`,
            mainBump: sql`excluded.main_bump`,
            mainBumpElement: sql`excluded.main_bump_element`,
            mainBumpPower: sql`excluded.main_bump_power`,
            subBump: sql`excluded.sub_bump`,
            subBumpElement: sql`excluded.sub_bump_element`,
            subBumpPower: sql`excluded.sub_bump_power`,
            hp: sql`excluded.hp`,
            attack: sql`excluded.attack`,
            speed: sql`excluded.speed`,
            hp99: sql`excluded.hp99`,
            attack99: sql`excluded.attack99`,
            speed99: sql`excluded.speed99`,
            strikeShot: sql`COALESCE(excluded.strike_shot, ${monsters.strikeShot})`,
            ssStage1: sql`excluded.ss_stage1`,
            ssStage2: sql`excluded.ss_stage2`,
            ssVoice: sql`excluded.ss_voice`,
            evolutionChain: sql`excluded.evolution_chain`,
            isActive: true,
            detailSyncedAt: sql`excluded.detail_synced_at`,
            updatedAt: sql`excluded.updated_at`,
          },
        });
    }

    logInfo(
      "monster-detail",
      `全形態同步完成：新增 ${insertedCount} 隻、更新 ${updatedCount} 隻（合計 ${allEntries.length} 隻）`,
    );

    return {
      fetchedCount: allEntries.length,
      upsertedCount: allEntries.length,
      skippedCount: 0,
      metadata: {
        insertedCount,
        updatedCount,
        fileUrlsFound: fileUrlMap.size,
      },
    };
  },
};
